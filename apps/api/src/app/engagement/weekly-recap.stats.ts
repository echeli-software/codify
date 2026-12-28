import type { PrismaClient } from '@prisma/client';
import { addDays, localDateKey, localMidnight, mondayOf } from '@codify/domain';
import {
  PET_EXCLUDED_XP_SOURCES,
  STUDY_XP_SOURCES,
} from '../gamification/gamification.service.js';

/** A full local week, Monday to Sunday. */
export interface RecapWeek {
  /** Monday and Sunday, YYYY-MM-DD. */
  start: string;
  end: string;
  from: Date;
  /** The next Monday 00:00, not included. */
  until: Date;
}

export interface WeeklyRecapStats {
  /** All XP of the week, whatever paid it. */
  xp: number;
  lessons: number;
  /** Local days with a study action (the streak week's rule). */
  daysStudied: number;
  /** The studied day with the most XP, staff grants aside. */
  bestDay: { date: string; xp: number } | null;
  /** XP the learner's pets grew by. */
  petXp: number;
}

type RecapDb = Pick<PrismaClient, 'xpEvent' | 'progress' | 'petInstance'>;

export interface PetGrowthConfig {
  xpShare: number;
  adultXp: number;
}

/** The last full week in `tz`, right also when the clocks changed in it. */
export function lastRecapWeek(now: Date, tz: string): RecapWeek {
  const monday = mondayOf(localDateKey(now, tz));
  const start = addDays(monday, -7);
  return {
    start,
    end: addDays(monday, -1),
    from: localMidnight(start, tz),
    until: localMidnight(monday, tz),
  };
}

/**
 * What a week added up to, for the email and the page alike. Learners with
 * nothing studied are left out: a gift or a league prize alone is no recap.
 */
export async function weeklyRecapStats(
  db: RecapDb,
  userIds: string[],
  tz: string,
  week: RecapWeek,
  pets: PetGrowthConfig,
): Promise<Map<string, WeeklyRecapStats>> {
  const range = { gte: week.from, lt: week.until };
  const [events, lessons, owned] = await Promise.all([
    db.xpEvent.findMany({
      where: { userId: { in: userIds }, createdAt: range },
      select: { userId: true, source: true, amount: true, createdAt: true },
    }),
    db.progress.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds }, completedAt: range },
      _count: { _all: true },
    }),
    db.petInstance.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, adoptedAt: true, xp: true },
    }),
  ]);

  const lessonsBy = new Map(lessons.map((l) => [l.userId, l._count._all]));
  const eventsBy = groupBy(events);
  const petsBy = groupBy(owned);
  const study = new Set<string>(STUDY_XP_SOURCES);

  const out = new Map<string, WeeklyRecapStats>();
  for (const id of userIds) {
    const mine = eventsBy.get(id) ?? [];
    const studied = new Set<string>();
    const xpByDay = new Map<string, number>();
    let petXp = 0;
    // XP goes nowhere while every pet is an adult, and there is no history of
    // when one grew up: count from the first pet still growing, so the number
    // may be low but never too high.
    const growing = (petsBy.get(id) ?? [])
      .filter((p) => p.xp < pets.adultXp)
      .map((p) => p.adoptedAt.getTime());
    const firstPet = Math.min(...growing);
    for (const e of mine) {
      const day = localDateKey(e.createdAt, tz);
      if (study.has(e.source)) studied.add(day);
      if (PET_EXCLUDED_XP_SOURCES.has(e.source)) continue;
      xpByDay.set(day, (xpByDay.get(day) ?? 0) + e.amount);
      if (e.createdAt.getTime() >= firstPet)
        petXp += Math.floor(e.amount * pets.xpShare);
    }
    const done = lessonsBy.get(id) ?? 0;
    if (studied.size === 0 && done === 0) continue;
    const best = [...studied]
      .map((date) => ({ date, xp: xpByDay.get(date) ?? 0 }))
      .sort((a, b) => b.xp - a.xp || a.date.localeCompare(b.date))[0];
    out.set(id, {
      xp: mine.reduce((sum, e) => sum + e.amount, 0),
      lessons: done,
      daysStudied: studied.size,
      bestDay: best && best.xp > 0 ? best : null,
      petXp,
    });
  }
  return out;
}

function groupBy<T extends { userId: string }>(rows: T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) {
    const list = out.get(r.userId);
    if (list) list.push(r);
    else out.set(r.userId, [r]);
  }
  return out;
}
