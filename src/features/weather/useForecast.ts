import { useQuery } from '@tanstack/react-query';
import { getForecast } from '../../api/forecast';
import type { Coordinates } from '../../api/types';

/** Forecast for a place. Coordinates come rounded from the URL, so one place = one cache entry. */
export function useForecast({ latitude, longitude }: Coordinates) {
  return useQuery({
    queryKey: ['forecast', latitude, longitude],
    queryFn: ({ signal }) => getForecast({ latitude, longitude }, signal),
  });
}
