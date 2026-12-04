import type { WeatherIcon } from './weatherCodes';

/** The sky behind the city and its current weather: one soft gradient per kind of weather. */
export type Sky = 'clear' | 'night' | 'cloudy' | 'rain' | 'snow' | 'storm';

// Every icon has a sky (or none): a new icon without one does not compile.
const SKY_BY_ICON = {
  'clear-day': 'clear',
  'mostly-clear-day': 'clear',
  'partly-cloudy-day': 'clear',
  'clear-night': 'night',
  'mostly-clear-night': 'night',
  'partly-cloudy-night': 'night',
  overcast: 'cloudy',
  fog: 'cloudy',
  drizzle: 'rain',
  rain: 'rain',
  showers: 'rain',
  'freezing-rain': 'rain',
  snow: 'snow',
  'snow-showers': 'snow',
  thunderstorm: 'storm',
  'thunderstorm-hail': 'storm',
  // Unknown weather: the plain card, no made-up sky.
  unknown: null,
} as const satisfies Record<WeatherIcon, Sky | null>;

/**
 * The sky for the current weather, from its icon (weatherIcon): day and night only differ for
 * the clear kinds, the same as the icons. Rain at night is still rain.
 */
export function skyOf(icon: WeatherIcon): Sky | null {
  return SKY_BY_ICON[icon];
}
