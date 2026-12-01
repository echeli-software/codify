import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { lockUserRow } from '../gamification/user-lock.js';
import {
  NotificationService,
  type NotifyContent,
} from '../notifications/notification.service.js';
import {
  PET_EVENT_NAMES,
  isCourseComplete,
  petEntry,
  type PetEventKey,
} from '@codify/domain';
import {
  PetWalletService,
  type LockedPetWallet,
} from './pet-wallet.service.js';

type Tx = Prisma.TransactionClient;

/** `IdempotencyRecord.scope` of a pet grant (key `pet_grant:{userId}:{reason}`). */
export const PET_GRANT_SCOPE = 'pet_grant';

export interface PetGrantAmount {
  invites: number;
  treats: number;
}

const NONE: PetGrantAmount = { invites: 0, treats: 0 };

/**
 * Why a grant happened — picks the PET_REWARD body: `study` (the study
 * triggers), `event`, or `gift` (an admin grant from the Codify team).
 */
export type PetGrantSource = 'study' | 'event' | 'gift';

const GRANT_BODY: Record<PetGrantSource, { pt: string; en: string }> = {
  study: {
    pt: 'Seus estudos renderam. Abra um ninho quando quiser.',
    en: 'Your studying paid off. Open a nest whenever you like.',
  },
  event: {
    pt: 'Presente de um evento. Abra um ninho quando quiser.',
    en: 'A gift from an event. Open a nest whenever you like.',
  },
  gift: {
    pt: 'Um presente da equipe Codify. Abra um ninho quando quiser.',
    en: 'A gift from the Codify team. Open a nest whenever you like.',
  },
};

interface Claim {
  /** False when the reason key was already used (a replay). */
  claimed: boolean;
  granted: PetGrantAmount;
  wallet: LockedPetWallet | null;
}

/**
 * PET_REWARD copy — names what was received; never mentions expiry (invites
 * and treats don't expire, docs/spec §8a anti-goals).
 */
export function petRewardCopy(
  locale: string,
  g: PetGrantAmount,
  source: PetGrantSource = 'study',
): NotifyContent {
  const pt = locale.startsWith('pt');
  const invites = pt
    ? g.invites === 1
      ? 'um convite de adoção 🪺'
      : `${g.invites} convites de adoção 🪺`
    : g.invites === 1
      ? 'an adoption invite 🪺'
      : `${g.invites} adoption invites 🪺`;
  const treats = pt
    ? g.treats === 1
      ? 'um petisco ✨'
      : `${g.treats} petiscos ✨`
    : g.treats === 1
      ? 'a treat ✨'
      : `${g.treats} treats ✨`;
  const what = [g.invites > 0 ? invites : null, g.treats > 0 ? treats : null]
    .filter(Boolean)
    .join(pt ? ' e ' : ' and ');
  return {
    kind: 'PET_REWARD',
    title: pt ? `Você ganhou ${what}` : `You got ${what}`,
    body: pt ? GRANT_BODY[source].pt : GRANT_BODY[source].en,
    deepLink: '/pets',
    data: {
      invites: String(g.invites),
      treats: String(g.treats),
    },
  };
}

/** A pet an event awarded (PetEventsService), announced after commit. */
export interface EventPetAward {
  entryKey: string;
  eventKey: PetEventKey;
}

/** PET_REWARD copy for an event pet: names the pet and the event. */
export function eventPetCopy(
  locale: string,
  award: EventPetAward,
): NotifyContent {
  const loc = locale.startsWith('pt') ? 'pt-BR' : 'en-US';
  const pet = petEntry(award.entryKey)?.names[loc] ?? award.entryKey;
  const event = PET_EVENT_NAMES[loc][award.eventKey] ?? award.eventKey;
  return {
    kind: 'PET_REWARD',
    title:
      loc === 'pt-BR'
        ? `${pet} veio morar com você 🐾`
        : `${pet} came to live with you 🐾`,
    body:
      loc === 'pt-BR'
        ? `Presente do evento ${event}. Veja na sua coleção.`
        : `A gift from the ${event} event. See it in your collection.`,
    deepLink: '/pets',
    data: { entryKey: award.entryKey, eventKey: award.eventKey },
  };
}

/**
 * Pets 2.0 grants (spec §7.3): adoption invites and treats earned by
 * studying — streak multiples of 7 / 30·100·365, every 5 levels, each
 * completed course (+ a treat every 3rd), the first promotion into each
 * league tier. Hooks call it inside their own transaction.
 *
 * Each grant is idempotent per reason key: an `IdempotencyRecord` (scope
 * `pet_grant`) written in the same transaction as the wallet increment, so
 * a replayed lesson / offline replay / re-run job never grants twice. The
 * wallet holds at most `pets.maxInvites` / `pets.maxTreats`; the excess is
 * dropped (no expiry, no backlog).
 *
 * One PET_REWARD notification (inbox + push) per transaction per user,
 * naming everything that transaction granted. Grants are collected per
 * transaction object; the transaction's owner calls `flush(tx)` right after
 * `$transaction` resolves (after-commit effect, like billing's webhook
 * `AfterCommit`). A transaction that throws is never flushed — its pending
 * notices are dropped with the tx object — so a rolled-back attempt and
 * its retry never both notify. Nothing is sent when nothing was granted.
 */
@Injectable()
export class PetGrantsService {
  private readonly logger = new Logger(PetGrantsService.name);
  /** Per transaction → user → source → amount granted. */
  private readonly pending = new WeakMap<
    object,
    Map<string, Map<PetGrantSource, PetGrantAmount>>
  >();
  private readonly pendingPets = new WeakMap<
    object,
    Map<string, EventPetAward[]>
  >();

  constructor(
    private readonly config: GamificationConfigService,
    private readonly wallets: PetWalletService,
    private readonly notifications: NotificationService,
  ) {}

  /**
   * Grant invites / treats for `reasonKey` (`streak:{days}`, `level5:{n}`,
   * `course:{courseId}`, `course3:{count}`, `league:{tier}`,
   * `admin:{actorId}:{key}`). Returns what was actually credited — capped by
   * the wallet max, zero on a replay. `source` picks the notice's copy.
   */
  async grant(
    tx: Tx,
    userId: string,
    amount: { invites?: number; treats?: number },
    reasonKey: string,
    source: PetGrantSource = 'study',
  ): Promise<PetGrantAmount> {
    return (await this.claim(tx, userId, amount, reasonKey, source)).granted;
  }

  /**
   * After a lesson's first completion (in its transaction): if that made the
   * course complete, grant the course reward. The wallet is locked BEFORE
   * the lessons are counted, so of two concurrent completions of a course's
   * last lessons the second waits for the first to commit and then counts
   * both (READ COMMITTED: each statement sees what committed before it).
   */
  async lessonCompleted(
    tx: Tx,
    userId: string,
    courseId: string,
  ): Promise<PetGrantAmount> {
    // User → wallet, the app-wide lock order.
    await lockUserRow(tx, userId);
    await this.wallets.lock(tx, userId);
    const courseLessons = { deletedAt: null, module: { courseId } };
    const total = await tx.lesson.count({ where: courseLessons });
    const done = await tx.progress.count({
      where: { userId, lesson: courseLessons },
    });
    if (!isCourseComplete(total, done)) return NONE;
    return this.courseCompleted(tx, userId, courseId);
  }

  /**
   * A course just became complete for the first time: an invite, and every
   * 3rd such course a treat too. A course counts once (`course:{courseId}`),
   * even when the cap absorbed its invite.
   */
  async courseCompleted(
    tx: Tx,
    userId: string,
    courseId: string,
  ): Promise<PetGrantAmount> {
    const c = await this.claim(
      tx,
      userId,
      { invites: 1 },
      `course:${courseId}`,
    );
    if (!c.claimed || !c.wallet) return NONE;
    const count = c.wallet.coursesCompleted + 1;
    await tx.petWallet.update({
      where: { userId },
      data: { coursesCompleted: count },
    });
    if (count % 3 !== 0) return c.granted;
    const treat = await this.grant(
      tx,
      userId,
      { treats: 1 },
      `course3:${count}`,
    );
    return add(c.granted, treat);
  }

  /** Promoted into `tier`: a treat the first time only. */
  async promotedInto(
    tx: Tx,
    userId: string,
    tier: string,
  ): Promise<PetGrantAmount> {
    const c = await this.claim(tx, userId, { treats: 1 }, `league:${tier}`);
    if (!c.claimed || !c.wallet) return NONE;
    // Bookkeeping only — the `league:{tier}` reason key is the guard.
    if (!c.wallet.promotedTiers.includes(tier)) {
      await tx.petWallet.update({
        where: { userId },
        data: { promotedTiers: [...c.wallet.promotedTiers, tier] },
      });
    }
    return c.granted;
  }

  /** Everything granted to `userId` so far in `tx` (null when nothing). */
  grantedIn(tx: Tx, userId: string): PetGrantAmount | null {
    const bySource = this.pending.get(tx)?.get(userId);
    if (!bySource) return null;
    return [...bySource.values()].reduce(add, NONE);
  }

  /**
   * Queue the PET_REWARD notice for a pet an event awarded in `tx`; sent by
   * {@link flush} with the transaction's other pet notices.
   */
  recordEventPet(tx: Tx, userId: string, award: EventPetAward): void {
    let byUser = this.pendingPets.get(tx);
    if (!byUser) {
      byUser = new Map();
      this.pendingPets.set(tx, byUser);
    }
    byUser.set(userId, [...(byUser.get(userId) ?? []), award]);
  }

  /**
   * After-commit: send the PET_REWARD notices `tx` collected — one per user
   * and grant source for invites/treats, one per event pet — once. Call it only after
   * `$transaction` resolved. Never throws.
   */
  async flush(tx: Tx): Promise<void> {
    const byUser = this.pending.get(tx);
    const pets = this.pendingPets.get(tx);
    this.pending.delete(tx);
    this.pendingPets.delete(tx);
    for (const [userId, bySource] of byUser ?? [])
      for (const [source, g] of bySource) {
        if (g.invites <= 0 && g.treats <= 0) continue;
        await this.send(userId, ({ locale }) =>
          petRewardCopy(locale, g, source),
        );
      }
    for (const [userId, awards] of pets ?? [])
      for (const award of awards)
        await this.send(userId, ({ locale }) => eventPetCopy(locale, award));
  }

  private async send(
    userId: string,
    build: (ctx: { locale: string }) => NotifyContent,
  ): Promise<void> {
    try {
      await this.notifications.notify(userId, build);
    } catch (err) {
      // A notification failure never fails the (committed) grant.
      this.logger.warn(
        `PET_REWARD to ${userId} failed: ${(err as Error).message}`,
      );
    }
  }

  private async claim(
    tx: Tx,
    userId: string,
    amount: { invites?: number; treats?: number },
    reasonKey: string,
    source: PetGrantSource = 'study',
  ): Promise<Claim> {
    const want = {
      invites: Math.max(0, Math.trunc(amount.invites ?? 0)),
      treats: Math.max(0, Math.trunc(amount.treats ?? 0)),
    };
    if (want.invites === 0 && want.treats === 0)
      return { claimed: false, granted: NONE, wallet: null };

    // Lock first so one user's grants (and nest spends) run one at a time —
    // User → wallet, the app-wide lock order (re-entrant within the tx; the
    // idempotency row's FK takes a KEY SHARE lock on User).
    await lockUserRow(tx, userId);
    const wallet = await this.wallets.lock(tx, userId);
    const key = `${PET_GRANT_SCOPE}:${userId}:${reasonKey}`;
    // skipDuplicates: a replay must not abort the caller's transaction.
    const { count } = await tx.idempotencyRecord.createMany({
      data: [{ key, scope: PET_GRANT_SCOPE, userId }],
      skipDuplicates: true,
    });
    if (count === 0) return { claimed: false, granted: NONE, wallet };

    const max = await this.config.getMany(
      ['pets.maxInvites', 'pets.maxTreats'],
      tx,
    );
    const granted = {
      invites: Math.min(
        want.invites,
        Math.max(0, max['pets.maxInvites'] - wallet.invites),
      ),
      treats: Math.min(
        want.treats,
        Math.max(0, max['pets.maxTreats'] - wallet.treats),
      ),
    };
    if (granted.invites > 0 || granted.treats > 0) {
      await tx.petWallet.update({
        where: { userId },
        data: {
          invites: wallet.invites + granted.invites,
          treats: wallet.treats + granted.treats,
        },
      });
      this.record(tx, userId, granted, source);
    }
    return {
      claimed: true,
      granted,
      wallet: {
        ...wallet,
        invites: wallet.invites + granted.invites,
        treats: wallet.treats + granted.treats,
      },
    };
  }

  /** Add to the transaction's pending notice for `userId` and `source`. */
  private record(
    tx: Tx,
    userId: string,
    g: PetGrantAmount,
    source: PetGrantSource,
  ): void {
    let byUser = this.pending.get(tx);
    if (!byUser) {
      byUser = new Map();
      this.pending.set(tx, byUser);
    }
    let bySource = byUser.get(userId);
    if (!bySource) {
      bySource = new Map();
      byUser.set(userId, bySource);
    }
    bySource.set(source, add(bySource.get(source) ?? NONE, g));
  }
}

function add(a: PetGrantAmount, b: PetGrantAmount): PetGrantAmount {
  return { invites: a.invites + b.invites, treats: a.treats + b.treats };
}
