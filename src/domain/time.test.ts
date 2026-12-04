import { describe, expect, it } from 'vitest';
import { addDays, parseIsoDate, weekdayOf } from './time';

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
