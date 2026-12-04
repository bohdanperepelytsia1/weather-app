import { useId, useState } from 'react';
import type { Coordinates } from '../../api/types';
import { useNow } from '../../app/useNow';
import { useWideScreen } from '../../app/useWideScreen';
import { formatMoment, nowInTimeZone } from '../../domain/time';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { ErrorState } from '../../ui/ErrorState';
import { RefreshNotice } from '../../ui/RefreshNotice';
import { Skeleton } from '../../ui/Skeleton';
import { CurrentWeather } from './CurrentWeather';
import { DailyForecastList } from './DailyForecastList';
import { HourlyForecast } from './HourlyForecast';
import { useSettings } from '../settings/useSettings';
import { useForecast } from './useForecast';
import styles from './WeatherPanel.module.css';

const UNKNOWN_DAYLIGHT = { kind: 'unknown' } as const;

/**
 * Current weather and the daily forecast for one place.
 *
 * Data comes first: a failed background refresh must not hide a forecast that is already on
 * screen. Only when there is no data at all does an error replace the content.
 */
export function WeatherPanel({ coordinates }: { coordinates: Coordinates }) {
  const { settings } = useSettings();
  const query = useForecast(coordinates, settings);
  const now = useNow();
  const isWide = useWideScreen();
  const hourlyId = useId();
  // The forecast day whose hours are open. Not in the URL: it is a glance, not a place.
  const [chosenDate, setChosenDate] = useState<string>();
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
    return <Skeleton label={t.forecast.loading} rows={settings.days} />;
  }

  const forecast = query.data;
  // The city's clock, not the device's: Tokyo shows another hour than Kyiv.
  const cityNow = nowInTimeZone(forecast.timezone, now);
  // A day that is no longer in the forecast (fewer days chosen, the day has passed) is not open.
  const selectedDate = forecast.daily.some((day) => day.date === chosenDate)
    ? chosenDate
    : undefined;
  const toggleDay = (date: string) => setChosenDate(date === selectedDate ? undefined : date);
  return (
    <div className={styles.panel}>
      <p className={styles.localTime}>
        {formatMessage(t.forecast.localTime, { time: cityNow.time })}
      </p>
      {/* Always present, so the notice is announced when it appears. */}
      <div className={styles.notice} role="status">
        {query.isError && (
          <RefreshNotice
            message={formatMessage(t.forecast.refreshFailed, {
              moment: formatMoment(query.dataUpdatedAt, forecast.timezone, t.locale),
            })}
            onRetry={retry}
            isRetrying={query.isFetching}
          />
        )}
      </div>
      <div className={styles.current}>
        <CurrentWeather
          current={forecast.current}
          units={settings}
          daylight={
            forecast.daily.find((day) => day.date === cityNow.date)?.daylight ?? UNKNOWN_DAYLIGHT
          }
        />
      </div>
      <div className={styles.hourly}>
        <HourlyForecast
          id={hourlyId}
          hours={forecast.hourly}
          cityNow={cityNow}
          count={settings.hours}
          selectedDate={isWide ? selectedDate : undefined}
          onShowUpcoming={() => setChosenDate(undefined)}
        />
      </div>
      <div className={styles.forecast}>
        <DailyForecastList
          days={forecast.daily}
          hours={forecast.hourly}
          cityNow={cityNow}
          temperatureUnit={settings.temperatureUnit}
          selectedDate={selectedDate}
          onSelect={toggleDay}
          hoursElsewhere={isWide ? hourlyId : undefined}
        />
      </div>
    </div>
  );
}
