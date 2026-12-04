/**
 * WMO weather interpretation codes as used by Open-Meteo (`weather_code`).
 * Source: https://open-meteo.com/en/docs, section "WMO Weather interpretation codes".
 *
 * Pure data: no texts here. Descriptions live in src/i18n/uk.ts, keyed by WeatherCode, and the
 * compiler checks that every code has one.
 */

/** Picture that represents the weather. Night variants exist only where the sky is visible. */
type IconBase =
  | 'clear'
  | 'mostly-clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'freezing-rain'
  | 'rain'
  | 'showers'
  | 'snow'
  | 'snow-showers'
  | 'thunderstorm'
  | 'thunderstorm-hail';

const ICON_BY_CODE = {
  0: 'clear',
  1: 'mostly-clear',
  2: 'partly-cloudy',
  3: 'overcast',
  45: 'fog',
  48: 'fog', // depositing rime fog
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  56: 'freezing-rain', // freezing drizzle: the same hazard (ice) for the user
  57: 'freezing-rain',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  66: 'freezing-rain',
  67: 'freezing-rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  77: 'snow', // snow grains
  80: 'showers',
  81: 'showers',
  82: 'showers',
  85: 'snow-showers',
  86: 'snow-showers',
  95: 'thunderstorm',
  // Hail (96, 99) comes only from models with an explicit hail forecast (DWD ICON, UKMO);
  // other models report 95 and 97 instead.
  96: 'thunderstorm-hail',
  97: 'thunderstorm',
  99: 'thunderstorm-hail',
} as const satisfies Record<number, IconBase>;

/** A code Open-Meteo documents. Others may still arrive: see isKnownWeatherCode. */
export type WeatherCode = keyof typeof ICON_BY_CODE;

const NIGHT_VARIANTS = ['clear', 'mostly-clear', 'partly-cloudy'] as const;
type NightVariantBase = (typeof NIGHT_VARIANTS)[number];

export type WeatherIcon =
  Exclude<IconBase, NightVariantBase> | `${NightVariantBase}-${'day' | 'night'}` | 'unknown';

/** Every documented code, in ascending order. */
export const WEATHER_CODES: readonly WeatherCode[] = Object.keys(ICON_BY_CODE).map(
  Number,
) as WeatherCode[];

/**
 * The API may add codes or send null. Callers show a neutral "unknown" state for those
 * instead of failing: the weather code is not worth breaking the whole screen.
 */
export function isKnownWeatherCode(code: number | null): code is WeatherCode {
  return code !== null && Object.hasOwn(ICON_BY_CODE, code);
}

function hasNightVariant(base: IconBase): base is NightVariantBase {
  return (NIGHT_VARIANTS as readonly IconBase[]).includes(base);
}

/**
 * Icon for a code. `isDay` comes from the API (`is_day` for current weather); daily forecasts
 * describe the day, so they use the default `true`.
 */
export function weatherIcon(code: number | null, isDay = true): WeatherIcon {
  if (!isKnownWeatherCode(code)) return 'unknown';
  const base = ICON_BY_CODE[code];
  return hasNightVariant(base) ? `${base}-${isDay ? 'day' : 'night'}` : base;
}
