// All shop dates are calendar days in East Africa Time, written as YYYY-MM-DD.
const NAIROBI = "Africa/Nairobi";

const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  timeZone: NAIROBI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const DAY_LABEL = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: NAIROBI,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const toUtc = (day: string) => new Date(`${day}T00:00:00Z`);
const toKey = (date: Date) => date.toISOString().slice(0, 10);

/** Today's date in Nairobi, e.g. "2026-12-03". */
export function nairobiToday(now: Date = new Date()): string {
  return DAY_KEY.format(now);
}

export function addDays(day: string, count: number): string {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toKey(date);
}

/** Every day from `from` to `to`, both included. */
export function listDays(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to && days.length < 800; day = addDays(day, 1)) days.push(day);
  return days;
}

/** The Monday of the week the day falls in. */
export function weekStart(day: string): string {
  const weekday = toUtc(day).getUTCDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

export function monthStart(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value).getTime());
}

/** "Thu, 3 Dec 2026" */
export function formatDay(day: string): string {
  return DAY_LABEL.format(toUtc(day));
}

/** "December 2026" */
export function formatMonth(day: string): string {
  return MONTH_LABEL.format(toUtc(day));
}

/** A moment shown in Nairobi time, e.g. "3 Dec 2026, 9:16 am". */
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}
