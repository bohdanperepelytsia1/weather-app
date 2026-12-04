import { describe, expect, it } from 'vitest';
import { skyOf } from './sky';
import { weatherIcon } from './weatherCodes';

describe('skyOf', () => {
  it.each([
    [0, true, 'clear'],
    [2, true, 'clear'],
    [0, false, 'night'],
    [2, false, 'night'],
    [3, true, 'cloudy'],
    [45, false, 'cloudy'],
    [53, true, 'rain'],
    [66, true, 'rain'],
    [81, false, 'rain'],
    [73, true, 'snow'],
    [86, false, 'snow'],
    [95, true, 'storm'],
    [99, false, 'storm'],
  ] as const)('code %i, day %s → %s', (code, isDay, sky) => {
    expect(skyOf(weatherIcon(code, isDay))).toBe(sky);
  });

  it('unknown weather gets no sky: the plain card', () => {
    expect(skyOf(weatherIcon(null))).toBeNull();
    expect(skyOf(weatherIcon(42))).toBeNull();
  });
});
