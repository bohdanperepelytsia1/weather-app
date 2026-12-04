import { useEffect, useRef } from 'react';
import type { HourlyForecast } from '../../api/types';
import { currentHourStart, formatLocalTime, type LocalDateTime } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { describeWeather } from '../../i18n/weather';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatDayLabel } from '../forecast/dayLabel';
import { formatPercent, formatTemperature } from './format';
import styles from './HourStrip.module.css';

interface HourStripProps {
  hours: readonly HourlyForecast[];
  cityNow: LocalDateTime;
  /** Id of the heading that names the strip. */
  labelledBy: string;
  /** Label the first hour of each new day ("Завтра" at 00:00): for strips across days. */
  dayLabels?: boolean;
}

const MIDNIGHT = 'T00:00';

/** Hours as a strip that scrolls sideways: by touch, trackpad, keyboard (it is focusable). */
export function HourStrip({ hours, cityNow, labelledBy, dayLabels = false }: HourStripProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const nowHour = currentHourStart(cityNow);
  const nowIndex = hours.findIndex((hour) => hour.time === nowHour);
  // Which hours are shown, as a value: the array itself is new on every render.
  const shown = `${hours[0]?.time ?? ''}/${hours.length}`;

  // Today's hours open at the current hour; the earlier ones are a scroll to the left.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const item = nowIndex > 0 ? scroller?.querySelectorAll('li')[nowIndex] : undefined;
    if (scroller && item) scroller.scrollLeft = item.offsetLeft;
  }, [shown, nowIndex]);

  return (
    <div className={styles.strip}>
      {/* Focusable, so the strip can be scrolled with the keyboard: its items are not. */}
      <div
        ref={scrollerRef}
        className={styles.scroller}
        role="region"
        aria-labelledby={labelledBy}
        tabIndex={0}
      >
        <ol className={styles.hours}>
          {hours.map((hour, index) => {
            const date = hour.time.slice(0, hour.time.indexOf('T'));
            return (
              <li key={hour.time} className={styles.hour}>
                {dayLabels && (
                  // Reserved on every hour, so the times stay in one line under a day label.
                  <span className={styles.day}>
                    {hour.time.endsWith(MIDNIGHT) ? formatDayLabel(date, cityNow.date) : ''}
                  </span>
                )}
                <span className={index === nowIndex ? styles.now : styles.time}>
                  {index === nowIndex ? t.forecast.nowShort : formatLocalTime(hour.time)}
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
    </div>
  );
}
