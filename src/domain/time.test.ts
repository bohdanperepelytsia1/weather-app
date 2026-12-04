import { describe, expect, it, vi } from 'vitest';
import {
  addDays,
  formatDayMonth,
  formatLocalTime,
  formatMoment,
  formatWeekday,
  isSupportedTimeZone,
  nowInTimeZone,
  parseIsoDate,
  pickTimeZone,
  relativeDay,
  upcomingHours,
  currentHourStart,
  hoursOfDay,
  weekdayOf,
} from './time';

/** Expected strings below are Ukrainian; the app passes t.locale, which is this value. */
const LOCALE = 'uk-UA';

// Expected weekdays were cross-checked independently with Intl.DateTimeFormat in UTC.
const SUNDAY = 0;
const TUESDAY = 2;
const FRIDAY = 5;

const WEEKDAY_CASES = [
  { date: '2026-12-04', expected: FRIDAY, note: 'ordinary day' },
  { date: '2027-01-01', expected: FRIDAY, note: 'year boundary' },
  { date: '2027-03-28', expected: SUNDAY, note: 'Kyiv switches to summer time' },
  { date: '2027-10-31', expected: SUNDAY, note: 'Kyiv switches back to winter time' },
  { date: '2028-02-29', expected: TUESDAY, note: 'leap day' },
] as const;

/** The bug this module exists to prevent. Kept here only to prove the tests can see it. */
function naiveWeekday(value: string): number {
  return new Date(value).getDay();
}

describe('weekdayOf', () => {
  it.each(WEEKDAY_CASES)('$date ($note) is weekday $expected', ({ date, expected }) => {
    expect(weekdayOf(date)).toBe(expected);
  });

  // In zones west of UTC, "YYYY-MM-DD" parsed as UTC midnight is still the previous local day.
  // Vitest runs this suite in Pacific/Pago_Pago (UTC−11) exactly to expose that.
  const isWestOfUtc = new Date(Date.UTC(2026, 11, 4)).getTimezoneOffset() > 0;

  it.runIf(isWestOfUtc)(
    'the naive new Date(string).getDay() is wrong in this time zone, so the cases above are meaningful',
    () => {
      for (const { date, expected } of WEEKDAY_CASES) {
        expect(naiveWeekday(date)).not.toBe(expected);
      }
    },
  );
});

describe('parseIsoDate', () => {
  it('splits a date into parts without time zone conversion', () => {
    expect(parseIsoDate('2026-12-04')).toEqual({ year: 2026, month: 12, day: 4 });
  });

  it.each(['2026-02-30', '2026-13-01', '2026-12-4', '04.12.2026', '2026-12-04T00:00', ''])(
    'rejects "%s"',
    (value) => {
      expect(() => parseIsoDate(value)).toThrow(RangeError);
    },
  );
});

describe('addDays', () => {
  it.each([
    ['2026-12-04', 1, '2026-12-05'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
    ['2027-03-27', 1, '2027-03-28'], // night before Kyiv switches to summer time
    ['2027-03-28', 1, '2027-03-29'], // 23-hour day in Kyiv
    ['2027-10-31', 1, '2027-11-01'], // 25-hour day in Kyiv
    ['2027-01-01', -1, '2026-12-31'],
  ])('%s plus %i day(s) is %s', (date, days, expected) => {
    expect(addDays(date, days)).toBe(expected);
  });
});

// ---------------------------------------------------------------------------------------------
// Wall-clock strings and "now" in a city.
// Expected values are derived by hand from the zones' UTC offsets, not computed with Intl:
//   Kyiv +2 (winter) / +3 (summer; switches 2027-03-28 and 2027-10-31 at 01:00 UTC),
//   Kathmandu +5:45, Auckland +13 (NZ summer time in December), Pago Pago −11.
// ---------------------------------------------------------------------------------------------

describe('formatLocalTime', () => {
  it.each([
    ['2026-12-04T07:40', '07:40'],
    ['2026-12-04T00:00', '00:00'],
    ['2026-12-04T23:59', '23:59'],
  ])('%s shows the city wall clock %s, whatever the device zone', (value, expected) => {
    expect(formatLocalTime(value)).toBe(expected);
  });

  it.each([
    '2026-12-04T24:00',
    '2026-12-04T07:60',
    '2026-12-04 07:40',
    '2026-12-04T7:40',
    '2026-02-30T10:00',
    '',
  ])('rejects "%s"', (value) => {
    expect(() => formatLocalTime(value)).toThrow(RangeError);
  });
});

describe('formatLocalTime on a device with DST', () => {
  // A Kyiv user looks at Kathmandu: 03:30 on 2027-03-28 exists there, but not on a Kyiv device
  // (clocks jump 03:00 → 04:00). Parsing the string as a device-local Date would show 04:30.
  // Only the Europe/Kyiv test project can expose this: the other zones have no DST.
  it('shows a city time that does not exist in the device time zone', () => {
    expect(formatLocalTime('2027-03-28T03:30')).toBe('03:30');
  });
});

describe('nowInTimeZone', () => {
  const NOON_UTC = Date.UTC(2026, 11, 4, 12, 0);

  it.each([
    ['Europe/Kyiv', NOON_UTC, '2026-12-04', '14:00'],
    ['Asia/Kathmandu', NOON_UTC, '2026-12-04', '17:45'],
    ['Pacific/Auckland', NOON_UTC, '2026-12-05', '01:00'], // already tomorrow
    ['Pacific/Pago_Pago', NOON_UTC, '2026-12-04', '01:00'],
    ['Europe/Kyiv', Date.UTC(2026, 11, 3, 22, 5), '2026-12-04', '00:05'], // midnight is 00, not 24
  ])('%s at %i is %s %s', (timeZone, nowMs, date, time) => {
    expect(nowInTimeZone(timeZone, nowMs)).toEqual({ date, time });
  });

  it.each([
    ['last minute before spring forward', Date.UTC(2027, 2, 28, 0, 59), '02:59'],
    [
      'first minute of summer time (03:00–03:59 do not exist)',
      Date.UTC(2027, 2, 28, 1, 0),
      '04:00',
    ],
    ['last minute of summer time', Date.UTC(2027, 9, 31, 0, 59), '03:59'],
    ['first minute after fall back (03:00 happens twice)', Date.UTC(2027, 9, 31, 1, 0), '03:00'],
  ])('Kyiv DST: %s', (_name, nowMs, time) => {
    expect(nowInTimeZone('Europe/Kyiv', nowMs).time).toBe(time);
  });
});

describe('formatMoment', () => {
  const SAVED_AT = Date.UTC(2026, 11, 4, 15, 45);

  it('shows an instant in the city time zone, not the device one', () => {
    expect(formatMoment(SAVED_AT, 'Europe/Kyiv', LOCALE)).toBe('4 грудня о 17:45');
    expect(formatMoment(SAVED_AT, 'Pacific/Auckland', LOCALE)).toBe('5 грудня о 04:45');
  });
});

describe('time zone support', () => {
  it('uses the pre-rename alias when the browser does not know the new name', () => {
    const olderBrowser = (zone: string) => zone !== 'Europe/Kyiv';
    expect(pickTimeZone('Europe/Kyiv', olderBrowser)).toBe('Europe/Kiev');
  });

  it('falls back to UTC instead of throwing for an unknown zone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(pickTimeZone('Mars/Olympus', isSupportedTimeZone)).toBe('UTC');
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('keeps the screen alive: formatting with an unknown zone does not throw', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(nowInTimeZone('Mars/Olympus', Date.UTC(2026, 11, 4, 12, 0))).toEqual({
      date: '2026-12-04',
      time: '12:00',
    });
    warn.mockRestore();
  });

  it('keeps a supported zone as is', () => {
    expect(pickTimeZone('Asia/Kathmandu', isSupportedTimeZone)).toBe('Asia/Kathmandu');
  });
});

// ---------------------------------------------------------------------------------------------
// Day labels
// ---------------------------------------------------------------------------------------------

describe('day labels', () => {
  it('formats weekday and date of a calendar date without shifting it', () => {
    expect(formatWeekday('2026-12-04', LOCALE)).toBe('пʼятниця');
    expect(formatWeekday('2026-12-04', LOCALE, 'short')).toBe('пт');
    expect(formatDayMonth('2026-12-04', LOCALE)).toBe('4 грудня');
    expect(formatDayMonth('2027-01-01', LOCALE)).toBe('1 січня');
  });

  it('tells today and tomorrow apart from other days', () => {
    expect(relativeDay('2026-12-04', '2026-12-04')).toBe('today');
    expect(relativeDay('2026-12-05', '2026-12-04')).toBe('tomorrow');
    expect(relativeDay('2027-01-01', '2026-12-31')).toBe('tomorrow');
  });

  it('returns undefined for past days and days after tomorrow', () => {
    expect(relativeDay('2026-12-03', '2026-12-04')).toBeUndefined();
    expect(relativeDay('2026-12-06', '2026-12-04')).toBeUndefined();
  });
});

describe('upcomingHours', () => {
  // A day of hourly rows in city time, as Open-Meteo sends them.
  const day = (date: string) =>
    Array.from({ length: 24 }, (_, h) => ({ time: `${date}T${String(h).padStart(2, '0')}:00` }));
  const hours = [...day('2026-12-04'), ...day('2026-12-05')];

  it("starts at the city's current hour, whatever the device zone (Kathmandu, +5:45)", () => {
    // 15:00 UTC is 20:45 in Kathmandu: the list starts at 20:00 there.
    const cityNow = nowInTimeZone('Asia/Kathmandu', Date.UTC(2026, 11, 4, 15, 0));
    const next = upcomingHours(hours, cityNow, 6);
    expect(next.map((hour) => hour.time)).toEqual([
      '2026-12-04T20:00',
      '2026-12-04T21:00',
      '2026-12-04T22:00',
      '2026-12-04T23:00',
      '2026-12-05T00:00',
      '2026-12-05T01:00',
    ]);
  });

  it('marks the current hour by its start in city time', () => {
    const cityNow = nowInTimeZone('Asia/Kathmandu', Date.UTC(2026, 11, 4, 15, 0));
    expect(currentHourStart(cityNow)).toBe('2026-12-04T20:00');
  });

  it('returns fewer hours when the data runs out, and none for stale data', () => {
    expect(upcomingHours(hours, { date: '2026-12-05', time: '22:10' }, 24)).toHaveLength(2);
    expect(upcomingHours(hours, { date: '2026-12-07', time: '00:00' }, 24)).toEqual([]);
  });
});

describe('hoursOfDay', () => {
  const day = (date: string) =>
    Array.from({ length: 24 }, (_, h) => ({ time: `${date}T${String(h).padStart(2, '0')}:00` }));
  const hours = [...day('2026-12-04'), ...day('2026-12-05'), ...day('2026-12-06')];

  it('takes the 24 hours of the city day, from 00:00 to 23:00, by the written date', () => {
    const friday = hoursOfDay(hours, '2026-12-05');
    expect(friday).toHaveLength(24);
    expect(friday[0]?.time).toBe('2026-12-05T00:00');
    expect(friday.at(-1)?.time).toBe('2026-12-05T23:00');
  });

  it('a day without hourly data gives no hours', () => {
    expect(hoursOfDay(hours, '2026-12-09')).toEqual([]);
  });
});
