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
    expect(formatPrecipitation(0.5)).toBe('0,5 мм');
    expect(formatPrecipitation(2.45)).toBe('2,5 мм');
    expect(formatPrecipitation(0)).toBe('0 мм');
  });

  it('names the wind direction it blows from', () => {
    expect(formatWind(11.8, 308)).toBe('12 км/год, північно-західний');
    expect(formatWind(11.8, null)).toBe('12 км/год');
    expect(formatWindSpeed(null)).toBe(t.forecast.noValue);
  });

  it('shows a dash for missing values instead of "null" or "NaN"', () => {
    expect(formatPercent(null)).toBe(t.forecast.noValue);
    expect(formatPrecipitation(null)).toBe(t.forecast.noValue);
    expect(formatWind(null, 308)).toBe(t.forecast.noValue);
  });
});
