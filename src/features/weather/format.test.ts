import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import {
  formatPercent,
  formatPrecipitation,
  formatTemperature,
  formatWind,
  formatWindSpeed,
} from './format';

describe('formatTemperature', () => {
  it.each([
    [0.4, '0°'],
    [-0.4, '0°'], // not "−0°"
    [1.6, '2°'],
    [-3.5, '−3°'], // Math.round rounds −3.5 towards +∞
    [-6.7, '−7°'],
    [null, t.forecast.noValue],
  ])('%s → %s', (value, expected) => {
    expect(formatTemperature(value)).toBe(expected);
  });

  it('uses the typographic minus, not a hyphen', () => {
    expect(formatTemperature(-5)).toBe('−5°');
  });
});

describe('other values', () => {
  it('formats humidity and precipitation the Ukrainian way', () => {
    expect(formatPercent(92)).toBe('92%');
    expect(formatPrecipitation(0.5, 'mm')).toBe('0,5 мм');
    expect(formatPrecipitation(2.45, 'mm')).toBe('2,5 мм');
    expect(formatPrecipitation(0, 'mm')).toBe('0 мм');
  });

  it('names the wind direction it blows from', () => {
    expect(formatWind(11.8, 308, 'kmh')).toBe('12 км/год, північно-західний');
    expect(formatWind(11.8, null, 'kmh')).toBe('12 км/год');
    expect(formatWindSpeed(null, 'kmh')).toBe(t.forecast.noValue);
  });

  it('keeps a small amount of rain visible in inches', () => {
    // 1 mm = 0.039 inch: one digit would round it away to "0".
    expect(formatPrecipitation(0.039, 'inch')).toBe('0,04 дюйм.');
    expect(formatPrecipitation(0.039, 'mm')).toBe('0 мм');
  });

  it('labels the wind speed in the chosen unit', () => {
    expect(formatWindSpeed(3.3, 'ms')).toBe('3 м/с');
    expect(formatWindSpeed(7.4, 'mph')).toBe('7 миль/год');
    expect(formatWindSpeed(6.4, 'kn')).toBe('6 вуз.');
  });

  it('shows a dash for missing values instead of "null" or "NaN"', () => {
    expect(formatPercent(null)).toBe(t.forecast.noValue);
    expect(formatPrecipitation(null, 'mm')).toBe(t.forecast.noValue);
    expect(formatWind(null, 308, 'kmh')).toBe(t.forecast.noValue);
  });
});
