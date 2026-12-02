import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  PET_CATALOG_VERSION,
  petEntry,
  rollNest,
  type PetOdds,
  type PetRarity,
} from '@codify/domain';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { lockUserRow } from '../gamification/user-lock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import {
  PetWalletService,
  type LockedPetWallet,
} from './pet-wallet.service.js';
import {
  cleanPetName,
  effectiveAvailability,
  toCandidateView,
  toPetView,
} from './pet-views.js';
import type {
  AdoptPetResponse,
  NestCandidateView,
  NestKind,
  NestView,
} from './pets.dto.js';

type Tx = Prisma.TransactionClient;

interface NestRow {
  id: string;
  kind: string;
  candidates: string[];
  rerollUsed: boolean;
  seed: string;
}

const NEST_SIZE = 3;
const RARE_PLUS: readonly PetRarity[] = ['RARE', 'LEGENDARY'];
const ODDS_KEY = {
  invite: 'pets.odds.invite',
  treat: 'pets.odds.treat',
  starter: 'pets.odds.starter',
} as const;

const nestOpen = () =>
  new ConflictException({
    code: 'pets.nest_open',
    message: 'A nest is already open',
  });
const noOpenNest = () =>
  new NotFoundException({
    code: 'pets.no_open_nest',
    message: 'There is no open nest',
  });

/** Rarity of a candidate key: code catalog first (DB rarity is synced from it). */
const rarityOf = (key: string): PetRarity | undefined => petEntry(key)?.rarity;

/**
 * Adoption nests (spec §7.3): open with an invite (optionally plus a treat)
 * or the one free starter nest, reroll once, adopt one candidate.
 *
 * Every wallet-touching action runs in one transaction that first locks the
 * user's `User` then `PetWallet` rows (`SELECT … FOR UPDATE`, the app-wide
 * lock order), so concurrent requests for
 * one user serialize; the partial unique index `PetNest_one_open` is the
 * second guard (P2002 → 409 pets.nest_open).
 */
@Injectable()
export class NestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: GamificationConfigService,
    private readonly wallets: PetWalletService,
    private readonly familyBadges: PetFamilyBadgesService,
    private readonly petGrants: PetGrantsService,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  /** Opens an invite nest, or a treat nest with `useTreat`. */
  open(userId: string, opts: { useTreat?: boolean }): Promise<NestView> {
    const kind: NestKind = opts.useTreat ? 'treat' : 'invite';
    return this.openNest(userId, kind, (wallet) => {
      if (wallet.invites < 1)
        throw new BadRequestException({
          code: 'pets.no_invite',
          message: 'You have no nest invite',
        });
      if (kind === 'treat' && wallet.treats < 1)
        throw new BadRequestException({
          code: 'pets.no_treat',
          message: 'You have no treat',
        });
    });
  }

  /** The free starter nest: once, after the first completed lesson. */
  openStarter(userId: string): Promise<NestView> {
    return this.openNest(userId, 'starter', async (wallet, tx) => {
      if (wallet.starterNestUsed)
        throw new ConflictException({
          code: 'pets.starter_used',
          message: 'The starter nest was already used',
        });
      const lessons = await tx.progress.count({ where: { userId } });
      if (lessons < 1)
        throw new BadRequestException({
          code: 'pets.starter_ineligible',
          message: 'Complete a lesson to open the starter nest',
        });
    });
  }

  async current(userId: string): Promise<NestView | null> {
    const nest = await this.findOpen(this.prisma, userId);
    if (!nest) return null;
    const wallet = await this.wallets.snapshot(userId);
    return this.view(nest, wallet);
  }

  /** One free reroll per nest, excluding the current candidates unless that leaves fewer. */
  reroll(userId: string): Promise<NestView> {
    return this.prisma.$transaction(async (tx) => {
      // User → wallet, the lesson-completion lock order (see adopt).
      await lockUserRow(tx, userId);
      const wallet = await this.wallets.lock(tx, userId);
      const nest = await this.findOpen(tx, userId);
      if (!nest) throw noOpenNest();
      if (nest.rerollUsed)
        throw new ConflictException({
          code: 'pets.reroll_used',
          message: 'This nest was already rerolled',
        });
      const kind = nest.kind as NestKind;
      const seed = randomBytes(16).toString('hex');
      const { pool, owned, odds, force } = await this.rollInput(
        tx,
        userId,
        kind,
        wallet,
      );
      const roll = (exclude: Set<string>) =>
        rollNest({
          seed,
          pool,
          owned: exclude,
          odds,
          count: NEST_SIZE,
          forceRarePlus: force,
        });
      let candidates = roll(new Set([...owned, ...nest.candidates]));
      if (candidates.length < nest.candidates.length) candidates = roll(owned);
      const updated = await tx.petNest.update({
        where: { id: nest.id },
        data: { candidates, rerollUsed: true, rerollSeed: seed },
      });
      return this.view(updated, wallet);
    });
  }

  /**
   * Adopts one candidate: creates the PetInstance, resolves the nest, makes
   * it the active pet when there is none, and updates pity (reset when any
   * candidate was RARE+, else +1; the starter nest does not count).
   * Availability is not re-checked: a candidate retired after the roll can
   * still be adopted. When the adoption completes the pet's family, the
   * `pet-family-<family>` badge unlocks (`badgesUnlocked`, for the overlay).
   * The nickname goes through the name filter first: one that fails is 400
   * `pets.name_not_allowed` and nothing is written (the nest stays open).
   */
  async adopt(
    userId: string,
    body: { key: string; nickname?: string | null },
  ): Promise<AdoptPetResponse> {
    const nickname = cleanPetName(body.nickname);
    const stageXp = await this.config.get('pets.stageXp');
    let adopted: AdoptPetResponse;
    const owner: { tx?: Tx } = {};
    try {
      adopted = await this.prisma.$transaction(async (tx) => {
        owner.tx = tx;
        // User → wallet, the lesson-completion order (grantInTx locks the
        // user, then pet grants / events lock the wallet): adopt also
        // writes User.activePetId, so taking the wallet first could deadlock.
        await lockUserRow(tx, userId);
        const wallet = await this.wallets.lock(tx, userId);
        const nest = await this.findOpen(tx, userId);
        if (!nest) throw noOpenNest();
        if (!nest.candidates.includes(body.key))
          throw new BadRequestException({
            code: 'pets.not_a_candidate',
            message: 'That pet is not in this nest',
          });
        const instance = await tx.petInstance.create({
          data: {
            userId,
            entryKey: body.key,
            nickname,
            source: nest.kind === 'starter' ? 'STARTER_NEST' : 'NEST',
          },
        });
        await tx.petNest.update({
          where: { id: nest.id },
          data: {
            status: 'RESOLVED',
            chosenKey: body.key,
            resolvedAt: new Date(),
          },
        });
        await tx.user.updateMany({
          where: { id: userId, activePetId: null },
          data: { activePetId: instance.id },
        });
        if (nest.kind !== 'starter') {
          const hadRarePlus = nest.candidates.some((k) =>
            RARE_PLUS.includes(rarityOf(k) as PetRarity),
          );
          await tx.petWallet.update({
            where: { userId },
            data: {
              nestsSinceRarePlus: hadRarePlus
                ? 0
                : wallet.nestsSinceRarePlus + 1,
            },
          });
        }
        const badgesUnlocked = await this.familyBadges.afterAdopt(
          tx,
          userId,
          body.key,
        );
        const view = toPetView(instance, stageXp);
        if (!view)
          throw new Error(`Pet ${body.key} is not in the code catalog`);
        return { ...view, badgesUnlocked };
      });
    } catch (err) {
      if (isUniqueViolation(err))
        throw new ConflictException({
          code: 'pets.already_owned',
          message: 'You already have this pet',
        });
      throw err;
    }
    // After commit: a family badge's reward can cross a level and grant an
    // invite (unlockBySlug → grantReward(tx)) — announce it like any grant.
    if (owner.tx) await this.petGrants.flush(owner.tx);
    await this.localizeBadges(adopted);
    return adopted;
  }

  /** Badge name/description in the caller's locale (docs/11 §3). */
  private async localizeBadges(res: AdoptPetResponse): Promise<void> {
    if (!this.localizer || res.badgesUnlocked.length === 0) return;
    const tr = await this.localizer.localize([
      {
        entityType: 'BADGE',
        items: res.badgesUnlocked.map((b) => ({
          id: b.id,
          values: { name: b.name, description: b.description },
        })),
      },
    ]);
    for (const b of res.badgesUnlocked)
      tr.apply('BADGE', b.id, b, ['name', 'description']);
  }

  // ─── Internals ─────────────────────────────────────────────────────────

  /**
   * Lock User → wallet → `check` → no open nest → roll → insert nest → spend.
   * Nothing is spent when the roll is empty (409 pets.collection_complete).
   */
  private async openNest(
    userId: string,
    kind: NestKind,
    check: (wallet: LockedPetWallet, tx: Tx) => void | Promise<void>,
  ): Promise<NestView> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // User → wallet, the lesson-completion lock order: the PetNest
        // insert takes a KEY SHARE lock on User (FK), so locking the wallet
        // first could deadlock against a lesson transaction.
        await lockUserRow(tx, userId);
        const wallet = await this.wallets.lock(tx, userId);
        if (await this.findOpen(tx, userId)) throw nestOpen();
        await check(wallet, tx);

        const seed = randomBytes(16).toString('hex');
        const { pool, owned, odds, force } = await this.rollInput(
          tx,
          userId,
          kind,
          wallet,
        );
        const candidates = rollNest({
          seed,
          pool,
          owned,
          odds,
          count: NEST_SIZE,
          forceRarePlus: force,
        });
        if (!candidates.length)
          throw new ConflictException({
            code: 'pets.collection_complete',
            message: 'You already have every pet this nest can offer',
          });

        const nest = await tx.petNest.create({
          data: {
            userId,
            kind,
            candidates,
            seed,
            dropTableVersion: PET_CATALOG_VERSION,
          },
        });
        const spent =
          kind === 'starter'
            ? { starterNestUsed: true }
            : {
                invites: wallet.invites - 1,
                ...(kind === 'treat' ? { treats: wallet.treats - 1 } : {}),
              };
        await tx.petWallet.update({ where: { userId }, data: spent });
        return this.view(nest, { ...wallet, ...spent });
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw nestOpen();
      throw err;
    }
  }

  /**
   * The roll pool by effective availability (`availabilityOverride ??
   * availability`) — rollNest falls through to higher tiers, so the pool
   * itself must exclude what a nest may never offer:
   *   invite  → NEST, never LEGENDARY (even if overridden to NEST)
   *   treat   → NEST + TREAT_ONLY
   *   starter → NEST, COMMON/UNCOMMON only (no pity)
   * EVENT and RETIRED never.
   */
  private async rollInput(
    tx: Tx,
    userId: string,
    kind: NestKind,
    wallet: LockedPetWallet,
  ): Promise<{
    pool: { key: string; rarity: PetRarity }[];
    owned: Set<string>;
    odds: PetOdds;
    force: boolean;
  }> {
    const [rows, ownedRows, cfg] = await Promise.all([
      tx.petCatalogEntry.findMany({
        select: {
          key: true,
          rarity: true,
          availability: true,
          availabilityOverride: true,
        },
      }),
      tx.petInstance.findMany({
        where: { userId },
        select: { entryKey: true },
      }),
      this.config.getMany([ODDS_KEY[kind], 'pets.pityThreshold'], tx),
    ]);
    const allowed = (a: string) =>
      a === 'NEST' || (kind === 'treat' && a === 'TREAT_ONLY');
    // Rarity guard independent of availability: an admin may override a
    // LEGENDARY to NEST, and rollNest's tier fallback / pity would reach it.
    const rarityAllowed = (r: string) =>
      kind === 'treat'
        ? true
        : kind === 'invite'
          ? r !== 'LEGENDARY'
          : r === 'COMMON' || r === 'UNCOMMON';
    const pool = rows
      .filter((r) => allowed(effectiveAvailability(r)))
      .filter((r) => rarityAllowed(r.rarity))
      .filter((r) => petEntry(r.key)) // renderable only
      .map((r) => ({ key: r.key, rarity: r.rarity as PetRarity }));
    return {
      pool,
      owned: new Set(ownedRows.map((r) => r.entryKey)),
      odds: cfg[ODDS_KEY[kind]] as PetOdds,
      force:
        kind !== 'starter' &&
        wallet.nestsSinceRarePlus >= cfg['pets.pityThreshold'],
    };
  }

  private findOpen(
    db: Tx | PrismaService,
    userId: string,
  ): Promise<NestRow | null> {
    return db.petNest.findFirst({ where: { userId, status: 'OPEN' } });
  }

  private async view(
    nest: NestRow,
    wallet: LockedPetWallet,
  ): Promise<NestView> {
    const kind = nest.kind as NestKind;
    const cfg = await this.config.getMany([
      ODDS_KEY[kind],
      'pets.pityThreshold',
    ]);
    return {
      id: nest.id,
      kind,
      candidates: nest.candidates
        .map(toCandidateView)
        .filter((c): c is NestCandidateView => c !== null),
      rerollUsed: nest.rerollUsed,
      odds: cfg[ODDS_KEY[kind]] as PetOdds,
      pity: {
        count: wallet.nestsSinceRarePlus,
        threshold: cfg['pets.pityThreshold'],
      },
    };
  }
}
