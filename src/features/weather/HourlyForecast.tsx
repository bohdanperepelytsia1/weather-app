import { useId } from 'react';
import type { HourlyForecast as HourlyForecastData } from '../../api/types';
import { formatLocalTime, type LocalDateTime, upcomingHours } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatCount } from '../../i18n/format';
import { describeWeather } from '../../i18n/weather';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatDayLabel } from '../forecast/dayLabel';
import { formatPercent, formatTemperature } from './format';
import styles from './HourlyForecast.module.css';

interface HourlyForecastProps {
  hours: readonly HourlyForecastData[];
  cityNow: LocalDateTime;
  count: number;
}

const MIDNIGHT = 'T00:00';

/**
 * The next hours in the city, as a strip that scrolls sideways: when the snow starts, how
 * cold the night gets. Nothing is shown when the data has no hours ahead (e.g. old data).
 */
export function HourlyForecast({ hours, cityNow, count }: HourlyForecastProps) {
  const headingId = useId();
  const next = upcomingHours(hours, cityNow, count);
  if (next.length === 0) return null;

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {formatCount(next.length, t.forecast.hourlyTitle)}
      </h3>
      {/* Focusable, so the strip can be scrolled with the keyboard: its items are not. */}
      <div className={styles.scroller} role="region" aria-labelledby={headingId} tabIndex={0}>
        <ol className={styles.hours}>
          {next.map((hour, index) => {
            const date = hour.time.slice(0, hour.time.indexOf('T'));
            return (
              <li key={hour.time} className={styles.hour}>
                {/* The first hour of a new day says which day it is. */}
                <span className={styles.day}>
                  {hour.time.endsWith(MIDNIGHT) ? formatDayLabel(date, cityNow.date) : ''}
                </span>
                <span className={styles.time}>
                  {index === 0 ? t.forecast.nowShort : formatLocalTime(hour.time)}
                </span>
                <WeatherIcon icon={weatherIcon(hour.weatherCode, hour.isDay ?? true)} size="md" />
                <span className="visually-hidden">, {describeWeather(hour.weatherCode)}, </span>
                <span className={styles.temperature}>{formatTemperature(hour.temperature)}</span>
                <span className={styles.chance}>
                  {hour.precipitationProbability !== null && (
                    <>
                      <span className="visually-hidden">, {t.forecast.precipitationChance} </span>
                      {formatPercent(hour.precipitationProbability)}
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
