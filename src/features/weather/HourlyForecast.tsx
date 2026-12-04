import { useId, useRef } from 'react';
import type { HourlyForecast as HourlyForecastData } from '../../api/types';
import { formatDayMonth, hoursOfDay, type LocalDateTime, upcomingHours } from '../../domain/time';
import { t } from '../../i18n';
import { formatCount, formatMessage } from '../../i18n/format';
import { formatDayLabel } from '../forecast/dayLabel';
import { HourStrip } from './HourStrip';
import styles from './HourlyForecast.module.css';

interface HourlyForecastProps {
  id?: string;
  hours: readonly HourlyForecastData[];
  cityNow: LocalDateTime;
  count: number;
  /** A day chosen in the forecast ("YYYY-MM-DD"): its hours instead of the next ones. */
  selectedDate?: string | undefined;
  onShowUpcoming?: () => void;
}

/**
 * The next hours in the city (when the snow starts, how cold the night gets), or the hours of
 * the day chosen in the forecast. Nothing is shown when there are no hours ahead (old data).
 */
export function HourlyForecast({
  id,
  hours,
  cityNow,
  count,
  selectedDate,
  onShowUpcoming,
}: HourlyForecastProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shown =
    selectedDate === undefined
      ? upcomingHours(hours, cityNow, count)
      : hoursOfDay(hours, selectedDate);
  if (selectedDate === undefined && shown.length === 0) return null;

  return (
    <section id={id} aria-labelledby={headingId}>
      <div className={styles.header}>
        {/* Focus lands here after "Найближчі години": the button itself goes away. */}
        <h3 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
          {selectedDate === undefined
            ? formatCount(shown.length, t.forecast.hourlyTitle)
            : formatMessage(t.forecast.dayHours, {
                day: formatDayLabel(selectedDate, cityNow.date),
                date: formatDayMonth(selectedDate, t.locale),
              })}
        </h3>
        {selectedDate !== undefined && onShowUpcoming && (
          <button
            type="button"
            className={styles.back}
            onClick={() => {
              onShowUpcoming();
              headingRef.current?.focus();
            }}
          >
            {t.forecast.showUpcoming}
          </button>
        )}
      </div>
      {shown.length === 0 ? (
        <p className={styles.empty}>{t.forecast.noHours}</p>
      ) : (
        <HourStrip
          key={selectedDate ?? 'upcoming'}
          hours={shown}
          cityNow={cityNow}
          labelledBy={headingId}
          dayLabels={selectedDate === undefined}
        />
      )}
    </section>
  );
}
