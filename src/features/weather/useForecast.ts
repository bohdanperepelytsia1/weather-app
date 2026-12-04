import { useQuery } from '@tanstack/react-query';
import { getForecast } from '../../api/forecast';
import type { Coordinates, ForecastOptions } from '../../api/types';

/**
 * Forecast for a place. Coordinates come rounded from the URL, so one place = one cache entry.
 * The options are part of the key: data in °F is another answer than data in °C, and showing
 * one with the other's units would be wrong.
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
    queryFn: ({ signal }) =>
      getForecast(
        { latitude, longitude },
        { days, temperatureUnit, windSpeedUnit, precipitationUnit },
        signal,
      ),
  });
}
