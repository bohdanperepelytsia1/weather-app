/**
 * A temperature's "feel" for color: cold blues to warm oranges. Color only supports the
 * numbers next to it, it never replaces them. Bands are in °C; other units are converted.
 */
export type TemperatureTone = 'frost' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot';

export type TemperatureUnit = 'celsius' | 'fahrenheit';

const FAHRENHEIT_OFFSET = 32;
const FAHRENHEIT_PER_CELSIUS = 1.8;

// Upper bounds in °C, coldest first; anything warmer than the last bound is 'hot'.
const FROST_BELOW = -10;
const COLD_BELOW = 0;
const COOL_BELOW = 10;
const MILD_BELOW = 20;
const WARM_BELOW = 30;
const BANDS: readonly (readonly [number, TemperatureTone])[] = [
  [FROST_BELOW, 'frost'],
  [COLD_BELOW, 'cold'],
  [COOL_BELOW, 'cool'],
  [MILD_BELOW, 'mild'],
  [WARM_BELOW, 'warm'],
];

export function toCelsius(value: number, unit: TemperatureUnit): number {
  return unit === 'celsius' ? value : (value - FAHRENHEIT_OFFSET) / FAHRENHEIT_PER_CELSIUS;
}

export function temperatureTone(value: number, unit: TemperatureUnit): TemperatureTone {
  const celsius = toCelsius(value, unit);
  for (const [upTo, tone] of BANDS) {
    if (celsius < upTo) return tone;
  }
  return 'hot';
}
