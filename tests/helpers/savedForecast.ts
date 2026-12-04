import { vi } from 'vitest';
import { persistQueryClientSave } from '@tanstack/react-query-persist-client';
import { parseForecastResponse } from '../../src/api/forecast';
import type { Coordinates } from '../../src/api/types';
import { createPersistence } from '../../src/app/persister';
import { createQueryClient } from '../../src/app/queryClient';
import { forecastQueryKey, type ForecastAnswer } from '../../src/features/weather/useForecast';
import { DEFAULT_SETTINGS } from '../../src/storage/settings';
import kyiv from '../fixtures/forecast-kyiv.json';

/**
 * A forecast saved on an earlier visit, as the app itself saves it: an answer in the query
 * cache, written to localStorage by the app's persister. Leaves the clock at `savedAt`.
 */
export async function saveForecast(
  coordinates: Coordinates,
  savedAt: number,
  body: unknown = kyiv,
) {
  vi.setSystemTime(savedAt);
  const { days, temperatureUnit, windSpeedUnit, precipitationUnit } = DEFAULT_SETTINGS;
  const options = { days, temperatureUnit, windSpeedUnit, precipitationUnit };
  const answer: ForecastAnswer = {
    forecast: parseForecastResponse(body),
    options,
    receivedAt: savedAt,
  };
  const client = createQueryClient();
  client.setQueryData(forecastQueryKey(coordinates, options), answer);
  await persistQueryClientSave({ queryClient: client, ...createPersistence().options });
}
