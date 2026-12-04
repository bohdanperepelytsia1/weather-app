import type { Coordinates } from '../../api/types';
import { config } from '../../config';
import { nowInTimeZone } from '../../domain/time';
import { t } from '../../i18n';
import { ErrorState } from '../../ui/ErrorState';
import { Skeleton } from '../../ui/Skeleton';
import { CurrentWeather } from './CurrentWeather';
import { DailyForecastList } from './DailyForecastList';
import { useForecast } from './useForecast';

/** Current weather and the daily forecast for one place: loading, error with retry, or data. */
export function WeatherPanel({ coordinates }: { coordinates: Coordinates }) {
  const query = useForecast(coordinates);

  if (query.isPending) {
    return <Skeleton label={t.forecast.loading} rows={config.forecast.days} />;
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t.forecast.errorTitle}
        error={query.error}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  const forecast = query.data;
  // "Today" of the city, not of the device: Auckland is already on the next date.
  const cityToday = nowInTimeZone(forecast.timezone).date;
  return (
    <>
      <CurrentWeather current={forecast.current} />
      <DailyForecastList days={forecast.daily} cityToday={cityToday} />
    </>
  );
}
