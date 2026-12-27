import { mondayOf } from '@codify/domain';

/**
 * The Monday card for last week's recap (docs/10 §1): shown until opened or
 * closed, remembered per user on this device by its Monday.
 */
const KEY = 'codify.recapSeen.';

export function recapSeen(userId: string | undefined): string | null {
  try {
    return userId ? localStorage.getItem(KEY + userId) : null;
  } catch {
    return null;
  }
}

export function saveRecapSeen(
  userId: string | undefined,
  monday: string,
): void {
  try {
    if (userId) localStorage.setItem(KEY + userId, monday);
  } catch {
    /* storage unavailable: the card may come back after a reload */
  }
}

/** `today`: the learner's day (YYYY-MM-DD) in a summary from today. */
export function showRecapCard(
  today: string | undefined,
  studiedLastWeek: boolean,
  seen: string | null,
): boolean {
  return (
    !!today && studiedLastWeek && today === mondayOf(today) && seen !== today
  );
}
