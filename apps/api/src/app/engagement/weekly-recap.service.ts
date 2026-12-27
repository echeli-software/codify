import { Injectable, Logger } from '@nestjs/common';
import { addDays, effectiveStreak, localDateKey } from '@codify/domain';
import { toStreakState } from '../gamification/gamification.service.js';
import { weeklyRecapCopy, weeklyRecapLines } from '../email/copy.js';
import { NotificationService } from '../notifications/notification.service.js';
import { localClock } from '../notifications/quiet-hours.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { claimOnce } from './claims.js';
import {
  lastRecapWeek,
  weeklyRecapStats,
  type PetGrowthConfig,
  type WeeklyRecapStats,
} from './weekly-recap.stats.js';

const SCOPE = 'weekly_recap';
const BATCH = 500;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Monday morning, user-local: [09:00, 12:00) so a missed hourly run catches up. */
const SEND_FROM_MIN = 9 * 60;
const SEND_UNTIL_MIN = 12 * 60;
/** Only people active recently get a recap (lapsed users: §13). */
const ACTIVE_DAYS = 14;

/** GET /me/weekly-recap: the last full week in the learner's time zone. */
export interface WeeklyRecapView extends WeeklyRecapStats {
  /** Monday and Sunday, YYYY-MM-DD. */
  start: string;
  end: string;
}

export interface WeeklyRecapResult {
  zones: number;
  candidates: number;
  sent: number;
  emailed: number;
  noActivity: number;
  alreadySent: number;
}

export interface WeeklyRecapOptions {
  /** `manual` ignores the Monday-morning window (verification aid). */
  mode?: 'scheduled' | 'manual';
  now?: Date;
  /** Manual runs only: limit to one user. */
  userId?: string;
}

/**
 * Weekly recap (docs/10 §3 "weekly recap (opt-in default)"): Monday
 * 09:00–12:00 user-local, an inbox entry + email summarising last week's
 * XP, lessons and streak. On by default; respects the kind's emailEnabled
 * (unsubscribe link). Skipped when the user did nothing last week (no
 * "we miss you" without content). Idempotent per user per ISO week.
 */
@Injectable()
export class WeeklyRecapService {
  private readonly logger = new Logger(WeeklyRecapService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly config: GamificationConfigService,
  ) {}

  /** The page's copy of the recap; null when nothing was studied. */
  async forUser(
    userId: string,
    now = new Date(),
  ): Promise<WeeklyRecapView | null> {
    const { timezone } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true },
    });
    const week = lastRecapWeek(now, timezone);
    const recaps = await weeklyRecapStats(
      this.prisma,
      [userId],
      timezone,
      week,
      await this.petGrowth(),
    );
    const recap = recaps.get(userId);
    return recap ? { start: week.start, end: week.end, ...recap } : null;
  }

  private async petGrowth(): Promise<PetGrowthConfig> {
    const c = await this.config.getMany(['pets.xpShare', 'pets.stageXp']);
    return { xpShare: c['pets.xpShare'], adultXp: c['pets.stageXp'].adult };
  }

  async run(opts: WeeklyRecapOptions = {}): Promise<WeeklyRecapResult> {
    const now = opts.now ?? new Date();
    const manual = opts.mode === 'manual';
    const out: WeeklyRecapResult = {
      zones: 0,
      candidates: 0,
      sent: 0,
      emailed: 0,
      noActivity: 0,
      alreadySent: 0,
    };

    const zones = await this.prisma.user.findMany({
      where: { deletedAt: null },
      distinct: ['timezone'],
      select: { timezone: true },
    });
    const due = zones
      .map((z) => z.timezone)
      .filter((tz) => manual || isRecapTime(now, tz));
    out.zones = due.length;
    if (due.length === 0) return out;
    const pets = await this.petGrowth();

    for (const tz of due) {
      const week = lastRecapWeek(now, tz);
      const weekKey = addDays(week.end, 1);
      let cursor: string | undefined;
      for (;;) {
        const users = await this.prisma.user.findMany({
          where: {
            timezone: tz,
            role: 'STUDENT',
            deletedAt: null,
            dormantAt: null,
            suspendedAt: null,
            ...(manual && opts.userId ? { id: opts.userId } : {}),
            lastSeenAt: {
              gte: new Date(now.getTime() - ACTIVE_DAYS * DAY_MS),
            },
            notificationPrefs: {
              none: { kind: 'WEEKLY_RECAP', emailEnabled: false },
            },
          },
          select: {
            id: true,
            timezone: true,
            streak: {
              select: {
                currentDays: true,
                longestDays: true,
                freezesAvailable: true,
                lastActivityDate: true,
              },
            },
          },
          orderBy: { id: 'asc' },
          take: BATCH,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        if (users.length === 0) break;
        const recaps = await weeklyRecapStats(
          this.prisma,
          users.map((u) => u.id),
          tz,
          week,
          pets,
        );

        for (const u of users) {
          out.candidates += 1;
          const recap = recaps.get(u.id);
          if (!recap) {
            out.noActivity += 1;
            continue;
          }
          const stats = {
            ...recap,
            // Settled for today (a lapsed streak reads 0, not the stale row).
            streakDays: effectiveStreak(
              u.streak ? toStreakState(u.streak) : null,
              localDateKey(now, u.timezone),
            ).currentDays,
          };
          if (
            !(await claimOnce(this.prisma, SCOPE, `${u.id}:${weekKey}`, u.id))
          ) {
            out.alreadySent += 1;
            continue;
          }
          const res = await this.notifications.notify(
            u.id,
            ({ locale }) => ({
              kind: 'WEEKLY_RECAP',
              ...weeklyRecapCopy(locale, stats),
              deepLink: '/recap',
              emailLines: weeklyRecapLines(locale, stats),
              data: { type: 'weekly_recap', week: weekKey },
            }),
            { now },
          );
          out.sent += 1;
          if (res.email.status === 'sent') out.emailed += 1;
        }
        cursor = users[users.length - 1].id;
        if (users.length < BATCH) break;
      }
    }
    if (out.sent > 0 || manual) {
      this.logger.log(
        `weekly recap: ${out.sent} sent (${out.emailed} emailed) in ${out.zones} zones`,
      );
    }
    return out;
  }
}

/** Monday 09:00–12:00 in `tz`? */
export function isRecapTime(now: Date, tz: string): boolean {
  const c = localClock(now, tz);
  const weekday = new Date(`${c.date}T00:00:00Z`).getUTCDay();
  return (
    weekday === 1 && c.minutes >= SEND_FROM_MIN && c.minutes < SEND_UNTIL_MIN
  );
}
