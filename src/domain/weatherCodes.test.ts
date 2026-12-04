import { describe, expect, it } from 'vitest';
import kyiv from '../../tests/fixtures/forecast-kyiv.json';
import longyearbyen from '../../tests/fixtures/forecast-longyearbyen-polar-night.json';
import { isKnownWeatherCode, WEATHER_CODES, weatherIcon } from './weatherCodes';

// Copied by hand from https://open-meteo.com/en/docs ("WMO Weather interpretation codes",
// checked 2026-12-04), independently of the table in weatherCodes.ts.
const DOCUMENTED_CODES = [
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
  95, 96, 97, 99,
];

describe('weather codes table', () => {
  it('covers exactly the documented codes', () => {
    expect([...WEATHER_CODES]).toEqual(DOCUMENTED_CODES);
  });

  it('knows every code found in real API responses', () => {
    const seen = [
      kyiv.current.weather_code,
      ...kyiv.daily.weather_code,
      longyearbyen.current.weather_code,
      ...longyearbyen.daily.weather_code,
    ];
    expect(seen.filter((code) => !isKnownWeatherCode(code))).toEqual([]);
  });
});

describe('weatherIcon', () => {
  it.each([
    [0, 'clear-day', 'clear-night'],
    [1, 'mostly-clear-day', 'mostly-clear-night'],
    [2, 'partly-cloudy-day', 'partly-cloudy-night'],
  ])('code %i: %s by day, %s by night', (code, day, night) => {
    expect(weatherIcon(code, true)).toBe(day);
    expect(weatherIcon(code, false)).toBe(night);
  });

  it('daily forecasts default to the day variant', () => {
    expect(weatherIcon(0)).toBe('clear-day');
  });

  it.each([
    [3, 'overcast'],
    [48, 'fog'],
    [55, 'drizzle'],
    [56, 'freezing-rain'],
    [67, 'freezing-rain'],
    [63, 'rain'],
    [82, 'showers'],
    [77, 'snow'],
    [86, 'snow-showers'],
    [95, 'thunderstorm'],
    [97, 'thunderstorm'],
    [99, 'thunderstorm-hail'],
  ])('code %i is "%s" by day and by night (the sky is not visible)', (code, icon) => {
    expect(weatherIcon(code, true)).toBe(icon);
    expect(weatherIcon(code, false)).toBe(icon);
  });

  it('every documented code has a real icon', () => {
    expect(WEATHER_CODES.filter((code) => weatherIcon(code) === 'unknown')).toEqual([]);
  });

  it.each([[4], [100], [-1], [1.5], [null]])(
    'undocumented or missing code %s gives "unknown" instead of failing',
    (code) => {
      expect(isKnownWeatherCode(code)).toBe(false);
      expect(weatherIcon(code)).toBe('unknown');
    },
  );
});
