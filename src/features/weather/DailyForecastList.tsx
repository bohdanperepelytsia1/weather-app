import { useId } from 'react';
import { Sunrise, Sunset, Umbrella } from 'lucide-react';
import type { DailyForecast, Daylight } from '../../api/types';
import { formatDayMonth, formatLocalTime } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatCount } from '../../i18n/format';
import { describeWeather } from '../../i18n/weather';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatDayLabel } from '../forecast/dayLabel';
import { formatPercent, formatTemperature } from './format';
import styles from './DailyForecastList.module.css';

interface DailyForecastListProps {
  days: readonly DailyForecast[];
  /** "YYYY-MM-DD" in the city, for "Сьогодні" / "Завтра". */
  cityToday: string;
}

export function DailyForecastList({ days, cityToday }: DailyForecastListProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {formatCount(days.length, t.forecast.title)}
      </h3>
      <ol className={styles.days}>
        {days.map((day) => (
          <li key={day.date} className={styles.day}>
            <p className={styles.date}>
              <span className={styles.dayLabel}>{formatDayLabel(day.date, cityToday)}</span>
              <span className={styles.dayMonth}>{formatDayMonth(day.date, t.locale)}</span>
            </p>
            <WeatherIcon icon={weatherIcon(day.weatherCode)} size="md" />
            <p className={styles.temperatures}>
              <span className="visually-hidden">{t.forecast.maxTemperature} </span>
              <span className={styles.max}>{formatTemperature(day.temperatureMax)}</span>
              <span className="visually-hidden">, {t.forecast.minTemperature} </span>
              <span className={styles.min}>{formatTemperature(day.temperatureMin)}</span>
            </p>
            <p className={styles.meta}>
              <span>{describeWeather(day.weatherCode)}</span>
              {day.precipitationProbabilityMax !== null && (
                <span className={styles.metaItem}>
                  <Umbrella className={styles.metaIcon} aria-hidden focusable={false} />
                  <span className="visually-hidden">{t.forecast.precipitationChance} </span>
                  {formatPercent(day.precipitationProbabilityMax)}
                </span>
              )}
              <DaylightText daylight={day.daylight} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DaylightText({ daylight }: { daylight: Daylight }) {
  switch (daylight.kind) {
    case 'normal':
      return (
        <>
          <span className={styles.metaItem}>
            <Sunrise className={styles.metaIcon} aria-hidden focusable={false} />
            <span className="visually-hidden">{t.forecast.sunrise} </span>
            {formatLocalTime(daylight.sunrise)}
          </span>
          <span className={styles.metaItem}>
            <Sunset className={styles.metaIcon} aria-hidden focusable={false} />
            <span className="visually-hidden">{t.forecast.sunset} </span>
            {formatLocalTime(daylight.sunset)}
          </span>
        </>
      );
    case 'polarNight':
      return <span>{t.forecast.polarNight}</span>;
    case 'polarDay':
      return <span>{t.forecast.polarDay}</span>;
    case 'unknown':
      return null;
  }
}
