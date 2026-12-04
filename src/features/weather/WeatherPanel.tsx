import { useId, useState, type ReactNode } from 'react';
import { config } from '../../config';
import type { Coordinates } from '../../api/types';
import { useNow } from '../../app/useNow';
import { useWideScreen } from '../../app/useWideScreen';
import { skyOf } from '../../domain/sky';
import { formatMoment, nowInTimeZone } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { DataFreshness } from '../../ui/DataFreshness';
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
  // No weather to show: no sky, the plain card with the city, and the reason beside it.
  const pending = (content: ReactNode) => (
    <div className={styles.panel}>
      <div className={styles.hero}>{header}</div>
      <div className={styles.pending}>{content}</div>
    </div>
  );
  const loading = <Skeleton label={t.forecast.loading} rows={settings.days} />;

  if (query.data === undefined) {
    return pending(
      query.isError ? (
        <ErrorState
          title={t.forecast.errorTitle}
          error={query.error}
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      ) : (
        loading
      ),
    );
  }

  const { forecast, options, receivedAt } = query.data;
  // The city's clock, not the device's: Tokyo shows another hour than Kyiv.
  const cityNow = nowInTimeZone(forecast.timezone, now);
  // A forecast saved on an earlier day starts with days that have passed in the city. Shown,
  // yesterday would read as a plain weekday, as if it were still ahead.
  const days = forecast.daily.filter((day) => day.date >= cityNow.date);
  if (days.length === 0) {
    return pending(
      query.isFetching ? (
        loading
      ) : (
        <ErrorState
          title={t.forecast.outdatedTitle}
          message={t.forecast.outdated}
          error={query.error}
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      ),
    );
  }

  // Numbers of the previous units or days while the new answer loads: dimmed, still readable.
  const isUpdating = query.isPlaceholderData;
  const receivedMoment = formatMoment(receivedAt, forecast.timezone, t.locale);
  // Not a fresh answer (saved on an earlier visit, or the network is gone): say how old.
  const isOld = now - receivedAt > config.query.staleTimeMs;
  // A day that is no longer in the forecast (fewer days chosen, the day has passed) is not open.
  const selectedDate = days.some((day) => day.date === chosenDate) ? chosenDate : undefined;
  const toggleDay = (date: string) => setChosenDate(date === selectedDate ? undefined : date);
  const sky = skyOf(weatherIcon(forecast.current.weatherCode, forecast.current.isDay));
  return (
    <div
      className={isUpdating ? `${styles.panel} ${styles.updating}` : styles.panel}
      aria-busy={isUpdating}
    >
      {/* Always present, so the notice is announced when it appears. */}
      <div className={styles.notice} role="status">
        {query.isError ? (
          <RefreshNotice
            message={formatMessage(t.forecast.refreshFailed, { moment: receivedMoment })}
            onRetry={retry}
            isRetrying={query.isFetching}
          />
        ) : (
          isOld && (
            <DataFreshness
              message={formatMessage(t.forecast.savedAt, { moment: receivedMoment })}
            />
          )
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
          cityToday={cityNow.date}
          units={options}
          daylight={days.find((day) => day.date === cityNow.date)?.daylight ?? UNKNOWN_DAYLIGHT}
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
          days={days}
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
