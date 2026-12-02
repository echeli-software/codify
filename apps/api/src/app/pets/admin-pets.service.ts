import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  PET_EVENT_NAMES,
  nextEventWindow,
  petEntry,
  type PetAvailability,
  type PetEventKey,
  type PetFamily,
  type PetOdds,
  type PetRarity,
} from '@codify/domain';
import { AuditService } from '../audit/audit.service.js';
import type { ApiUser } from '../auth/auth.types.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { lockUserRow } from '../gamification/user-lock.js';
import { NotificationService } from '../notifications/notification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  INBOX_ONLY,
  petNameResetCopy,
} from '../user-reports/moderation-copy.js';
import type {
  AdminPetCatalog,
  AdminPetCatalogEntry,
  AdminPetEvent,
  AdminPetWalletGrantDto,
  AdminPetWalletGrantResult,
  AdminUserPets,
  UpdatePetCatalogEntryDto,
  UpdatePetEventDto,
} from './admin-pets.dto.js';
import { PET_GRANT_SCOPE, PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { effectiveAvailability } from './pet-views.js';
import { PetsService } from './pets.service.js';

/** Audit action of an admin invite / treat grant. */
export const PET_WALLET_GRANT_AUDIT_ACTION = 'user.pet_wallet_granted';
/**
 * Nulls the nickname of `userId`'s pet `entryKey` (in the caller's
 * transaction when given one). Returns the nickname it cleared, or null
 * when there was none (or no such pet): nothing written.
 */
export async function clearPetNickname(
  db: Pick<Prisma.TransactionClient, 'petInstance'>,
  userId: string,
  entryKey: string,
): Promise<string | null> {
  const where = { userId_entryKey: { userId, entryKey } };
  const pet = await db.petInstance.findUnique({
    where,
    select: { nickname: true },
  });
  const nickname = pet?.nickname ?? null;
  if (nickname === null) return null;
  await db.petInstance.update({ where, data: { nickname: null } });
  return nickname;
}

/** Audit action of a staff nickname clear (Pets tab or the Reports queue). */
export const PET_NAME_CLEARED_AUDIT_ACTION = 'user.pet_name_cleared';

interface CatalogRow {
  key: string;
  no: number;
  rarity: string;
  family: string;
  eventKey: string | null;
  availability: string;
  availabilityOverride: string | null;
  codexOrder: number;
  codexOrderOverride: number | null;
  releasedAt: Date;
}

interface EventRow {
  key: string;
  entryKeys: string[];
  startsAt: Date;
  endsAt: Date;
  goalLessons: number;
  isActive: boolean;
}

const YEAR_MS = 365 * 86_400_000;

/**
 * Pets admin (ADMIN only): catalog availability / codex-order overrides,
 * event windows and goals, and a student's pets with a capped invite /
 * treat grant. Every mutation is audited.
 *
 * Event windows recur yearly from the stored one (`eventWindowAt`), so an
 * edit moves every later year too; a movable holiday (carnaval) is edited
 * each year.
 */
@Injectable()
export class AdminPetsService {
  private readonly logger = new Logger(AdminPetsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: GamificationConfigService,
    private readonly wallets: PetWalletService,
    private readonly grants: PetGrantsService,
    private readonly pets: PetsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  // ─── Catalog ───────────────────────────────────────────────────────────

  async catalog(): Promise<AdminPetCatalog> {
    const [rows, cfg] = await Promise.all([
      this.prisma.petCatalogEntry.findMany({ orderBy: { no: 'asc' } }),
      this.config.getMany([
        'pets.odds.invite',
        'pets.odds.treat',
        'pets.odds.starter',
        'pets.pityThreshold',
        'pets.maxInvites',
        'pets.maxTreats',
      ]),
    ]);
    return {
      entries: (rows as CatalogRow[])
        .map(toCatalogEntry)
        .sort((a, b) => a.no - b.no),
      odds: {
        invite: cfg['pets.odds.invite'] as PetOdds,
        treat: cfg['pets.odds.treat'] as PetOdds,
        starter: cfg['pets.odds.starter'] as PetOdds,
      },
      pityThreshold: cfg['pets.pityThreshold'],
      maxInvites: cfg['pets.maxInvites'],
      maxTreats: cfg['pets.maxTreats'],
    };
  }

  /**
   * Sets or clears (null) the availability / codex-order overrides. Rolls
   * read the effective availability, so a retired entry leaves every nest
   * pool at once — but it is never taken from students who already have it.
   */
  async updateCatalogEntry(
    actor: ApiUser,
    key: string,
    body: UpdatePetCatalogEntryDto,
  ): Promise<AdminPetCatalogEntry> {
    const row = (await this.prisma.petCatalogEntry.findUnique({
      where: { key },
    })) as CatalogRow | null;
    if (!row)
      throw new NotFoundException({
        code: 'pets.entry_not_found',
        message: 'No such pet catalog entry',
      });
    if (body.availabilityOverride)
      assertOverrideAllowed(row, body.availabilityOverride);
    const data: {
      availabilityOverride?: PetAvailability | null;
      codexOrderOverride?: number | null;
    } = {};
    if (body.availabilityOverride !== undefined)
      data.availabilityOverride = body.availabilityOverride;
    if (body.codexOrderOverride !== undefined)
      data.codexOrderOverride = body.codexOrderOverride;
    const updated = (await this.prisma.petCatalogEntry.update({
      where: { key },
      data,
    })) as CatalogRow;
    await this.audit.record(actor, {
      action: 'pets.catalog_override',
      entity: 'PetCatalogEntry',
      entityId: key,
      before: overrides(row),
      after: overrides(updated),
    });
    return toCatalogEntry(updated);
  }

  // ─── Events ────────────────────────────────────────────────────────────

  async events(now = new Date()): Promise<AdminPetEvent[]> {
    const rows = (await this.prisma.petEvent.findMany({
      orderBy: { startsAt: 'asc' },
    })) as EventRow[];
    return rows
      .map((r) => toEventView(r, now))
      .sort((a, b) => a.next.startsAt.localeCompare(b.next.startsAt));
  }

  /**
   * Edits the stored window (half-open `[startsAt, endsAt)`, shorter than a
   * year so occurrences never overlap), the goal and the active flag.
   */
  async updateEvent(
    actor: ApiUser,
    key: string,
    body: UpdatePetEventDto,
    now = new Date(),
  ): Promise<AdminPetEvent> {
    const row = (await this.prisma.petEvent.findUnique({
      where: { key },
    })) as EventRow | null;
    if (!row)
      throw new NotFoundException({
        code: 'pets.event_not_found',
        message: 'No such pet event',
      });
    const startsAt = body.startsAt ? new Date(body.startsAt) : row.startsAt;
    const endsAt = body.endsAt ? new Date(body.endsAt) : row.endsAt;
    const span = endsAt.getTime() - startsAt.getTime();
    if (!(span > 0) || span >= YEAR_MS)
      throw new BadRequestException({
        code: 'pets.event_window_invalid',
        message: 'The event must start before it ends, within one year',
      });
    const updated = (await this.prisma.petEvent.update({
      where: { key },
      data: {
        startsAt,
        endsAt,
        ...(body.goalLessons !== undefined
          ? { goalLessons: body.goalLessons }
          : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    })) as EventRow;
    await this.audit.record(actor, {
      action: 'pets.event_update',
      entity: 'PetEvent',
      entityId: key,
      before: eventFields(row),
      after: eventFields(updated),
    });
    return toEventView(updated, now);
  }

  // ─── A student's pets ──────────────────────────────────────────────────

  async userPets(userId: string): Promise<AdminUserPets> {
    await this.requireUser(userId);
    return this.pets.overview(userId);
  }

  /**
   * Grants invites / treats through the study-grant path: capped by the
   * wallet max, the student's PET_REWARD notice (gift copy: "a gift from
   * the Codify team") after commit. The reason key
   * is `admin:{actorId}:{Idempotency-Key}` (a fresh UUID without the
   * header), so a retried POST is a replay: nothing granted, no second
   * audit row (`replayed: true`). Audited with what was asked and what the
   * cap let through.
   */
  async grantWallet(
    actor: ApiUser,
    userId: string,
    body: AdminPetWalletGrantDto,
    idempotencyKey?: string,
  ): Promise<AdminPetWalletGrantResult> {
    const requested = {
      invites: body.invites ?? 0,
      treats: body.treats ?? 0,
    };
    if (requested.invites <= 0 && requested.treats <= 0)
      throw new BadRequestException({
        code: 'pets.grant_empty',
        message: 'Grant at least one invite or treat',
      });
    await this.requireUser(userId);

    const grantId = cleanIdempotencyKey(idempotencyKey) ?? randomUUID();
    const reasonKey = `admin:${actor.userId}:${grantId}`;
    const owner: { tx?: Prisma.TransactionClient } = {};
    const { before, granted, replayed } = await this.prisma.$transaction(
      async (tx) => {
        owner.tx = tx;
        // User → wallet, the app-wide lock order (the idempotency row's FK
        // takes a KEY SHARE lock on User).
        await lockUserRow(tx, userId);
        const wallet = await this.wallets.lock(tx, userId);
        const before = { invites: wallet.invites, treats: wallet.treats };
        // Under the wallet lock, so concurrent retries see each other.
        const seen = await tx.idempotencyRecord.findUnique({
          where: { key: `${PET_GRANT_SCOPE}:${userId}:${reasonKey}` },
        });
        if (seen)
          return { before, granted: { invites: 0, treats: 0 }, replayed: true };
        const granted = await this.grants.grant(
          tx,
          userId,
          requested,
          reasonKey,
          'gift',
        );
        return { before, granted, replayed: false };
      },
    );
    if (owner.tx) await this.grants.flush(owner.tx);

    if (!replayed)
      await this.audit.record(actor, {
        action: PET_WALLET_GRANT_AUDIT_ACTION,
        entity: 'User',
        entityId: userId,
        diff: { grantId, requested, granted },
        before,
        after: {
          invites: before.invites + granted.invites,
          treats: before.treats + granted.treats,
        },
      });
    const wallet = await this.wallets.view(await this.wallets.snapshot(userId));
    return { requested, granted, replayed, wallet };
  }

  /**
   * Clears a pet's nickname (staff moderation, spec §8). Audited
   * `user.pet_name_cleared`; the owner gets a neutral inbox notice (no
   * push, no email). A pet with no nickname is a no-op: nothing audited
   * or announced.
   */
  async clearPetName(
    actor: ApiUser,
    userId: string,
    entryKey: string,
  ): Promise<{ ok: true; cleared: boolean }> {
    await this.requireUser(userId);
    const owned = await this.prisma.petInstance.findUnique({
      where: { userId_entryKey: { userId, entryKey } },
      select: { nickname: true },
    });
    if (!owned)
      throw new NotFoundException({
        code: 'pets.not_owned',
        message: 'The user has no such pet',
      });
    const before = await clearPetNickname(this.prisma, userId, entryKey);
    if (before === null) return { ok: true, cleared: false };
    await this.announcePetNameCleared(actor, userId, entryKey, before);
    return { ok: true, cleared: true };
  }

  /**
   * After a nickname clear has committed: the `user.pet_name_cleared`
   * audit row and the owner's inbox notice. A failed notice never undoes
   * the clear.
   */
  async announcePetNameCleared(
    actor: ApiUser,
    userId: string,
    entryKey: string,
    nickname: string,
  ): Promise<void> {
    await this.audit.record(actor, {
      action: PET_NAME_CLEARED_AUDIT_ACTION,
      entity: 'User',
      entityId: userId,
      before: { entryKey, nickname },
      after: { entryKey, nickname: null },
    });
    try {
      await this.notifications.notify(
        userId,
        ({ locale }) => petNameResetCopy(locale),
        INBOX_ONLY,
      );
    } catch (err) {
      this.logger.warn(
        `Pet name notice to ${userId} failed: ${(err as Error).message}`,
      );
    }
  }

  private async requireUser(userId: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');
  }
}

/**
 * Overrides that would make an entry unobtainable or mislabelled: EVENT
 * only for entries an event awards (else no student could ever get it and
 * its family badge would be impossible); NEST never for a LEGENDARY (invite
 * pools exclude legendaries, so it would behave like TREAT_ONLY).
 */
function assertOverrideAllowed(row: CatalogRow, value: PetAvailability) {
  const reason =
    value === 'EVENT' && !row.eventKey
      ? 'Only an event entry can be EVENT'
      : value === 'NEST' && row.rarity === 'LEGENDARY'
        ? 'A legendary cannot be NEST (invite nests never offer it)'
        : null;
  if (reason)
    throw new BadRequestException({
      code: 'pets.invalid_override',
      message: reason,
    });
}

/** A usable Idempotency-Key header value, or null. */
function cleanIdempotencyKey(raw: string | undefined): string | null {
  const key = raw?.trim();
  return key && /^[\w.:-]{1,128}$/.test(key) ? key : null;
}

function overrides(r: CatalogRow) {
  return {
    availabilityOverride: r.availabilityOverride,
    codexOrderOverride: r.codexOrderOverride,
  };
}

function eventFields(r: EventRow) {
  return {
    startsAt: r.startsAt.toISOString(),
    endsAt: r.endsAt.toISOString(),
    goalLessons: r.goalLessons,
    isActive: r.isActive,
  };
}

function toCatalogEntry(r: CatalogRow): AdminPetCatalogEntry {
  const code = petEntry(r.key);
  return {
    key: r.key,
    no: r.no,
    rarity: r.rarity as PetRarity,
    family: r.family as PetFamily,
    event: (r.eventKey as PetEventKey | null) ?? null,
    names: code?.names ?? null,
    art: code?.art ?? null,
    availability: r.availability as PetAvailability,
    availabilityOverride: r.availabilityOverride as PetAvailability | null,
    effectiveAvailability: effectiveAvailability(r),
    codexOrder: r.codexOrder,
    codexOrderOverride: r.codexOrderOverride,
    releasedAt: r.releasedAt.toISOString(),
  };
}

function toEventView(r: EventRow, now: Date): AdminPetEvent {
  const key = r.key as PetEventKey;
  const next = nextEventWindow(r, now);
  return {
    key,
    names: {
      'en-US': PET_EVENT_NAMES['en-US'][key] ?? r.key,
      'pt-BR': PET_EVENT_NAMES['pt-BR'][key] ?? r.key,
    },
    entries: r.entryKeys.flatMap((k) => {
      const e = petEntry(k);
      return e ? [{ key: k, names: e.names, art: e.art }] : [];
    }),
    ...eventFields(r),
    next: {
      startsAt: next.startsAt.toISOString(),
      endsAt: next.endsAt.toISOString(),
    },
  };
}
