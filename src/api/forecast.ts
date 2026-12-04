import { config } from '../config';
import { addDays, isIsoDate, isLocalDateTime } from '../domain/time';
import { buildUrl, getJson } from './openMeteo';
import type {
  Coordinates,
  CurrentWeather,
  DailyForecast,
  Daylight,
  Forecast,
  ForecastOptions,
  HourlyForecast,
} from './types';
import {
  fail,
  requireArray,
  requireNullableNumber,
  requireNullableNumberItem,
  requireNumber,
  requireRecord,
  requireString,
  requireStringItem,
  isRecord,
  type JsonRecord,
} from './validate';

// Fields are dictated by what the UI shows, not by settings, so they live here and not in config.
const CURRENT_FIELDS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation',
  'weather_code',
  'is_day',
  'wind_speed_10m',
  'wind_direction_10m',
] as const;

const DAILY_NUMERIC_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
] as const;

const DAILY_TIME_FIELDS = ['sunrise', 'sunset'] as const;

const HOURLY_FIELDS = [
  'temperature_2m',
  'weather_code',
  'precipitation_probability',
  'is_day',
] as const;

/**
 * Current weather and the daily forecast for a location.
 * timezone=auto makes every time field city-local; we keep the default iso8601 format
 * and never convert those strings to Date (see CLAUDE.md, "Час і таймзони").
 */
export async function getForecast(
  coords: Coordinates,
  options: ForecastOptions,
  signal?: AbortSignal,
): Promise<Forecast> {
  const url = buildUrl(config.api.forecastUrl, {
    latitude: coords.latitude,
    longitude: coords.longitude,
    timezone: 'auto',
    forecast_days: options.days,
    temperature_unit: options.temperatureUnit,
    wind_speed_unit: options.windSpeedUnit,
    precipitation_unit: options.precipitationUnit,
    current: CURRENT_FIELDS.join(','),
    daily: [...DAILY_NUMERIC_FIELDS, ...DAILY_TIME_FIELDS].join(','),
    hourly: HOURLY_FIELDS.join(','),
  });
  return parseForecastResponse(await getJson(url, { signal }));
}

export function parseForecastResponse(data: unknown): Forecast {
  const body = requireRecord(data, 'response');
  return {
    timezone: requireString(body, 'timezone', 'response'),
    current: parseCurrent(requireRecord(body.current, 'response.current')),
    daily: parseDaily(requireRecord(body.daily, 'response.daily')),
    hourly: parseHourly(body.hourly),
  };
}

function parseCurrent(current: JsonRecord): CurrentWeather {
  const path = 'response.current';
  const num = (key: (typeof CURRENT_FIELDS)[number]) => requireNullableNumber(current, key, path);
  return {
    time: requireString(current, 'time', path),
    temperature: num('temperature_2m'),
    apparentTemperature: num('apparent_temperature'),
    relativeHumidity: num('relative_humidity_2m'),
    precipitation: num('precipitation'),
    weatherCode: num('weather_code'),
    isDay: requireNumber(current, 'is_day', path) === 1,
    windSpeed: num('wind_speed_10m'),
    windDirection: num('wind_direction_10m'),
  };
}

/** Open-Meteo returns daily data as parallel arrays; they must all have the same length. */
function parseDaily(daily: JsonRecord): DailyForecast[] {
  const path = 'response.daily';
  const dates = requireArray(daily, 'time', path).map((value, i) => {
    const date = requireStringItem(value, `${path}.time[${i}]`);
    return isIsoDate(date) ? date : fail(`${path}.time[${i}]`, 'a YYYY-MM-DD date');
  });
  const length = dates.length;

  const numbers = (key: (typeof DAILY_NUMERIC_FIELDS)[number]) =>
    requireArray(daily, key, path, length).map((value, i) =>
      requireNullableNumberItem(value, `${path}.${key}[${i}]`),
    );
  // Sun times only decorate a day: if they are missing or malformed, the day is still shown.
  const times = (key: (typeof DAILY_TIME_FIELDS)[number]): unknown[] => {
    const values = daily[key];
    return Array.isArray(values) && values.length === length ? values : [];
  };

  const weatherCode = numbers('weather_code');
  const temperatureMax = numbers('temperature_2m_max');
  const temperatureMin = numbers('temperature_2m_min');
  const precipitationSum = numbers('precipitation_sum');
  const precipitationProbabilityMax = numbers('precipitation_probability_max');
  const windSpeedMax = numbers('wind_speed_10m_max');
  const sunrise = times('sunrise');
  const sunset = times('sunset');

  // Lengths are checked above, so every index below exists.
  return dates.map((date, i) => ({
    date,
    weatherCode: weatherCode[i] ?? null,
    temperatureMax: temperatureMax[i] ?? null,
    temperatureMin: temperatureMin[i] ?? null,
    precipitationSum: precipitationSum[i] ?? null,
    precipitationProbabilityMax: precipitationProbabilityMax[i] ?? null,
    windSpeedMax: windSpeedMax[i] ?? null,
    daylight: parseDaylight(date, sunrise[i], sunset[i]),
  }));
}

/**
 * Hours only add detail to the day: unlike daily data, nothing here fails the forecast. A
 * missing or broken block gives no hours; a bad value is null; an hour with a bad time is
 * dropped, since it could not be placed.
 */
function parseHourly(value: unknown): HourlyForecast[] {
  if (!isRecord(value) || !Array.isArray(value.time)) return [];
  const length = value.time.length;
  const column = (key: (typeof HOURLY_FIELDS)[number]): unknown[] => {
    const values = value[key];
    return Array.isArray(values) && values.length === length ? values : [];
  };
  const numberAt = (values: unknown[], i: number) => {
    const item = values[i];
    return typeof item === 'number' && Number.isFinite(item) ? item : null;
  };
  const temperature = column('temperature_2m');
  const weatherCode = column('weather_code');
  const precipitationProbability = column('precipitation_probability');
  const isDay = column('is_day');

  return value.time.flatMap((time: unknown, i): HourlyForecast[] => {
    if (typeof time !== 'string' || !isLocalDateTime(time)) return [];
    const day = numberAt(isDay, i);
    return [
      {
        time,
        temperature: numberAt(temperature, i),
        weatherCode: numberAt(weatherCode, i),
        precipitationProbability: numberAt(precipitationProbability, i),
        isDay: day === null ? null : day === 1,
      },
    ];
  });
}

const LOCAL_MIDNIGHT = 'T00:00';

/** Decodes Open-Meteo's polar encoding, see the Daylight type. */
export function parseDaylight(date: string, sunrise: unknown, sunset: unknown): Daylight {
  if (typeof sunrise !== 'string' || typeof sunset !== 'string') return { kind: 'unknown' };

  const midnight = `${date}${LOCAL_MIDNIGHT}`;
  if (sunrise === midnight && sunset === midnight) return { kind: 'polarNight' };
  if (sunrise === midnight && sunset === `${addDays(date, 1)}${LOCAL_MIDNIGHT}`) {
    return { kind: 'polarDay' };
  }
  // ISO strings of the same format compare chronologically.
  if (!sunrise.startsWith(date) || sunset <= sunrise) return { kind: 'unknown' };
  return { kind: 'normal', sunrise, sunset };
}
