import { describe, expect, it } from 'vitest';
import { temperatureTone, toCelsius } from './temperatureTone';

describe('temperatureTone', () => {
  it.each([
    [-25, 'frost'],
    [-10, 'cold'],
    [-0.1, 'cold'],
    [0, 'cool'],
    [12, 'mild'],
    [24, 'warm'],
    [30, 'hot'],
    [41, 'hot'],
  ] as const)('%d °C → %s', (celsius, tone) => {
    expect(temperatureTone(celsius, 'celsius')).toBe(tone);
  });

  it('converts Fahrenheit first: 75 °F is warm, not hot', () => {
    expect(toCelsius(212, 'fahrenheit')).toBeCloseTo(100);
    expect(temperatureTone(75, 'fahrenheit')).toBe('warm');
    expect(temperatureTone(14, 'fahrenheit')).toBe('cold');
  });
});
