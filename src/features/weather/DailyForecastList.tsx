import { useId, type CSSProperties } from 'react';
import { ChevronDown, Umbrella } from 'lucide-react';
import type { DailyForecast, HourlyForecast } from '../../api/types';
import { formatDayMonth, hoursOfDay, type LocalDateTime } from '../../domain/time';
import { temperatureRanges, type RangeBar } from '../../domain/temperatureRange';
import { temperatureTone, type TemperatureUnit } from '../../domain/temperatureTone';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatCount, formatMessage } from '../../i18n/format';
import { describeWeather } from '../../i18n/weather';
import { ChangingValue } from '../../ui/ChangingValue';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatDayLabel } from '../forecast/dayLabel';
import { formatPercent, formatTemperature } from './format';
import { HourStrip } from './HourStrip';
import styles from './DailyForecastList.module.css';

interface DailyForecastListProps {
  days: readonly DailyForecast[];
  hours: readonly HourlyForecast[];
  /** The city's clock: "Сьогодні" / "Завтра", and "Зараз" in today's hours. */
  cityNow: LocalDateTime;
  temperatureUnit: TemperatureUnit;
  /** The chosen day, "YYYY-MM-DD"; a second press on it clears the choice. */
  selectedDate: string | undefined;
  onSelect: (date: string) => void;
  /**
   * Where the chosen day's hours go. Wide screens: the hourly section in the left column (its
   * id). Otherwise the day opens right in the list.
   */
  hoursElsewhere: string | undefined;
}

/**
 * One compact row per day: day, icon, min — range bar — max, and one short line below.
 * Sunrise and sunset are not repeated per day (they change by a minute); today's are shown in
 * the current weather card. A row is a button: it shows that day's hours (already in the
 * response, no new request).
 */
export function DailyForecastList({
  days,
  hours,
  cityNow,
  temperatureUnit,
  selectedDate,
  onSelect,
  hoursElsewhere,
}: DailyForecastListProps) {
  const headingId = useId();
  const baseId = useId();
  const ranges = temperatureRanges(days);
  const cityToday = cityNow.date;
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
          {days.map((day, index) => {
            const selected = day.date === selectedDate;
            const inline = hoursElsewhere === undefined;
            const panelId = `${baseId}-${day.date}`;
            const dayLabel = formatDayLabel(day.date, cityToday);
            return (
              <li
                key={day.date}
                // One after another as they appear (CSSOM, allowed by the CSP).
                style={{ '--row-index': index } as CSSProperties}
                className={selected ? `${styles.day} ${styles.selected}` : styles.day}
              >
                <button
                  type="button"
                  className={styles.row}
                  // Phone: the day opens in place (a disclosure). Desktop: it picks which day
                  // the hourly section shows (a toggle).
                  aria-expanded={inline ? selected : undefined}
                  aria-pressed={inline ? undefined : selected}
                  aria-controls={inline ? (selected ? panelId : undefined) : hoursElsewhere}
                  onClick={() => onSelect(day.date)}
                >
                  <span className={styles.dayLabel}>{dayLabel}</span>
                  <WeatherIcon icon={weatherIcon(day.weatherCode)} size="md" />
                  <span className={styles.temperatures}>
                    <span className={styles.min}>
                      <span className="visually-hidden">{t.forecast.minTemperature} </span>
                      <ChangingValue value={formatTemperature(day.temperatureMin)} />
                    </span>
                    <Range
                      bar={ranges[index]}
                      min={day.temperatureMin}
                      max={day.temperatureMax}
                      unit={temperatureUnit}
                    />
                    <span className={styles.max}>
                      <span className="visually-hidden">, {t.forecast.maxTemperature} </span>
                      <ChangingValue value={formatTemperature(day.temperatureMax)} />
                    </span>
                  </span>
                  <span className={styles.metaRow}>
                    <span className={styles.meta}>
                      <span>{formatDayMonth(day.date, t.locale)}</span>
                      <span aria-hidden> · </span>
                      <span className={styles.description}>{describeWeather(day.weatherCode)}</span>
                      {day.precipitationProbabilityMax !== null && (
                        <>
                          <span aria-hidden> · </span>
                          <span className={styles.chance}>
                            <Umbrella className={styles.metaIcon} aria-hidden focusable={false} />
                            <span className="visually-hidden">
                              {t.forecast.precipitationChance}{' '}
                            </span>
                            {formatPercent(day.precipitationProbabilityMax)}
                          </span>
                        </>
                      )}
                    </span>
                    {inline && (
                      <ChevronDown className={styles.chevron} aria-hidden focusable={false} />
                    )}
                  </span>
                </button>
                {inline && selected && (
                  <DayHours
                    id={panelId}
                    title={formatMessage(t.forecast.dayHours, {
                      day: dayLabel,
                      date: formatDayMonth(day.date, t.locale),
                    })}
                    hours={hoursOfDay(hours, day.date)}
                    cityNow={cityNow}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

interface DayHoursProps {
  id: string;
  title: string;
  hours: readonly HourlyForecast[];
  cityNow: LocalDateTime;
}

/** A day opened in the list (phones): its hours right under its row. */
function DayHours({ id, title, hours, cityNow }: DayHoursProps) {
  const headingId = useId();
  return (
    <div id={id} className={styles.dayHours}>
      <div className={styles.dayHoursInner}>
        <h4 id={headingId} className="visually-hidden">
          {title}
        </h4>
        {hours.length === 0 ? (
          <p className={styles.noHours}>{t.forecast.noHours}</p>
        ) : (
          <HourStrip hours={hours} cityNow={cityNow} labelledBy={headingId} />
        )}
      </div>
    </div>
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
