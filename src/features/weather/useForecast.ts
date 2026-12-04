import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getForecast } from '../../api/forecast';
import type { Coordinates, Forecast, ForecastOptions } from '../../api/types';

/** A forecast with the options it was requested in: its numbers are in these units. */
export interface ForecastAnswer {
  forecast: Forecast;
  options: ForecastOptions;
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
    queryKey: [
      'forecast',
      latitude,
      longitude,
      days,
      temperatureUnit,
      windSpeedUnit,
      precipitationUnit,
    ],
    queryFn: async ({ signal }): Promise<ForecastAnswer> => {
      const requested = { days, temperatureUnit, windSpeedUnit, precipitationUnit };
      const forecast = await getForecast({ latitude, longitude }, requested, signal);
      return { forecast, options: requested };
    },
    placeholderData: keepPreviousData,
  });
}
