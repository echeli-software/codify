import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { petEntry, resolveIdentityColor } from '@codify/domain';
import { AuditService } from '../audit/audit.service.js';
import type { ApiUser } from '../auth/auth.types.js';
import { FALLBACK_DISPLAY_NAME } from '../auth/clerk.service.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { NotificationService } from '../notifications/notification.service.js';
import {
  AdminPetsService,
  clearPetNickname,
} from '../pets/admin-pets.service.js';
import {
  DEFAULT_CONFIG_READER,
  loadPublicIdentities,
} from '../pets/pet-views.js';
import type { PublicIdentity } from '../pets/pets.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import {
  INBOX_ONLY,
  displayNameResetCopy,
  reportClosedCopy,
} from './moderation-copy.js';
import type {
  AdminUserReportItem,
  AdminUserReportPage,
  ResolveUserReportResult,
  UserReportAction,
  UserReportReason,
  UserReportStatus,
} from './user-reports.dto.js';

/** At most this many reports per reporter per rolling 24 h (spec §8, §15). */
export const REPORTS_PER_DAY = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 50;

export const REPORT_RESOLVED_AUDIT_ACTION = 'user.report_resolved';
export const DISPLAY_NAME_RESET_AUDIT_ACTION = 'user.display_name_reset';

/** What a resolve actually did (a requested action with nothing to act on is a dismiss). */
type Applied = UserReportAction;

const RESOLUTION: Record<
  Applied,
  { status: UserReportStatus; resolution: string }
> = {
  clear_nickname: { status: 'RESOLVED', resolution: 'nickname_cleared' },
  reset_display_name: { status: 'RESOLVED', resolution: 'display_name_reset' },
  dismiss: { status: 'DISMISSED', resolution: 'dismissed' },
};

type Db = Pick<Prisma.TransactionClient, 'user'>;

/**
 * Reports of another user's display name or pet nickname, and the staff
 * queue that acts on them (spec §8).
 *
 * - One OPEN report per (reporter, target, reason). The partial unique index
 *   `UserReport_open_unique` enforces it, not a read-then-write: a double
 *   tap or a second tab hits the index and is a no-op success.
 * - Rate limited per reporter: a per-reporter advisory lock, count and
 *   insert in one transaction, so concurrent posts can't overshoot. Not a
 *   `FOR UPDATE` on the reporter's User row: the insert's FK takes KEY SHARE
 *   on the target's row, so two users reporting each other would deadlock.
 *   Checked before the target is looked up, so a 429 says nothing about
 *   whether the target exists.
 * - An unknown or deleted target is a silent `{ ok: true }` with nothing
 *   stored (no existence oracle), and the attempt still counts toward the
 *   reporter's limit (`misses`).
 * - Nothing is hidden on a report: the reported user's payloads change only
 *   when staff act. The reported user is never told who reported.
 */
@Injectable()
export class UserReportsService {
  private readonly logger = new Logger(UserReportsService.name);
  private readonly config: Pick<GamificationConfigService, 'getMany'>;
  /**
   * Reports at unknown or deleted targets, per reporter (timestamps, ms).
   * Nothing is stored for them, so they are counted here: process-local,
   * which bounds them per instance rather than leaving them unlimited.
   */
  private readonly misses = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
    private readonly adminPets: AdminPetsService,
    @Optional() config?: GamificationConfigService,
  ) {
    this.config = config ?? DEFAULT_CONFIG_READER;
  }

  // ─── Student ───────────────────────────────────────────────────────────

  async report(
    reporterId: string,
    targetId: string,
    reason: UserReportReason,
    now = new Date(),
  ): Promise<{ ok: true }> {
    if (reporterId === targetId)
      throw new BadRequestException({
        code: 'reports.self',
        message: 'You cannot report yourself',
      });

    try {
      await this.prisma.$transaction(async (tx) => {
        // Serialises this reporter's posts: the count below can't race.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`user-report:${reporterId}`}))`;
        const since = now.getTime() - DAY_MS;
        const missed = (this.misses.get(reporterId) ?? []).filter(
          (t) => t > since,
        );
        if (missed.length) this.misses.set(reporterId, missed);
        else this.misses.delete(reporterId);
        const recent =
          missed.length +
          (await tx.userReport.count({
            where: { reporterId, createdAt: { gt: new Date(since) } },
          }));
        // Before the target lookup: a 429 must not reveal whether it exists.
        if (recent >= REPORTS_PER_DAY)
          throw new HttpException(
            {
              code: 'reports.rate_limited',
              message: 'Too many reports. Try again later.',
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        const target = await tx.user.findFirst({
          where: { id: targetId, deletedAt: null },
          select: {
            displayName: true,
            activePet: { select: { entryKey: true, nickname: true } },
          },
        });
        if (!target) {
          // Same answer as a real report; the attempt still counts.
          this.misses.set(reporterId, [...missed, now.getTime()]);
          return;
        }
        await tx.userReport.create({
          data: {
            reporterId,
            targetId,
            reason,
            displayNameSnapshot: target.displayName,
            petKeySnapshot: target.activePet?.entryKey ?? null,
            nicknameSnapshot: target.activePet?.nickname ?? null,
            createdAt: now,
          },
        });
      });
    } catch (err) {
      // `UserReport_open_unique`: this report is already open. A repeat is
      // a no-op, so the double tap and the second tab both succeed. Mapped
      // here, outside the (now rolled back) transaction.
      if (!isUniqueViolation(err)) throw err;
    }
    return { ok: true };
  }

  // ─── Staff queue ───────────────────────────────────────────────────────

  /**
   * OPEN reports oldest first (a queue); closed ones newest first. Reports
   * about deleted accounts are left out (the purge removes them later).
   */
  async list(query: {
    status?: UserReportStatus;
    cursor?: string;
    targetId?: string;
  }): Promise<AdminUserReportPage> {
    const status = query.status ?? 'OPEN';
    const dir = status === 'OPEN' ? 'asc' : 'desc';
    const rows = await this.prisma.userReport.findMany({
      where: {
        status,
        ...(query.targetId ? { targetId: query.targetId } : {}),
        target: { deletedAt: null },
      },
      orderBy: [{ createdAt: dir }, { id: dir }],
      take: PAGE_SIZE + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      select: {
        id: true,
        reason: true,
        status: true,
        createdAt: true,
        displayNameSnapshot: true,
        petKeySnapshot: true,
        nicknameSnapshot: true,
        reporter: { select: { id: true, displayName: true } },
        target: {
          select: {
            id: true,
            displayName: true,
            activePet: { select: { entryKey: true, nickname: true } },
          },
        },
      },
    });
    const page = rows.slice(0, PAGE_SIZE);
    const identities = await loadPublicIdentities(
      this.prisma,
      this.config,
      page.map((r) => r.target.id),
      { ownerView: true },
    );
    const items: AdminUserReportItem[] = page.map((r) => {
      const petKey = r.target.activePet?.entryKey ?? null;
      return {
        id: r.id,
        reason: r.reason as UserReportReason,
        createdAt: r.createdAt.toISOString(),
        status: r.status as UserReportStatus,
        reporter: { id: r.reporter.id, displayName: r.reporter.displayName },
        target: {
          id: r.target.id,
          displayName: r.target.displayName,
          identity:
            identities.get(r.target.id) ??
            bareIdentity(r.target.id, r.target.displayName),
          currentNickname: r.target.activePet?.nickname ?? null,
          petKey,
          rarity: (petKey && petEntry(petKey)?.rarity) || null,
        },
        snapshot: {
          displayName: r.displayNameSnapshot,
          nickname: r.nicknameSnapshot,
          petKey: r.petKeySnapshot,
        },
      };
    });
    return {
      items,
      nextCursor: rows.length > PAGE_SIZE ? page[page.length - 1].id : null,
    };
  }

  /**
   * Closes this report and every other OPEN one on the same target and
   * reason, and applies the action, in one transaction: the guarded close
   * runs first, so two staff acting at once close each report once (the
   * loser gets 409) and the action is never applied without its closure.
   *
   * The action is deliberately not checked against the report's reason:
   * staff may, say, reset a display name on an OTHER report.
   *
   * - clear_nickname clears the pet the reporter saw (`petKeySnapshot`, or
   *   an explicit `petKey`), not whatever pet is active now.
   * - A requested action with nothing to act on (no nickname, the name is
   *   already 'Learner', the target account is deleted) is recorded as
   *   `dismissed`, never as done.
   *
   * After commit: the audits (`user.report_resolved`, plus the action's own
   * audit), the target's notice when something changed, and a neutral
   * inbox notice to each reporter whose report closed. Notices are best
   * effort, one at a time: a failure for one never stops the rest.
   */
  async resolve(
    actor: ApiUser,
    reportId: string,
    action: UserReportAction,
    opts: { petKey?: string; now?: Date } = {},
  ): Promise<ResolveUserReportResult> {
    const now = opts.now ?? new Date();
    const report = await this.prisma.userReport.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        status: true,
        targetId: true,
        reason: true,
        petKeySnapshot: true,
      },
    });
    if (!report)
      throw new NotFoundException({
        code: 'reports.not_found',
        message: 'No such report',
      });
    if (report.status !== 'OPEN') throw closedError();
    const petKey = opts.petKey ?? report.petKeySnapshot;

    const outcome = await this.prisma.$transaction(async (tx) => {
      const open = await tx.userReport.findMany({
        where: {
          targetId: report.targetId,
          reason: report.reason,
          status: 'OPEN',
        },
        select: { id: true, reporterId: true },
      });
      if (!open.some((r) => r.id === reportId)) throw closedError();

      const target = await tx.user.findUnique({
        where: { id: report.targetId },
        select: { deletedAt: true },
      });
      // Closing first: under a concurrent resolve, this blocks on the row
      // locks and then matches nothing, so we bail before any write.
      const ids = open.map((r) => r.id);
      const close = (applied: Applied) =>
        tx.userReport.updateMany({
          where: { id: { in: ids }, status: 'OPEN' },
          data: {
            ...RESOLUTION[applied],
            resolverId: actor.userId,
            resolvedAt: now,
          },
        });

      let applied: Applied = 'dismiss';
      let clearedNickname: string | null = null;
      let previousName: string | null = null;
      if (target && !target.deletedAt) {
        if (action === 'clear_nickname' && petKey) {
          const pet = await tx.petInstance.findUnique({
            where: {
              userId_entryKey: { userId: report.targetId, entryKey: petKey },
            },
            select: { nickname: true },
          });
          if (pet?.nickname) applied = 'clear_nickname';
        } else if (action === 'reset_display_name') {
          const user = await tx.user.findUnique({
            where: { id: report.targetId },
            select: { displayName: true },
          });
          if (user && user.displayName !== FALLBACK_DISPLAY_NAME)
            applied = 'reset_display_name';
        }
      }
      const res = await close(applied);
      // Someone else closed some of these meanwhile: roll back, theirs wins.
      if (res.count !== ids.length) throw closedError();

      if (applied === 'clear_nickname' && petKey)
        clearedNickname = await clearPetNickname(tx, report.targetId, petKey);
      else if (applied === 'reset_display_name')
        previousName = await applyDisplayNameReset(tx, report.targetId);
      return { open, applied, clearedNickname, previousName };
    });

    if (outcome.clearedNickname !== null && petKey)
      await this.adminPets.announcePetNameCleared(
        actor,
        report.targetId,
        petKey,
        outcome.clearedNickname,
      );
    if (outcome.previousName !== null)
      await this.announceDisplayNameReset(
        actor,
        report.targetId,
        outcome.previousName,
      );
    await this.audit.record(actor, {
      action: REPORT_RESOLVED_AUDIT_ACTION,
      entity: 'UserReport',
      entityId: reportId,
      diff: {
        action,
        applied: outcome.applied,
        targetId: report.targetId,
        reason: report.reason,
        ...(action === 'clear_nickname' ? { petKey } : {}),
        resolved: outcome.open.length,
        reportIds: outcome.open.map((r) => r.id),
      },
    });
    for (const reporterId of new Set(outcome.open.map((r) => r.reporterId)))
      await this.safeNotify(
        reporterId,
        ({ locale }) => reportClosedCopy(locale),
        now,
      );
    return {
      ok: true,
      resolved: outcome.open.length,
      applied: outcome.applied,
    };
  }

  /**
   * Resets a display name to the 'Learner' fallback (staff moderation).
   * Audited `user.display_name_reset`; the user gets a neutral inbox notice.
   */
  async resetDisplayName(
    actor: ApiUser,
    userId: string,
  ): Promise<{ ok: true; displayName: string }> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!user)
      throw new NotFoundException({
        code: 'users.not_found',
        message: 'User not found',
      });
    const before = await applyDisplayNameReset(this.prisma, userId);
    if (before !== null)
      await this.announceDisplayNameReset(actor, userId, before);
    return { ok: true, displayName: FALLBACK_DISPLAY_NAME };
  }

  private async announceDisplayNameReset(
    actor: ApiUser,
    userId: string,
    before: string,
  ): Promise<void> {
    await this.audit.record(actor, {
      action: DISPLAY_NAME_RESET_AUDIT_ACTION,
      entity: 'User',
      entityId: userId,
      before: { displayName: before },
      after: { displayName: FALLBACK_DISPLAY_NAME },
    });
    await this.safeNotify(userId, ({ locale }) => displayNameResetCopy(locale));
  }

  /** Inbox-only notice; a failure is logged, never thrown. */
  private async safeNotify(
    userId: string,
    content: Parameters<NotificationService['notify']>[1],
    now?: Date,
  ): Promise<void> {
    try {
      await this.notifications.notify(userId, content, {
        ...INBOX_ONLY,
        ...(now ? { now } : {}),
      });
    } catch (err) {
      this.logger.warn(
        `Moderation notice to ${userId} failed: ${(err as Error).message}`,
      );
    }
  }
}

/**
 * Sets the display name to 'Learner' (in the caller's transaction when
 * given one). Returns the previous name, or null when it already was
 * 'Learner' (nothing written).
 */
async function applyDisplayNameReset(
  db: Db,
  userId: string,
): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { displayName: true },
  });
  if (!user || user.displayName === FALLBACK_DISPLAY_NAME) return null;
  await db.user.update({
    where: { id: userId },
    data: { displayName: FALLBACK_DISPLAY_NAME },
  });
  return user.displayName;
}

function closedError() {
  return new ConflictException({
    code: 'reports.closed',
    message: 'This report is already closed',
  });
}

/** A target with no user row left (should not happen: reports cascade). */
function bareIdentity(id: string, displayName: string): PublicIdentity {
  return {
    displayName,
    pet: null,
    frame: null,
    background: null,
    color: resolveIdentityColor(id, null),
  };
}
