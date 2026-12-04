import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './openMeteo';
import { getForecast, parseDaylight, parseForecastResponse } from './forecast';
import type { ForecastOptions } from './types';
import { mockFetchJson, requestedUrl } from '../../tests/helpers/fetchMock';
import kyivForecast from '../../tests/fixtures/forecast-kyiv.json';
import invalidLatitude from '../../tests/fixtures/forecast-error-invalid-latitude.json';
import polarNightForecast from '../../tests/fixtures/forecast-longyearbyen-polar-night.json';
import polarDayArchive from '../../tests/fixtures/archive-longyearbyen-polar-day.json';

const KYIV = { latitude: 50.45466, longitude: 30.5238 };
const OPTIONS: ForecastOptions = {
  days: 7,
  temperatureUnit: 'celsius',
  windSpeedUnit: 'kmh',
  precipitationUnit: 'mm',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getForecast', () => {
  it('requests city-local times, the chosen days and units', async () => {
    const fetchMock = mockFetchJson(kyivForecast);
    await getForecast(KYIV, {
      days: 14,
      temperatureUnit: 'fahrenheit',
      windSpeedUnit: 'ms',
      precipitationUnit: 'inch',
    });

    const params = requestedUrl(fetchMock).searchParams;
    expect(params.get('latitude')).toBe('50.45466');
    expect(params.get('longitude')).toBe('30.5238');
    expect(params.get('timezone')).toBe('auto');
    expect(params.get('timeformat')).toBeNull(); // default iso8601: local wall-clock strings
    expect(params.get('forecast_days')).toBe('14');
    expect(params.get('temperature_unit')).toBe('fahrenheit');
    expect(params.get('wind_speed_unit')).toBe('ms');
    expect(params.get('precipitation_unit')).toBe('inch');
  });

  it('maps the response to Forecast', async () => {
    mockFetchJson(kyivForecast);
    const forecast = await getForecast(KYIV, OPTIONS);

    expect(forecast.timezone).toBe('Europe/Kyiv');
    expect(forecast.current).toEqual({
      time: '2026-12-04T21:15',
      temperature: 0.3,
      apparentTemperature: -3.5,
      relativeHumidity: 92,
      precipitation: 0,
      weatherCode: 3,
      isDay: false,
      windSpeed: 10.4,
      windDirection: 316,
    });
    expect(forecast.daily).toHaveLength(7);
    expect(forecast.daily[0]).toMatchObject({
      date: '2026-12-04',
      weatherCode: 77,
      temperatureMax: 1.6,
      temperatureMin: -1.8,
    });
    expect(forecast.daily[0]?.daylight).toEqual({
      kind: 'normal',
      sunrise: '2026-12-04T07:40',
      sunset: '2026-12-04T15:55',
    });
  });

  it('surfaces the Open-Meteo error reason for a 400 answer', async () => {
    mockFetchJson(invalidLatitude, 400);
    await expect(getForecast({ latitude: 200, longitude: 0 }, OPTIONS)).rejects.toMatchObject({
      kind: 'http',
      status: 400,
    });
  });
});

describe('parseForecastResponse', () => {
  it('keeps null measurements as null (missing data is not an error)', () => {
    const body = structuredClone(kyivForecast);
    body.current.temperature_2m = null as unknown as number;
    body.daily.precipitation_probability_max[6] = null as unknown as number;

    const forecast = parseForecastResponse(body);
    expect(forecast.current.temperature).toBeNull();
    expect(forecast.daily[6]?.precipitationProbabilityMax).toBeNull();
  });

  it('rejects daily arrays of different lengths as "parse"', () => {
    const body = structuredClone(kyivForecast);
    body.daily.temperature_2m_min.pop();
    expect(() => parseForecastResponse(body)).toThrow(expect.objectContaining({ kind: 'parse' }));
  });

  it.each([
    ['no timezone', { ...kyivForecast, timezone: undefined }],
    ['no current block', { ...kyivForecast, current: undefined }],
    [
      'temperature as text',
      { ...kyivForecast, current: { ...kyivForecast.current, temperature_2m: '5' } },
    ],
    ['not an object', 'oops'],
  ])('rejects a body with %s as "parse"', (_name, body) => {
    expect(() => parseForecastResponse(body)).toThrow(ApiError);
    expect(() => parseForecastResponse(body)).toThrow(expect.objectContaining({ kind: 'parse' }));
  });
});

describe('daylight in polar regions (real Open-Meteo answers for Longyearbyen, 78°N)', () => {
  it('decodes polar night (sunrise === sunset === local midnight) for every day', () => {
    const forecast = parseForecastResponse(polarNightForecast);

    expect(forecast.daily).toHaveLength(7);
    for (const day of forecast.daily) {
      expect(day.daylight).toEqual({ kind: 'polarNight' });
    }
  });

  it('decodes polar day (sunrise at midnight, sunset at next midnight) for every day', () => {
    const { time, sunrise, sunset } = polarDayArchive.daily;

    expect(time.length).toBeGreaterThan(0);
    time.forEach((date, i) => {
      expect(parseDaylight(date, sunrise[i], sunset[i])).toEqual({ kind: 'polarDay' });
    });
  });

  it('decodes polar day across a month boundary', () => {
    expect(parseDaylight('2026-06-30', '2026-06-30T00:00', '2026-07-01T00:00')).toEqual({
      kind: 'polarDay',
    });
  });

  it.each([
    ['missing sunrise', undefined, '2026-12-04T15:55'],
    ['null sunset', '2026-12-04T07:40', null],
    ['number instead of time', 0, '2026-12-04T15:55'],
    ['sunrise on another date', '2026-12-05T07:40', '2026-12-05T15:55'],
    ['sunset before sunrise', '2026-12-04T15:55', '2026-12-04T07:40'],
  ])('reports %s as unknown', (_name, sunrise, sunset) => {
    expect(parseDaylight('2026-12-04', sunrise, sunset)).toEqual({ kind: 'unknown' });
  });

  it('keeps the forecast when sun times are missing or malformed', () => {
    const body = structuredClone(kyivForecast);
    const daily: Record<string, unknown> = body.daily;
    delete daily.sunrise;
    daily.sunset = 'oops';

    const forecast = parseForecastResponse(body);
    expect(forecast.daily).toHaveLength(7);
    expect(forecast.daily.every((day) => day.daylight.kind === 'unknown')).toBe(true);
  });
});

describe('daily dates', () => {
  it('rejects a malformed date as "parse" instead of crashing later', () => {
    const body = structuredClone(kyivForecast);
    body.daily.time[0] = '04.12.2026';
    expect(() => parseForecastResponse(body)).toThrow(expect.objectContaining({ kind: 'parse' }));
  });
});

describe('hourly forecast', () => {
  it('maps every hour of the real response, in city time', () => {
    const forecast = parseForecastResponse(kyivForecast);
    expect(forecast.hourly).toHaveLength(7 * 24);
    expect(forecast.hourly[0]?.time).toBe('2026-12-04T00:00');
    expect(forecast.hourly[0]).toEqual({
      time: '2026-12-04T00:00',
      temperature: kyivForecast.hourly.temperature_2m[0],
      weatherCode: kyivForecast.hourly.weather_code[0],
      precipitationProbability: kyivForecast.hourly.precipitation_probability[0],
      isDay: false,
    });
  });

  it.each([
    ['no hourly block', (body: typeof kyivForecast) => ({ ...body, hourly: undefined })],
    ['hourly is not an object', (body: typeof kyivForecast) => ({ ...body, hourly: 'oops' })],
  ])('%s: no hours, but the rest of the forecast still shows', (_name, change) => {
    const forecast = parseForecastResponse(change(structuredClone(kyivForecast)));
    expect(forecast.hourly).toEqual([]);
    expect(forecast.daily).toHaveLength(7);
  });

  it('a bad value is null and an hour with a bad time is dropped, never a parse error', () => {
    const body = structuredClone(kyivForecast);
    (body.hourly.temperature_2m as unknown[])[1] = 'warm';
    (body.hourly.is_day as unknown[])[1] = null;
    (body.hourly.time as unknown[])[2] = '2026-12-04 02:00';
    // A column of the wrong length is ignored as a whole.
    body.hourly.precipitation_probability.pop();

    const forecast = parseForecastResponse(body);
    expect(forecast.hourly).toHaveLength(7 * 24 - 1);
    expect(forecast.hourly[1]).toMatchObject({ temperature: null, isDay: null });
    expect(forecast.hourly[2]?.time).toBe('2026-12-04T03:00');
    expect(forecast.hourly.every((hour) => hour.precipitationProbability === null)).toBe(true);
  });
});
