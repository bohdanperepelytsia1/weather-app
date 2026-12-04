/**
 * Data shapes the rest of the app works with, already validated and mapped
 * from Open-Meteo responses. Raw snake_case fields never leave src/api.
 */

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
  /** "YYYY-MM-DDTHH:mm", city-local. */
  sunrise: string;
  sunset: string;
}

export interface Forecast {
  /** IANA time zone of the location, as resolved by timezone=auto. */
  timezone: string;
  current: CurrentWeather;
  daily: DailyForecast[];
}
