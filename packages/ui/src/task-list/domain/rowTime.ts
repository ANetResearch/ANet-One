/**
 * The time of a task row (2.3.2): the last activity, relative under one hour ("2m"), the clock
 * time today, the weekday within the last six days, the date otherwise (with the year when it is
 * not the current one). Pure: the caller passes the current time and the locale.
 */
export function formatRowTime(atMs: number, nowMs: number, locale: string): string {
  const at = new Date(atMs);
  const now = new Date(nowMs);
  const minutes = Math.floor((nowMs - atMs) / 60_000);
  if (minutes < 60) {
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "minute",
      unitDisplay: "narrow",
    }).format(Math.max(1, minutes));
  }
  if (sameDay(at, now)) {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(at);
  }
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (atMs >= startOfToday - 6 * 24 * 60 * 60 * 1000) {
    return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(at);
  }
  return new Intl.DateTimeFormat(
    locale,
    at.getFullYear() === now.getFullYear()
      ? { month: "short", day: "numeric" }
      : { year: "numeric", month: "short", day: "numeric" },
  ).format(at);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
