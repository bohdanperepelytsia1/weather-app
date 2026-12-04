import { useId } from 'react';
import type {
  CurrentWeather as CurrentWeatherData,
  Daylight,
  ForecastOptions,
} from '../../api/types';
import { formatDayMonth, formatLocalTime, parseLocalDateTime } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { describeWeather } from '../../i18n/weather';
import { ChangingValue } from '../../ui/ChangingValue';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatPercent, formatPrecipitation, formatTemperature, formatWind } from './format';
import styles from './CurrentWeather.module.css';

interface CurrentWeatherProps {
  current: CurrentWeatherData;
  /** The city's date today: saved data from another day says its date too. */
  cityToday: string;
  /** Today's sun in the city; the forecast rows no longer repeat it every day. */
  daylight: Daylight;
  /** The units the data came in: the ones it was requested with. */
  units: Pick<ForecastOptions, 'windSpeedUnit' | 'precipitationUnit'>;
}

export function CurrentWeather({ current, cityToday, daylight, units }: CurrentWeatherProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {t.forecast.now}
      </h3>
      <div className={styles.card}>
        <div className={styles.main}>
          {/* Drifts a little, like weather does; still with prefers-reduced-motion. */}
          <span className={styles.drift}>
            <WeatherIcon icon={weatherIcon(current.weatherCode, current.isDay)} size="lg" />
          </span>
          <p className={styles.temperature}>
            <ChangingValue value={formatTemperature(current.temperature)} />
          </p>
          <div className={styles.summary}>
            <p className={styles.description}>{describeWeather(current.weatherCode)}</p>
            {current.apparentTemperature !== null && (
              <p className={styles.feelsLike}>
                <ChangingValue
                  value={formatMessage(t.forecast.feelsLike, {
                    value: formatTemperature(current.apparentTemperature),
                  })}
                />
              </p>
            )}
          </div>
        </div>
        <dl className={styles.details}>
          <div>
            <dt>{t.forecast.humidity}</dt>
            <dd>{formatPercent(current.relativeHumidity)}</dd>
          </div>
          <div>
            <dt>{t.forecast.wind}</dt>
            <dd>
              <ChangingValue
                value={formatWind(current.windSpeed, current.windDirection, units.windSpeedUnit)}
              />
            </dd>
          </div>
          <div>
            <dt>{t.forecast.precipitation}</dt>
            <dd>
              <ChangingValue
                value={formatPrecipitation(current.precipitation, units.precipitationUnit)}
              />
            </dd>
          </div>
          {daylight.kind !== 'unknown' && (
            <div>
              <dt>{t.forecast.daylight}</dt>
              <dd>{formatDaylight(daylight)}</dd>
            </div>
          )}
        </dl>
        <p className={styles.asOf}>{formatAsOf(current.time, cityToday)}</p>
      </div>
    </section>
  );
}

function formatAsOf(time: string, cityToday: string): string {
  const { date } = parseLocalDateTime(time);
  return date === cityToday
    ? formatMessage(t.forecast.asOf, { time: formatLocalTime(time) })
    : formatMessage(t.forecast.asOfDay, {
        date: formatDayMonth(date, t.locale),
        time: formatLocalTime(time),
      });
}

function formatDaylight(daylight: Exclude<Daylight, { kind: 'unknown' }>): string {
  switch (daylight.kind) {
    case 'normal':
      return formatMessage(t.forecast.daylightRange, {
        sunrise: formatLocalTime(daylight.sunrise),
        sunset: formatLocalTime(daylight.sunset),
      });
    case 'polarNight':
      return t.forecast.polarNight;
    case 'polarDay':
      return t.forecast.polarDay;
  }
}
