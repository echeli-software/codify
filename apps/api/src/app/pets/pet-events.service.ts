import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PET_EVENT_NAMES, petEntry, type PetEventKey } from '@codify/domain';
import type { UnlockedBadge } from '../gamification/badges.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import type { PetEventView } from './pets.dto.js';

type Tx = Prisma.TransactionClient;

/** The `PetEvent` columns the service reads. */
interface PetEventRow {
  key: string;
  entryKeys: string[];
  startsAt: Date;
  endsAt: Date;
  goalLessons: number;
}

/** One yearly occurrence of an event: half-open `[startsAt, endsAt)`. */
export interface EventWindow {
  startsAt: Date;
  endsAt: Date;
  /** `PetEventProgress.year`: the UTC year the occurrence starts in. */
  year: number;
}

/** `GET /pets/events` shows events starting within this many days. */
export const EVENT_HORIZON_DAYS = 30;

function shiftYears(d: Date, years: number): Date {
  const out = new Date(d);
  out.setUTCFullYear(out.getUTCFullYear() + years);
  return out;
}

function occurrence(ev: Pick<PetEventRow, 'startsAt' | 'endsAt'>, k: number) {
  const startsAt = shiftYears(ev.startsAt, k);
  return {
    startsAt,
    endsAt: shiftYears(ev.endsAt, k),
    year: startsAt.getUTCFullYear(),
  };
}

/**
 * Events recur yearly: the stored window is the first occurrence, and
 * occurrence k is that window shifted k whole years (computed, never
 * written back — so an admin edit of the stored window moves every later
 * year with it). Returns the occurrence containing `at`, or null.
 */
export function eventWindowAt(
  ev: Pick<PetEventRow, 'startsAt' | 'endsAt'>,
  at: Date,
): EventWindow | null {
  const k0 = at.getUTCFullYear() - ev.startsAt.getUTCFullYear();
  for (const k of [k0 - 1, k0]) {
    if (k < 0) continue;
    const w = occurrence(ev, k);
    if (w.startsAt <= at && at < w.endsAt) return w;
  }
  return null;
}

/** The current or next occurrence: the first one still open at `now`. */
export function nextEventWindow(
  ev: Pick<PetEventRow, 'startsAt' | 'endsAt'>,
  now: Date,
): EventWindow {
  let k = Math.max(0, now.getUTCFullYear() - ev.endsAt.getUTCFullYear() - 1);
  while (occurrence(ev, k).endsAt <= now) k++;
  return occurrence(ev, k);
}

/**
 * Pets 2.0 events (spec §7.3): global-calendar windows (Halloween, Natal…)
 * in which `goalLessons` completed lessons earn a specific pet —
 * deterministically, no randomness. Each event lists its entries (species
 * entry first, then its monster); a year's goal awards the first one the
 * user does not own yet, so the following year awards the next; with all
 * owned, only progress is kept.
 */
@Injectable()
export class PetEventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: PetWalletService,
    private readonly grants: PetGrantsService,
    private readonly familyBadges: PetFamilyBadgesService,
  ) {}

  /**
   * A lesson's first completion, in its transaction. `completedAt` is when
   * the student completed it — for an offline replay the client time
   * (already clamped by the replay rules), so a lesson done inside a window
   * counts even when it reaches the server after the window closed.
   *
   * Returns the entries awarded and any family badge they completed (for
   * the completion's celebration). The PET_REWARD notice goes out after
   * commit, through `PetGrantsService.flush(tx)`.
   */
  async onLessonComplete(
    tx: Tx,
    userId: string,
    completedAt: Date,
  ): Promise<{ awarded: string[]; badgesUnlocked: UnlockedBadge[] }> {
    const out = {
      awarded: [] as string[],
      badgesUnlocked: [] as UnlockedBadge[],
    };
    const events = await tx.petEvent.findMany({ where: { isActive: true } });
    const open = events.flatMap((ev) => {
      const w = eventWindowAt(ev, completedAt);
      return w ? [{ ev, w }] : [];
    });
    if (open.length === 0) return out;

    // One user's event progress and awards (and nests) run one at a time.
    await this.wallets.lock(tx, userId);
    for (const { ev, w } of open) {
      const id = {
        userId_eventKey_year: { userId, eventKey: ev.key, year: w.year },
      };
      const progress = await tx.petEventProgress.upsert({
        where: id,
        create: { userId, eventKey: ev.key, year: w.year, lessons: 1 },
        update: { lessons: { increment: 1 } },
      });
      if (progress.lessons < ev.goalLessons || progress.awardedAt) continue;

      const owned = await tx.petInstance.findMany({
        where: { userId, entryKey: { in: ev.entryKeys } },
        select: { entryKey: true },
      });
      const have = new Set(owned.map((o) => o.entryKey));
      const key = ev.entryKeys.find((k) => !have.has(k) && petEntry(k));
      if (!key) continue; // all owned: progress only

      const instance = await tx.petInstance.create({
        data: { userId, entryKey: key, source: 'EVENT' },
      });
      await tx.user.updateMany({
        where: { id: userId, activePetId: null },
        data: { activePetId: instance.id },
      });
      await tx.petEventProgress.update({
        where: id,
        data: { awardedAt: new Date() },
      });
      this.grants.recordEventPet(tx, userId, {
        entryKey: key,
        eventKey: ev.key as PetEventKey,
      });
      out.awarded.push(key);
      out.badgesUnlocked.push(
        ...(await this.familyBadges.afterAdopt(tx, userId, key)),
      );
    }
    return out;
  }

  /**
   * GET /pets/events: active events whose current or next occurrence has
   * started or starts within {@link EVENT_HORIZON_DAYS}, soonest first, with
   * this occurrence's progress. `entry` is the pet earned this occurrence
   * when awarded, else the one the goal would award (the last entry when
   * all are owned).
   */
  async list(userId: string, now = new Date()): Promise<PetEventView[]> {
    const horizon = new Date(now.getTime() + EVENT_HORIZON_DAYS * 86_400_000);
    const events = (
      await this.prisma.petEvent.findMany({ where: { isActive: true } })
    )
      .map((ev) => ({ ev, w: nextEventWindow(ev, now) }))
      .filter(({ w }) => w.startsAt <= horizon)
      .sort((a, b) => a.w.startsAt.getTime() - b.w.startsAt.getTime());
    if (events.length === 0) return [];

    const [progress, owned] = await Promise.all([
      this.prisma.petEventProgress.findMany({
        where: { userId, eventKey: { in: events.map((e) => e.ev.key) } },
      }),
      this.prisma.petInstance.findMany({
        where: {
          userId,
          entryKey: { in: events.flatMap((e) => e.ev.entryKeys) },
        },
        select: { entryKey: true, source: true, adoptedAt: true },
      }),
    ]);
    const ownedByKey = new Map(owned.map((o) => [o.entryKey, o]));

    return events.flatMap(({ ev, w }) => {
      const p = progress.find(
        (r) => r.eventKey === ev.key && r.year === w.year,
      );
      const awarded = !!p?.awardedAt;
      const keys = ev.entryKeys.filter((k) => petEntry(k));
      // The pet earned this occurrence: the event entry adopted last from
      // an EVENT award (no column records which one; awards go in order).
      const earnedNow = awarded
        ? keys
            .flatMap((k) => {
              const o = ownedByKey.get(k);
              return o?.source === 'EVENT' ? [o] : [];
            })
            .sort((a, b) => b.adoptedAt.getTime() - a.adoptedAt.getTime())[0]
            ?.entryKey
        : undefined;
      const key =
        earnedNow ?? keys.find((k) => !ownedByKey.has(k)) ?? keys.at(-1);
      const entry = key ? petEntry(key) : undefined;
      if (!entry) return [];
      const eventKey = ev.key as PetEventKey;
      return [
        {
          key: eventKey,
          names: {
            'en-US': PET_EVENT_NAMES['en-US'][eventKey] ?? ev.key,
            'pt-BR': PET_EVENT_NAMES['pt-BR'][eventKey] ?? ev.key,
          },
          entry: { key: entry.key, art: entry.art, names: entry.names },
          startsAt: w.startsAt.toISOString(),
          endsAt: w.endsAt.toISOString(),
          goalLessons: ev.goalLessons,
          progress: p?.lessons ?? 0,
          awarded,
        },
      ];
    });
  }
}
