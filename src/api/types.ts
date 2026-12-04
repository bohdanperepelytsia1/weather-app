import type { AppConfig } from '../config';

/**
 * Data shapes the rest of the app works with, already validated and mapped
 * from Open-Meteo responses. Raw snake_case fields never leave src/api.
 */

type Choices = AppConfig['settings'];

/** What to ask the forecast for: the user's settings, defaults in config.forecast. */
export interface ForecastOptions {
  days: Choices['days'][number];
  temperatureUnit: Choices['temperatureUnits'][number];
  windSpeedUnit: Choices['windSpeedUnits'][number];
  precipitationUnit: Choices['precipitationUnits'][number];
}

/** A place from the geocoding API. */
export interface City {
  /** GeoNames id: stable identity for favorites (names are not unique). */
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  /** IANA time zone, e.g. "Europe/Kyiv". */
  timezone: string;
  country: string | undefined;
  countryCode: string | undefined;
  /** First-level region: oblast, state. Distinguishes cities with the same name. */
  admin1: string | undefined;
  /** GeoNames feature code: PPLC capital, PPL city or village, PPLX part of a city, … */
  featureCode: string | undefined;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Weather now. Times are city-local wall-clock strings, see src/domain/time.ts. */
export interface CurrentWeather {
  /** "YYYY-MM-DDTHH:mm", city-local. */
  time: string;
  temperature: number | null;
  apparentTemperature: number | null;
  relativeHumidity: number | null;
  precipitation: number | null;
  weatherCode: number | null;
  isDay: boolean;
  windSpeed: number | null;
  /** Degrees, meteorological: direction the wind blows FROM. */
  windDirection: number | null;
}

export interface DailyForecast {
  /** "YYYY-MM-DD", city-local calendar date. */
  date: string;
  weatherCode: number | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
  precipitationSum: number | null;
  precipitationProbabilityMax: number | null;
  windSpeedMax: number | null;
  daylight: Daylight;
}

/**
 * Sun on a given day. Open-Meteo has no special value for polar regions: it encodes
 * polar night as sunrise === sunset === "<date>T00:00" and polar day as
 * sunrise "<date>T00:00", sunset "<next date>T00:00". Showing those as times would be wrong.
 */
export type Daylight =
  /** Times are "YYYY-MM-DDTHH:mm", city-local. */
  | { kind: 'normal'; sunrise: string; sunset: string }
  | { kind: 'polarNight' }
  | { kind: 'polarDay' }
  /** Missing or unexpected values: one odd field must not break the whole forecast. */
  | { kind: 'unknown' };

/** One hour of the forecast. Secondary data: a bad value is null, not an error. */
export interface HourlyForecast {
  /** "YYYY-MM-DDTHH:mm", city-local. */
  time: string;
  temperature: number | null;
  weatherCode: number | null;
  precipitationProbability: number | null;
  /** null when unknown: the icon then falls back to the day variant. */
  isDay: boolean | null;
}

export interface Forecast {
  /** IANA time zone of the location, as resolved by timezone=auto. */
  timezone: string;
  current: CurrentWeather;
  daily: DailyForecast[];
  /** Empty when the hourly part is missing or malformed: the rest still shows. */
  hourly: HourlyForecast[];
}
