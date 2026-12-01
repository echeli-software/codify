import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import {
  NotificationService,
  type NotifyContent,
} from '../notifications/notification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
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

/** What a transaction granted one user, for its single PET_REWARD notice. */
interface PendingNotice extends PetGrantAmount {
  /** A reason-key row written by that transaction: visible once it commits. */
  probeKey: string;
}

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
    body: pt
      ? 'Seus estudos renderam. Abra um ninho quando quiser.'
      : 'Your studying paid off. Open a nest whenever you like.',
    deepLink: '/pets',
    data: {
      invites: String(g.invites),
      treats: String(g.treats),
    },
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
 * naming everything that transaction granted, sent only after it commits
 * (the reason-key row becomes visible) and never when nothing was granted.
 */
@Injectable()
export class PetGrantsService {
  private readonly logger = new Logger(PetGrantsService.name);
  private readonly pending = new WeakMap<object, Map<string, PendingNotice>>();
  private readonly inflight = new Set<Promise<void>>();
  /** Back-off (ms) while waiting for the granting transaction to commit. */
  commitPollMs = [50, 250, 1000, 5000, 15000];

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: GamificationConfigService,
    private readonly wallets: PetWalletService,
    private readonly notifications: NotificationService,
  ) {}

  /**
   * Grant invites / treats for `reasonKey` (`streak:{days}`, `level5:{n}`,
   * `course:{courseId}`, `course3:{count}`, `league:{tier}`). Returns what
   * was actually credited — capped by the wallet max, zero on a replay.
   */
  async grant(
    tx: Tx,
    userId: string,
    amount: { invites?: number; treats?: number },
    reasonKey: string,
  ): Promise<PetGrantAmount> {
    return (await this.claim(tx, userId, amount, reasonKey)).granted;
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
    const p = this.pending.get(tx)?.get(userId);
    return p ? { invites: p.invites, treats: p.treats } : null;
  }

  /** Resolves once every scheduled notification settled (tests). */
  async settled(): Promise<void> {
    while (this.inflight.size) await Promise.all([...this.inflight]);
  }

  private async claim(
    tx: Tx,
    userId: string,
    amount: { invites?: number; treats?: number },
    reasonKey: string,
  ): Promise<Claim> {
    const want = {
      invites: Math.max(0, Math.trunc(amount.invites ?? 0)),
      treats: Math.max(0, Math.trunc(amount.treats ?? 0)),
    };
    if (want.invites === 0 && want.treats === 0)
      return { claimed: false, granted: NONE, wallet: null };

    // Lock first so one user's grants (and nest spends) run one at a time.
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
      this.record(tx, userId, granted, key);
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

  /** Add to the transaction's notice for `userId`; schedule it on first use. */
  private record(
    tx: Tx,
    userId: string,
    g: PetGrantAmount,
    probeKey: string,
  ): void {
    let byUser = this.pending.get(tx);
    if (!byUser) {
      byUser = new Map();
      this.pending.set(tx, byUser);
    }
    const p = byUser.get(userId);
    if (p) {
      p.invites += g.invites;
      p.treats += g.treats;
      return;
    }
    const notice: PendingNotice = { ...g, probeKey };
    byUser.set(userId, notice);
    const run = this.notifyAfterCommit(userId, notice).finally(() =>
      this.inflight.delete(run),
    );
    this.inflight.add(run);
  }

  /**
   * Wait until the granting transaction committed (its reason-key row is
   * visible outside it), then send one PET_REWARD with its final totals. A
   * rolled-back transaction never shows the row — nothing is sent.
   */
  private async notifyAfterCommit(
    userId: string,
    notice: PendingNotice,
  ): Promise<void> {
    try {
      for (const ms of this.commitPollMs) {
        await new Promise((r) => setTimeout(r, ms));
        const row = await this.prisma.idempotencyRecord.findUnique({
          where: { key: notice.probeKey },
          select: { key: true },
        });
        if (!row) continue;
        const g = { invites: notice.invites, treats: notice.treats };
        await this.notifications.notify(userId, ({ locale }) =>
          petRewardCopy(locale, g),
        );
        return;
      }
    } catch (err) {
      // A notification failure never fails (or follows) the grant.
      this.logger.warn(
        `PET_REWARD to ${userId} failed: ${(err as Error).message}`,
      );
    }
  }
}

function add(a: PetGrantAmount, b: PetGrantAmount): PetGrantAmount {
  return { invites: a.invites + b.invites, treats: a.treats + b.treats };
}
