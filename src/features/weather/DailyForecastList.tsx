import { useId, type CSSProperties } from 'react';
import { Umbrella } from 'lucide-react';
import type { DailyForecast } from '../../api/types';
import { formatDayMonth } from '../../domain/time';
import { temperatureRanges, type RangeBar } from '../../domain/temperatureRange';
import { temperatureTone, type TemperatureUnit } from '../../domain/temperatureTone';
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
  temperatureUnit: TemperatureUnit;
}

/**
 * One compact row per day: day, icon, min — range bar — max, and one short line below.
 * Sunrise and sunset are not repeated per day (they change by a minute); today's are shown in
 * the current weather card.
 */
export function DailyForecastList({ days, cityToday, temperatureUnit }: DailyForecastListProps) {
  const headingId = useId();
  const ranges = temperatureRanges(days);
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {formatCount(days.length, t.forecast.title)}
      </h3>
      <div className={styles.card}>
        {/* Column captions for sighted users; screen readers hear "Мінімум …, Максимум …". */}
        <div className={styles.captions} aria-hidden>
          <span className={styles.captionPair}>
            <span className={styles.caption}>{t.forecast.minCaption}</span>
            <span className={styles.caption}>{t.forecast.maxCaption}</span>
          </span>
        </div>
        <ol className={styles.days}>
          {days.map((day, index) => (
            <li key={day.date} className={styles.day}>
              <p className={styles.dayLabel}>{formatDayLabel(day.date, cityToday)}</p>
              <WeatherIcon icon={weatherIcon(day.weatherCode)} size="md" />
              <p className={styles.temperatures}>
                <span className={styles.min}>
                  <span className="visually-hidden">{t.forecast.minTemperature} </span>
                  {formatTemperature(day.temperatureMin)}
                </span>
                <Range
                  bar={ranges[index]}
                  min={day.temperatureMin}
                  max={day.temperatureMax}
                  unit={temperatureUnit}
                />
                <span className={styles.max}>
                  <span className="visually-hidden">, {t.forecast.maxTemperature} </span>
                  {formatTemperature(day.temperatureMax)}
                </span>
              </p>
              <p className={styles.meta}>
                <span>{formatDayMonth(day.date, t.locale)}</span>
                <span aria-hidden> · </span>
                <span className={styles.description}>{describeWeather(day.weatherCode)}</span>
                {day.precipitationProbabilityMax !== null && (
                  <>
                    <span aria-hidden> · </span>
                    <span className={styles.chance}>
                      <Umbrella className={styles.metaIcon} aria-hidden focusable={false} />
                      <span className="visually-hidden">{t.forecast.precipitationChance} </span>
                      {formatPercent(day.precipitationProbabilityMax)}
                    </span>
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

interface RangeProps {
  bar: RangeBar | undefined;
  min: number | null;
  max: number | null;
  unit: TemperatureUnit;
}

/**
 * Decorative: the numbers on both sides are the information. Position is the day on the
 * week's scale; color runs from the minimum's tone to the maximum's (blue cold, orange warm).
 */
function Range({ bar, min, max, unit }: RangeProps) {
  if (!bar || min === null || max === null) return <span className={styles.track} aria-hidden />;
  // CSSOM (element.style), not a style attribute in markup: allowed by the CSP.
  const style = {
    insetInlineStart: `${bar.start}%`,
    inlineSize: `${bar.width}%`,
    '--range-from': `var(--color-temp-${temperatureTone(min, unit)})`,
    '--range-to': `var(--color-temp-${temperatureTone(max, unit)})`,
  } as CSSProperties;
  return (
    <span className={styles.track} aria-hidden>
      <span className={styles.fill} style={style} />
    </span>
  );
}
