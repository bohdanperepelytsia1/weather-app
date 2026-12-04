import { useId, useState, type ReactNode } from 'react';
import type { Coordinates } from '../../api/types';
import { useNow } from '../../app/useNow';
import { useWideScreen } from '../../app/useWideScreen';
import { skyOf } from '../../domain/sky';
import { formatMoment, nowInTimeZone } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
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

interface WeatherPanelProps {
  coordinates: Coordinates;
  /** The city's name and region: they open the block with the current weather and its sky. */
  header?: ReactNode;
}

/**
 * Current weather and the daily forecast for one place.
 *
 * Data comes first: a failed background refresh must not hide a forecast that is already on
 * screen. Only when there is no data at all does an error replace the content.
 */
export function WeatherPanel({ coordinates, header }: WeatherPanelProps) {
  const { settings } = useSettings();
  const query = useForecast(coordinates, settings);
  const now = useNow();
  const isWide = useWideScreen();
  const hourlyId = useId();
  // The forecast day whose hours are open. Not in the URL: it is a glance, not a place.
  const [chosenDate, setChosenDate] = useState<string>();
  const retry = () => void query.refetch();

  if (query.data === undefined) {
    return (
      <div className={styles.panel}>
        {/* No weather yet, so no sky: the plain card. */}
        <div className={styles.hero}>{header}</div>
        <div className={styles.pending}>
          {query.isError ? (
            <ErrorState
              title={t.forecast.errorTitle}
              error={query.error}
              onRetry={retry}
              isRetrying={query.isFetching}
            />
          ) : (
            <Skeleton label={t.forecast.loading} rows={settings.days} />
          )}
        </div>
      </div>
    );
  }

  const { forecast, options } = query.data;
  // Numbers of the previous units or days while the new answer loads: dimmed, still readable.
  const isUpdating = query.isPlaceholderData;
  // The city's clock, not the device's: Tokyo shows another hour than Kyiv.
  const cityNow = nowInTimeZone(forecast.timezone, now);
  // A day that is no longer in the forecast (fewer days chosen, the day has passed) is not open.
  const selectedDate = forecast.daily.some((day) => day.date === chosenDate)
    ? chosenDate
    : undefined;
  const toggleDay = (date: string) => setChosenDate(date === selectedDate ? undefined : date);
  const sky = skyOf(weatherIcon(forecast.current.weatherCode, forecast.current.isDay));
  return (
    <div
      className={isUpdating ? `${styles.panel} ${styles.updating}` : styles.panel}
      aria-busy={isUpdating}
    >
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
      {/* The sky of the weather now, behind the city and its current weather (decorative: the
          weather is written out in the card). */}
      <div className={styles.hero} data-sky={sky ?? undefined}>
        {header}
        <p className={styles.localTime}>
          {formatMessage(t.forecast.localTime, { time: cityNow.time })}
        </p>
        <CurrentWeather
          current={forecast.current}
          units={options}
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
          temperatureUnit={options.temperatureUnit}
          selectedDate={selectedDate}
          onSelect={toggleDay}
          hoursElsewhere={isWide ? hourlyId : undefined}
        />
      </div>
    </div>
  );
}
