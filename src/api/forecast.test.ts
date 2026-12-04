import { afterEach, describe, expect, it, vi } from 'vitest';
import { config } from '../config';
import { ApiError } from './openMeteo';
import { getForecast, parseForecastResponse } from './forecast';
import { mockFetchJson, requestedUrl } from '../../tests/helpers/fetchMock';
import kyivForecast from '../../tests/fixtures/forecast-kyiv.json';
import invalidLatitude from '../../tests/fixtures/forecast-error-invalid-latitude.json';

const KYIV = { latitude: 50.45466, longitude: 30.5238 };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getForecast', () => {
  it('requests city-local times, the configured days and units', async () => {
    const fetchMock = mockFetchJson(kyivForecast);
    await getForecast(KYIV);

    const params = requestedUrl(fetchMock).searchParams;
    expect(params.get('latitude')).toBe('50.45466');
    expect(params.get('longitude')).toBe('30.5238');
    expect(params.get('timezone')).toBe('auto');
    expect(params.get('timeformat')).toBeNull(); // default iso8601: local wall-clock strings
    expect(params.get('forecast_days')).toBe(String(config.forecast.days));
    expect(params.get('temperature_unit')).toBe(config.forecast.units.temperature);
    expect(params.get('wind_speed_unit')).toBe(config.forecast.units.windSpeed);
    expect(params.get('precipitation_unit')).toBe(config.forecast.units.precipitation);
  });

  it('maps the response to Forecast', async () => {
    mockFetchJson(kyivForecast);
    const forecast = await getForecast(KYIV);

    expect(forecast.timezone).toBe('Europe/Kyiv');
    expect(forecast.current).toEqual({
      time: '2026-12-04T17:45',
      temperature: 0.4,
      apparentTemperature: -3.5,
      relativeHumidity: 92,
      precipitation: 0,
      weatherCode: 3,
      isDay: false,
      windSpeed: 11.8,
      windDirection: 308,
    });
    expect(forecast.daily).toHaveLength(7);
    expect(forecast.daily[0]).toMatchObject({
      date: '2026-12-04',
      weatherCode: 77,
      temperatureMax: 1.6,
      temperatureMin: -1.8,
    });
    expect(forecast.daily[0]?.sunrise).toMatch(/^2026-12-04T\d{2}:\d{2}$/);
  });

  it('surfaces the Open-Meteo error reason for a 400 answer', async () => {
    mockFetchJson(invalidLatitude, 400);
    await expect(getForecast({ latitude: 200, longitude: 0 })).rejects.toMatchObject({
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
