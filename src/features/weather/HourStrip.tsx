import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HourlyForecast } from '../../api/types';
import { currentHourStart, formatLocalTime, type LocalDateTime } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { describeWeather } from '../../i18n/weather';
import { ChangingValue } from '../../ui/ChangingValue';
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
// An arrow scrolls by most of the visible width: the last hours stay in view as a cue.
const ARROW_SCROLL_SHARE = 0.8;
// Sub-pixel scroll positions: "at the end" with half a pixel to go is at the end.
const EDGE_TOLERANCE_PX = 1;

/**
 * Hours as a strip that scrolls sideways: by touch, trackpad, keyboard (the strip is
 * focusable), and with a mouse by the arrows on its edges. The edges fade where more hours are
 * hidden, so the strip shows it scrolls without a system scrollbar.
 */
export function HourStrip({ hours, cityNow, labelledBy, dayLabels = false }: HourStripProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const nowHour = currentHourStart(cityNow);
  const nowIndex = hours.findIndex((hour) => hour.time === nowHour);
  // Which hours are shown, as a value: the array itself is new on every render.
  const shown = `${hours[0]?.time ?? ''}/${hours.length}`;

  const measure = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const { scrollLeft, clientWidth, scrollWidth } = scroller;
    setEdges({
      start: scrollLeft <= EDGE_TOLERANCE_PX,
      end: scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE_PX,
    });
  }, []);

  // Today's hours open at the current hour; the earlier ones are a scroll to the left.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const item = nowIndex > 0 ? scroller?.querySelectorAll('li')[nowIndex] : undefined;
    if (scroller && item) scroller.scrollLeft = item.offsetLeft;
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [shown, nowIndex, measure]);

  const scrollByPage = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollBy({
      left: direction * scroller.clientWidth * ARROW_SCROLL_SHARE,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className={styles.strip}>
      {/* Focusable, so the strip can be scrolled with the keyboard: its items are not. */}
      <div
        ref={scrollerRef}
        className={styles.scroller}
        role="region"
        aria-labelledby={labelledBy}
        tabIndex={0}
        onScroll={measure}
        data-at-start={edges.start || undefined}
        data-at-end={edges.end || undefined}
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
                <span className={styles.temperature}>
                  <ChangingValue value={formatTemperature(hour.temperature)} />
                </span>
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
      {/* For a mouse only (CSS shows them on fine pointers): the keyboard scrolls the strip
          itself, so the arrows stay out of the tab order and of the reading order. */}
      <button
        type="button"
        className={`${styles.arrow} ${styles.previous}`}
        hidden={edges.start}
        tabIndex={-1}
        aria-hidden="true"
        title={t.forecast.earlierHours}
        onClick={() => scrollByPage(-1)}
      >
        <ChevronLeft className={styles.arrowIcon} aria-hidden focusable={false} />
      </button>
      <button
        type="button"
        className={`${styles.arrow} ${styles.next}`}
        hidden={edges.end}
        tabIndex={-1}
        aria-hidden="true"
        title={t.forecast.laterHours}
        onClick={() => scrollByPage(1)}
      >
        <ChevronRight className={styles.arrowIcon} aria-hidden focusable={false} />
      </button>
    </div>
  );
}
