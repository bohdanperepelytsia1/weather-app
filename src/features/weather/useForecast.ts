import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getForecast } from '../../api/forecast';
import type { Coordinates, Forecast, ForecastOptions } from '../../api/types';

/**
 * A forecast with the options it was requested in (its numbers are in these units) and when it
 * came (epoch ms). Both travel with the answer: while the next one loads, the previous answer
 * stays on screen, and the query's own dataUpdatedAt is then 0.
 */
export interface ForecastAnswer {
  forecast: Forecast;
  options: ForecastOptions;
  receivedAt: number;
}

/**
 * Forecast for a place. Coordinates come rounded from the URL, so one place = one cache entry.
 * The options are part of the key: data in °F is another answer than data in °C.
 *
 * After a change of units or days, the previous answer stays on screen (isPlaceholderData)
 * until the new one comes, so the numbers change in place instead of a loading flash. Each
 * answer carries its own options, so old numbers are never labelled with the new units.
 */
export function useForecast({ latitude, longitude }: Coordinates, options: ForecastOptions) {
  const { days, temperatureUnit, windSpeedUnit, precipitationUnit } = options;
  return useQuery({
    queryKey: forecastQueryKey({ latitude, longitude }, options),
    queryFn: async ({ signal }): Promise<ForecastAnswer> => {
      const requested = { days, temperatureUnit, windSpeedUnit, precipitationUnit };
      const forecast = await getForecast({ latitude, longitude }, requested, signal);
      return { forecast, options: requested, receivedAt: Date.now() };
    },
    placeholderData: keepPreviousData,
  });
}

/** One place in one set of options = one cache entry, also in the saved cache. */
export function forecastQueryKey({ latitude, longitude }: Coordinates, options: ForecastOptions) {
  const { days, temperatureUnit, windSpeedUnit, precipitationUnit } = options;
  return [
    'forecast',
    latitude,
    longitude,
    days,
    temperatureUnit,
    windSpeedUnit,
    precipitationUnit,
  ] as const;
}
