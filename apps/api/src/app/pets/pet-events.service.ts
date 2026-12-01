import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PET_EVENT_NAMES, petEntry, type PetEventKey } from '@codify/domain';
import type { UnlockedBadge } from '../gamification/badges.service.js';
import { lockUserRow } from '../gamification/user-lock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { effectiveAvailability } from './pet-views.js';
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

    // One user's event progress and awards (and nests) run one at a time;
    // User → wallet, the app-wide lock order (re-entrant within the tx).
    await lockUserRow(tx, userId);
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

      const [owned, awardable] = await Promise.all([
        tx.petInstance.findMany({
          where: { userId, entryKey: { in: ev.entryKeys } },
          select: { entryKey: true },
        }),
        this.awardableKeys(tx, ev.entryKeys),
      ]);
      const have = new Set(owned.map((o) => o.entryKey));
      const key = awardable.find((k) => !have.has(k));
      if (!key) continue; // all owned (or retired): progress only

      const instance = await tx.petInstance.create({
        data: { userId, entryKey: key, source: 'EVENT' },
      });
      await tx.user.updateMany({
        where: { id: userId, activePetId: null },
        data: { activePetId: instance.id },
      });
      await tx.petEventProgress.update({
        where: id,
        data: { awardedAt: new Date(), awardedEntryKey: key },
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
   * this occurrence's progress.
   *
   * `allOwned`: no awardable entry is left (every non-RETIRED entry is
   * owned), so the goal awards nothing and the client must not promise a
   * pet. `entry`: the pet awarded this occurrence when `awarded`; else,
   * when `allOwned`, the event's last-awarded entry (any year), falling back
   * to its last entry; else the entry the goal would award.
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

    const allKeys = events.flatMap((e) => e.ev.entryKeys);
    const [progress, owned, awardable] = await Promise.all([
      this.prisma.petEventProgress.findMany({
        where: { userId, eventKey: { in: events.map((e) => e.ev.key) } },
      }),
      this.prisma.petInstance.findMany({
        where: { userId, entryKey: { in: allKeys } },
        select: { entryKey: true },
      }),
      this.awardableKeys(this.prisma, allKeys),
    ]);
    const have = new Set(owned.map((o) => o.entryKey));
    const canAward = new Set(awardable);

    return events.flatMap(({ ev, w }) => {
      const mine = progress.filter((r) => r.eventKey === ev.key);
      const p = mine.find((r) => r.year === w.year);
      const awarded = !!p?.awardedAt;
      const next = ev.entryKeys.find((k) => canAward.has(k) && !have.has(k));
      const allOwned = !next;
      const lastAwarded = mine
        .filter((r) => r.awardedEntryKey)
        .sort((a, b) => b.year - a.year)[0]?.awardedEntryKey;
      const renderable = ev.entryKeys.filter((k) => petEntry(k));
      const fallback = allOwned ? (lastAwarded ?? renderable.at(-1)) : next;
      // An award row from before awardedEntryKey existed falls back too.
      const key =
        (awarded ? (p?.awardedEntryKey ?? lastAwarded) : undefined) ?? fallback;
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
          allOwned,
        },
      ];
    });
  }

  /**
   * The keys an event may award, in `keys` order: in the code catalog and
   * not RETIRED by effective availability (as for family completion).
   */
  private async awardableKeys(
    db: Tx | PrismaService,
    keys: string[],
  ): Promise<string[]> {
    const rows = await db.petCatalogEntry.findMany({
      where: { key: { in: keys } },
      select: { key: true, availability: true, availabilityOverride: true },
    });
    const ok = new Set(
      rows
        .filter((r) => effectiveAvailability(r) !== 'RETIRED')
        .map((r) => r.key),
    );
    return keys.filter((k) => ok.has(k) && petEntry(k));
  }
}
