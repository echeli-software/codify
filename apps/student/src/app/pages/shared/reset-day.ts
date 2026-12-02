/**
 * Plain weekday name (locale-aware) of a league reset instant, e.g. "Monday".
 * No live time anywhere in the student app, so this never ticks.
 */
export function resetWeekday(resetAt: string, locale: string): string {
  const d = new Date(resetAt);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d);
}
