import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { ApiUser } from '../auth/auth.types.js';
import { FALLBACK_DISPLAY_NAME } from '../auth/clerk.service.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { NotificationService } from '../notifications/notification.service.js';
import { AdminPetsService } from '../pets/admin-pets.service.js';
import {
  DEFAULT_CONFIG_READER,
  loadPublicIdentities,
} from '../pets/pet-views.js';
import type { PublicIdentity } from '../pets/pets.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { resolveIdentityColor } from '@codify/domain';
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

const RESOLUTION: Record<
  UserReportAction,
  { status: UserReportStatus; resolution: string }
> = {
  clear_nickname: { status: 'RESOLVED', resolution: 'nickname_cleared' },
  reset_display_name: { status: 'RESOLVED', resolution: 'display_name_reset' },
  dismiss: { status: 'DISMISSED', resolution: 'dismissed' },
};

/**
 * Reports of another user's display name or pet nickname, and the staff
 * queue that acts on them (spec §8).
 *
 * - One OPEN report per (reporter, target, reason). The partial unique index
 *   `UserReport_open_unique` enforces it, not a read-then-write: a double
 *   tap or a second tab hits the index and is a no-op success.
 * - Rate limited per reporter, checked before the target is looked up, so
 *   a 429 says nothing about whether the target exists.
 * - Nothing is hidden on a report: the reported user's payloads change only
 *   when staff act. The reported user is never told who reported.
 */
@Injectable()
export class UserReportsService {
  private readonly config: Pick<GamificationConfigService, 'getMany'>;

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

    // Before the target lookup: a 429 must not reveal whether it exists.
    const recent = await this.prisma.userReport.count({
      where: {
        reporterId,
        createdAt: { gt: new Date(now.getTime() - DAY_MS) },
      },
    });
    if (recent >= REPORTS_PER_DAY)
      throw new HttpException(
        {
          code: 'reports.rate_limited',
          message: 'Too many reports. Try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );

    const target = await this.prisma.user.findFirst({
      where: { id: targetId, deletedAt: null },
      select: {
        displayName: true,
        activePet: { select: { entryKey: true, nickname: true } },
      },
    });
    if (!target)
      throw new NotFoundException({
        code: 'reports.user_not_found',
        message: 'User not found',
      });

    try {
      await this.prisma.userReport.create({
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
    } catch (err) {
      // `UserReport_open_unique`: this report is already open. A repeat is
      // a no-op, so the double tap and the second tab both succeed.
      if (!isUniqueViolation(err)) throw err;
    }
    return { ok: true };
  }

  // ─── Staff queue ───────────────────────────────────────────────────────

  /** OPEN reports oldest first (a queue); closed ones newest first. */
  async list(query: {
    status?: UserReportStatus;
    cursor?: string;
  }): Promise<AdminUserReportPage> {
    const status = query.status ?? 'OPEN';
    const dir = status === 'OPEN' ? 'asc' : 'desc';
    const rows = await this.prisma.userReport.findMany({
      where: { status },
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
    const items: AdminUserReportItem[] = page.map((r) => ({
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
        petKey: r.target.activePet?.entryKey ?? null,
      },
      snapshot: {
        displayName: r.displayNameSnapshot,
        nickname: r.nicknameSnapshot,
        petKey: r.petKeySnapshot,
      },
    }));
    return {
      items,
      nextCursor: rows.length > PAGE_SIZE ? page[page.length - 1].id : null,
    };
  }

  /**
   * Closes this report and every other OPEN one on the same target and
   * reason, applies the action, audits `user.report_resolved` and tells
   * each reporter whose report closed (a neutral inbox notice). Closing is
   * a guarded update in one transaction, so two staff acting at once close
   * each report once: the loser gets 409 and nothing is applied or sent.
   */
  async resolve(
    actor: ApiUser,
    reportId: string,
    action: UserReportAction,
    now = new Date(),
  ): Promise<ResolveUserReportResult> {
    const report = await this.prisma.userReport.findUnique({
      where: { id: reportId },
      select: { id: true, status: true, targetId: true, reason: true },
    });
    if (!report)
      throw new NotFoundException({
        code: 'reports.not_found',
        message: 'No such report',
      });
    const { status, resolution } = RESOLUTION[action];

    const closed = await this.prisma.$transaction(async (tx) => {
      if (report.status !== 'OPEN') throw closedError();
      const open = await tx.userReport.findMany({
        where: {
          targetId: report.targetId,
          reason: report.reason,
          status: 'OPEN',
        },
        select: { id: true, reporterId: true },
      });
      if (!open.some((r) => r.id === reportId)) throw closedError();
      const ids = open.map((r) => r.id);
      const res = await tx.userReport.updateMany({
        where: { id: { in: ids }, status: 'OPEN' },
        data: { status, resolution, resolverId: actor.userId, resolvedAt: now },
      });
      // Someone else closed some of these meanwhile: roll back, theirs wins.
      if (res.count !== ids.length) throw closedError();
      return open;
    });

    if (action === 'clear_nickname') {
      const target = await this.prisma.user.findUnique({
        where: { id: report.targetId },
        select: { activePet: { select: { entryKey: true, nickname: true } } },
      });
      if (target?.activePet?.nickname)
        await this.adminPets.clearPetName(
          actor,
          report.targetId,
          target.activePet.entryKey,
        );
    } else if (action === 'reset_display_name') {
      await this.resetDisplayName(actor, report.targetId);
    }

    await this.audit.record(actor, {
      action: REPORT_RESOLVED_AUDIT_ACTION,
      entity: 'UserReport',
      entityId: reportId,
      diff: {
        action,
        targetId: report.targetId,
        reason: report.reason,
        resolved: closed.length,
        reportIds: closed.map((r) => r.id),
      },
    });
    for (const reporterId of new Set(closed.map((r) => r.reporterId)))
      await this.notifications.notify(
        reporterId,
        ({ locale }) => reportClosedCopy(locale),
        { ...INBOX_ONLY, now },
      );
    return { ok: true, resolved: closed.length };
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
      select: { displayName: true },
    });
    if (!user)
      throw new NotFoundException({
        code: 'users.not_found',
        message: 'User not found',
      });
    await this.prisma.user.update({
      where: { id: userId },
      data: { displayName: FALLBACK_DISPLAY_NAME },
    });
    await this.audit.record(actor, {
      action: DISPLAY_NAME_RESET_AUDIT_ACTION,
      entity: 'User',
      entityId: userId,
      before: { displayName: user.displayName },
      after: { displayName: FALLBACK_DISPLAY_NAME },
    });
    await this.notifications.notify(
      userId,
      ({ locale }) => displayNameResetCopy(locale),
      INBOX_ONLY,
    );
    return { ok: true, displayName: FALLBACK_DISPLAY_NAME };
  }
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
