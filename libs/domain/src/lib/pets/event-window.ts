/** One yearly occurrence of an event: half-open `[startsAt, endsAt)`. */
export interface EventWindow {
  startsAt: Date;
  endsAt: Date;
  /** `PetEventProgress.year`: the UTC year the occurrence starts in. */
  year: number;
}

function shiftYears(d: Date, years: number): Date {
  const out = new Date(d);
  out.setUTCFullYear(out.getUTCFullYear() + years);
  return out;
}

function occurrence(ev: { startsAt: Date; endsAt: Date }, k: number) {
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
  ev: { startsAt: Date; endsAt: Date },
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
  ev: { startsAt: Date; endsAt: Date },
  now: Date,
): EventWindow {
  let k = Math.max(0, now.getUTCFullYear() - ev.endsAt.getUTCFullYear() - 1);
  while (occurrence(ev, k).endsAt <= now) k++;
  return occurrence(ev, k);
}
