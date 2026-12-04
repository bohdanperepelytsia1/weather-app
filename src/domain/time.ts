/**
 * City-local date and time helpers. See CLAUDE.md, "Час і таймзони".
 *
 * Open-Meteo (timezone=auto) returns city-local calendar dates as "YYYY-MM-DD".
 * Never pass them to `new Date(string)`: a date-only ISO string is parsed as UTC midnight,
 * and local getters (`getDay()`, `getDate()`) then shift it to the previous day in every
 * time zone west of UTC.
 */

/** 0 = Sunday … 6 = Saturday, same as `Date.prototype.getUTCDay`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CalendarDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" into its parts without involving any time zone. Throws on invalid input. */
export function parseIsoDate(value: string): CalendarDate {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) {
    throw new RangeError(`Invalid ISO date: "${value}"`);
  }
  const [, yearText, monthText, dayText] = match;
  const date = { year: Number(yearText), month: Number(monthText), day: Number(dayText) };

  // Round-trip through UTC to reject impossible dates such as 2026-02-30.
  const utc = new Date(toUtcMs(date));
  if (
    utc.getUTCFullYear() !== date.year ||
    utc.getUTCMonth() + 1 !== date.month ||
    utc.getUTCDate() !== date.day
  ) {
    throw new RangeError(`Invalid ISO date: "${value}"`);
  }
  return date;
}

export function isIsoDate(value: string): boolean {
  try {
    parseIsoDate(value);
    return true;
  } catch {
    return false;
  }
}

/** Day of the week of a city-local "YYYY-MM-DD" date, independent of the device time zone. */
export function weekdayOf(value: string): Weekday {
  return new Date(toUtcMs(parseIsoDate(value))).getUTCDay() as Weekday;
}

const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length;

/** Calendar arithmetic on "YYYY-MM-DD": no time zone and no DST can shift the result. */
export function addDays(value: string, days: number): string {
  const { year, month, day } = parseIsoDate(value);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, ISO_DATE_LENGTH);
}

function toUtcMs({ year, month, day }: CalendarDate): number {
  return Date.UTC(year, month - 1, day);
}
