/**
 * "Every daily quest done" plays once: the assignments it played for are
 * remembered per user on this device, so a tab hop, a reload or signing in
 * again does not repeat it. Keyed by the assignments, not the date: the
 * server's day follows the profile's time zone, not this device's.
 */
const KEY = 'codify.questSweep.';

/** One set of assignments. They get new ids every day. */
export function sweepId(quests: readonly { id: string }[]): string {
  return quests
    .map((q) => q.id)
    .sort()
    .join(',');
}

export function lastSweep(userId: string | undefined): string | null {
  try {
    return userId ? localStorage.getItem(KEY + userId) : null;
  } catch {
    return null;
  }
}

export function saveSweep(userId: string | undefined, id: string): void {
  try {
    if (userId) localStorage.setItem(KEY + userId, id);
  } catch {
    /* storage unavailable: it may play again after a reload */
  }
}
