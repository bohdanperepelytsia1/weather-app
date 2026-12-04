/**
 * City-local date and time helpers. See CLAUDE.md, "Час і таймзони".
 *
 * Open-Meteo (timezone=auto) returns city-local values without an offset:
 * dates as "YYYY-MM-DD", times as "YYYY-MM-DDTHH:mm". They are read as text and never
 * passed to `new Date(string)`: a date-only string is parsed as UTC midnight, a date-time
 * string as DEVICE-local time, and both are then shifted by the device's time zone.
 *
 * "Now" in a city is the only thing that needs a real instant: it is computed with
 * Intl.DateTimeFormat and the city's IANA time zone.
 *
 * The module is pure: no UI texts, and the display locale is a parameter (callers pass t.locale).
 * Words such as "Сьогодні" are picked by the UI from relativeDay().
 */

// ---------------------------------------------------------------------------------------------
// Calendar dates: "YYYY-MM-DD"
// ---------------------------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------------------------
// City-local wall-clock times: "YYYY-MM-DDTHH:mm"
// ---------------------------------------------------------------------------------------------

const LOCAL_DATE_TIME_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;
const MAX_HOUR = 23;
const MAX_MINUTE = 59;

export interface LocalDateTime {
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm", 24-hour */
  time: string;
}

/** Splits an Open-Meteo local time into date and "HH:mm" as text. Throws on invalid input. */
export function parseLocalDateTime(value: string): LocalDateTime {
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);
  const [, date = '', hour = '', minute = ''] = match ?? [];
  if (!match || !isIsoDate(date) || Number(hour) > MAX_HOUR || Number(minute) > MAX_MINUTE) {
    throw new RangeError(`Invalid local date-time: "${value}"`);
  }
  return { date, time: `${hour}:${minute}` };
}

export function isLocalDateTime(value: string): boolean {
  try {
    parseLocalDateTime(value);
    return true;
  } catch {
    return false;
  }
}

const HOUR_DIGITS = 2;

/** The start of the city's current hour as Open-Meteo writes it: at 21:18 that is "…T21:00". */
export function currentHourStart(cityNow: LocalDateTime): string {
  return `${cityNow.date}T${cityNow.time.slice(0, HOUR_DIGITS)}:00`;
}

/**
 * The next `count` hours from the city's current hour. Compared as strings, both in city
 * time: never as Date, which would read them in the device's zone.
 */
export function upcomingHours<T extends { time: string }>(
  hours: readonly T[],
  cityNow: LocalDateTime,
  count: number,
): T[] {
  const currentHour = currentHourStart(cityNow);
  return hours.filter((hour) => hour.time >= currentHour).slice(0, count);
}

/**
 * The hours of one city day ("YYYY-MM-DD"), by the date written in each time string. Not via
 * Date: "2026-12-04T23:00" read in the device's zone can land on another day.
 */
export function hoursOfDay<T extends { time: string }>(hours: readonly T[], date: string): T[] {
  const prefix = `${date}T`;
  return hours.filter((hour) => hour.time.startsWith(prefix));
}

/** "2026-12-04T07:40" → "07:40". The wall clock of the city, whatever the device's zone. */
export function formatLocalTime(value: string): string {
  return parseLocalDateTime(value).time;
}

// ---------------------------------------------------------------------------------------------
// "Now" in a city
// ---------------------------------------------------------------------------------------------

/**
 * Zones renamed in tzdata. Open-Meteo returns the new names, while browsers with older
 * time zone data only know the old ones (Europe/Kyiv exists since tzdata 2022b).
 */
const LEGACY_TIME_ZONE_NAMES: Readonly<Record<string, string>> = {
  'Europe/Kyiv': 'Europe/Kiev',
  'America/Nuuk': 'America/Godthab',
  'Pacific/Kanton': 'Pacific/Enderbury',
};

const FALLBACK_TIME_ZONE = 'UTC';

export function isSupportedTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Picks a zone name the browser accepts: the given one, else its pre-rename alias, else UTC.
 * Intl throws RangeError on an unknown zone, which would break the whole screen.
 * `isSupported` is a parameter so tests can simulate an older browser.
 */
export function pickTimeZone(timeZone: string, isSupported: (timeZone: string) => boolean): string {
  if (isSupported(timeZone)) return timeZone;
  const legacy = LEGACY_TIME_ZONE_NAMES[timeZone];
  if (legacy !== undefined && isSupported(legacy)) return legacy;
  console.warn(`Unsupported time zone "${timeZone}", falling back to ${FALLBACK_TIME_ZONE}`);
  return FALLBACK_TIME_ZONE;
}

const resolvedTimeZones = new Map<string, string>();

/** pickTimeZone for this browser, memoized. */
export function resolveTimeZone(timeZone: string): string {
  let resolved = resolvedTimeZones.get(timeZone);
  if (resolved === undefined) {
    resolved = pickTimeZone(timeZone, isSupportedTimeZone);
    resolvedTimeZones.set(timeZone, resolved);
  }
  return resolved;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Intl formatters are expensive to create: one per (purpose, zone, locale). */
function formatter(
  key: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormat {
  const zone = resolveTimeZone(timeZone);
  const cacheKey = `${key}|${zone}|${locale}`;
  let instance = formatters.get(cacheKey);
  if (!instance) {
    // hourCycle h23, not hour12: false: some engines render midnight as "24:05" with the latter.
    instance = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone, hourCycle: 'h23' });
    formatters.set(cacheKey, instance);
  }
  return instance;
}

/** Current date and time in the city's time zone. */
export function nowInTimeZone(timeZone: string, nowMs: number = Date.now()): LocalDateTime {
  // en-US with numeric parts gives stable digits regardless of the UI locale.
  const parts = formatter(
    'parts',
    timeZone,
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    },
    'en-US',
  ).formatToParts(nowMs);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  };
}

/** A real instant (e.g. when data was saved) shown in the city's time: "4 грудня о 17:45". */
export function formatMoment(epochMs: number, timeZone: string, locale: string): string {
  return formatter(
    'moment',
    timeZone,
    { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' },
    locale,
  ).format(epochMs);
}

// ---------------------------------------------------------------------------------------------
// Labels for forecast days
// ---------------------------------------------------------------------------------------------

/**
 * Formats a calendar date with Intl. The date is placed at UTC midnight and formatted
 * in UTC, so the device's zone cannot move it to another day.
 */
function formatCalendarDate(
  value: string,
  key: string,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): string {
  return formatter(key, 'UTC', options, locale).format(toUtcMs(parseIsoDate(value)));
}

/** "пʼятниця" (long) or "пт" (short) for uk-UA. */
export function formatWeekday(
  value: string,
  locale: string,
  style: 'long' | 'short' = 'long',
): string {
  return formatCalendarDate(value, `weekday-${style}`, { weekday: style }, locale);
}

/** "4 грудня" for uk-UA. */
export function formatDayMonth(value: string, locale: string): string {
  return formatCalendarDate(value, 'day-month', { day: 'numeric', month: 'long' }, locale);
}

export type RelativeDay = 'today' | 'tomorrow' | undefined;

/**
 * Relation of a forecast date to the city's own "today" (not the device's).
 * Past dates (possible in data saved earlier) are also undefined: filter them before labelling.
 */
export function relativeDay(value: string, cityToday: string): RelativeDay {
  if (value === cityToday) return 'today';
  if (value === addDays(cityToday, 1)) return 'tomorrow';
  return undefined;
}
