/**
 * Plain weekday name (locale-aware) of a league reset instant, e.g. "Monday".
 * The reset is an absolute instant, so by default this is the viewer's local
 * weekday; `timeZone` pins it (tests). Never ticks: no live time in the app.
 */
export function resetWeekday(
  resetAt: string,
  locale: string,
  timeZone?: string,
): string {
  const d = new Date(resetAt);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone }).format(
    d,
  );
}
