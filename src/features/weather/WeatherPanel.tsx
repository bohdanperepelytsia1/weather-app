import type { Coordinates } from '../../api/types';
import { useNow } from '../../app/useNow';
import { config } from '../../config';
import { formatMoment, nowInTimeZone } from '../../domain/time';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { ErrorState } from '../../ui/ErrorState';
import { RefreshNotice } from '../../ui/RefreshNotice';
import { Skeleton } from '../../ui/Skeleton';
import { CurrentWeather } from './CurrentWeather';
import { DailyForecastList } from './DailyForecastList';
import { useForecast } from './useForecast';
import styles from './WeatherPanel.module.css';

/**
 * Current weather and the daily forecast for one place.
 *
 * Data comes first: a failed background refresh must not hide a forecast that is already on
 * screen. Only when there is no data at all does an error replace the content.
 */
export function WeatherPanel({ coordinates }: { coordinates: Coordinates }) {
  const query = useForecast(coordinates);
  const now = useNow();
  const retry = () => void query.refetch();

  if (query.data === undefined) {
    if (query.isError) {
      return (
        <ErrorState
          title={t.forecast.errorTitle}
          error={query.error}
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      );
    }
    return <Skeleton label={t.forecast.loading} rows={config.forecast.days} />;
  }

  const forecast = query.data;
  // The city's clock, not the device's: Tokyo shows another hour than Kyiv.
  const cityNow = nowInTimeZone(forecast.timezone, now);
  return (
    <>
      <p className={styles.localTime}>
        {formatMessage(t.forecast.localTime, { time: cityNow.time })}
      </p>
      {query.isError && (
        <RefreshNotice
          message={formatMessage(t.forecast.refreshFailed, {
            moment: formatMoment(query.dataUpdatedAt, forecast.timezone, t.locale),
          })}
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      )}
      <CurrentWeather current={forecast.current} />
      <DailyForecastList days={forecast.daily} cityToday={cityNow.date} />
    </>
  );
}
