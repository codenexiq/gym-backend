/*
 * Calendar-day helpers. Days are plain "YYYY-MM-DD" strings in the member's own timezone
 * (the app sends its local date), and all math is done in UTC so it never shifts by a day.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  return formatDay(new Date(parseDay(day).getTime() + days * DAY_MS));
}

/** Days between two day strings (end - start). */
export function diffDays(start: string, end: string): number {
  return Math.round((parseDay(end).getTime() - parseDay(start).getTime()) / DAY_MS);
}

/** Monday of the week containing `day`. */
export function startOfWeek(day: string): string {
  const weekday = parseDay(day).getUTCDay(); // 0 = Sunday
  const sinceMonday = (weekday + 6) % 7;
  return addDays(day, -sinceMonday);
}

export function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function endOfMonth(day: string): string {
  const d = parseDay(startOfMonth(day));
  return formatDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}

/**
 * Converts a stored UTC moment to the member's local day.
 * `tzOffsetMinutes` follows JavaScript's Date#getTimezoneOffset (UTC minus local, e.g. -300 for UTC+5).
 */
export function toLocalDay(utc: Date, tzOffsetMinutes: number): string {
  return formatDay(new Date(utc.getTime() - tzOffsetMinutes * 60 * 1000));
}

/** The UTC moment at which a local day starts. */
export function localDayStartUtc(day: string, tzOffsetMinutes: number): Date {
  return new Date(parseDay(day).getTime() + tzOffsetMinutes * 60 * 1000);
}
