import { describe, expect, it } from 'vitest';
import { nowInTimeZone } from '../../domain/time';
import { t } from '../../i18n';
import { formatDayLabel } from './dayLabel';

describe('formatDayLabel', () => {
  it('labels days relative to the city today', () => {
    expect(formatDayLabel('2026-12-04', '2026-12-04')).toBe(t.time.today);
    expect(formatDayLabel('2026-12-05', '2026-12-04')).toBe(t.time.tomorrow);
    expect(formatDayLabel('2026-12-07', '2026-12-04')).toBe('Понеділок');
    expect(formatDayLabel('2026-12-31', '2026-12-30')).toBe(t.time.tomorrow);
  });

  it('uses the city date: in Auckland the first forecast day is already "today" while Kyiv is on the previous date', () => {
    const now = Date.UTC(2026, 11, 4, 12, 0);
    const aucklandToday = nowInTimeZone('Pacific/Auckland', now).date;
    const kyivToday = nowInTimeZone('Europe/Kyiv', now).date;

    expect(formatDayLabel('2026-12-05', aucklandToday)).toBe(t.time.today);
    expect(formatDayLabel('2026-12-05', kyivToday)).toBe(t.time.tomorrow);
  });
});
