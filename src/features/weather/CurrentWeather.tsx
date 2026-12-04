import { useId } from 'react';
import type { CurrentWeather as CurrentWeatherData } from '../../api/types';
import { formatLocalTime } from '../../domain/time';
import { weatherIcon } from '../../domain/weatherCodes';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { describeWeather } from '../../i18n/weather';
import { WeatherIcon } from '../../ui/WeatherIcon';
import { formatPercent, formatPrecipitation, formatTemperature, formatWind } from './format';
import styles from './CurrentWeather.module.css';

export function CurrentWeather({ current }: { current: CurrentWeatherData }) {
  const headingId = useId();
  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        {t.forecast.now}
      </h3>
      <div className={styles.main}>
        <WeatherIcon icon={weatherIcon(current.weatherCode, current.isDay)} size="lg" />
        <p className={styles.temperature}>{formatTemperature(current.temperature)}</p>
        <div className={styles.summary}>
          <p className={styles.description}>{describeWeather(current.weatherCode)}</p>
          {current.apparentTemperature !== null && (
            <p className={styles.feelsLike}>
              {formatMessage(t.forecast.feelsLike, {
                value: formatTemperature(current.apparentTemperature),
              })}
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
          <dd>{formatWind(current.windSpeed, current.windDirection)}</dd>
        </div>
        <div>
          <dt>{t.forecast.precipitation}</dt>
          <dd>{formatPrecipitation(current.precipitation)}</dd>
        </div>
      </dl>
      <p className={styles.asOf}>
        {formatMessage(t.forecast.asOf, { time: formatLocalTime(current.time) })}
      </p>
    </section>
  );
}
