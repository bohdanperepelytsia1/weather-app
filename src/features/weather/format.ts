import { config } from '../../config';
import { compassPoint } from '../../domain/wind';
import { t } from '../../i18n';

const MINUS_SIGN = '−';
const NO_BREAK_SPACE = ' ';
const PERCENT_MAX = 100;
const PRECIPITATION_FRACTION_DIGITS = 1;

const percentFormat = new Intl.NumberFormat(t.locale, { style: 'percent' });
const precipitationFormat = new Intl.NumberFormat(t.locale, {
  maximumFractionDigits: PRECIPITATION_FRACTION_DIGITS,
});

/** "−3°": rounded, with a real minus sign; never "−0°". Null (no data) → "—". */
export function formatTemperature(value: number | null): string {
  if (value === null) return t.forecast.noValue;
  // Math.round(-0.4) is -0, and -0 < 0 is false: no "−0°" without a special case.
  const rounded = Math.round(value);
  return `${rounded < 0 ? MINUS_SIGN : ''}${Math.abs(rounded)}°`;
}

/** "92 %" for 92 (Open-Meteo sends percentages as 0–100). */
export function formatPercent(value: number | null): string {
  return value === null ? t.forecast.noValue : percentFormat.format(value / PERCENT_MAX);
}

/** "12 км/год" in the unit from config. */
export function formatWindSpeed(value: number | null): string {
  if (value === null) return t.forecast.noValue;
  return `${Math.round(value)}${NO_BREAK_SPACE}${t.units.windSpeed[config.forecast.units.windSpeed]}`;
}

/** "12 км/год, північно-західний"; the direction is omitted when unknown. */
export function formatWind(speed: number | null, direction: number | null): string {
  const text = formatWindSpeed(speed);
  if (speed === null || direction === null) return text;
  return `${text}, ${t.forecast.windFrom[compassPoint(direction)]}`;
}

/** "0,5 мм" in the unit from config. */
export function formatPrecipitation(value: number | null): string {
  if (value === null) return t.forecast.noValue;
  const unit = t.units.precipitation[config.forecast.units.precipitation];
  return `${precipitationFormat.format(value)}${NO_BREAK_SPACE}${unit}`;
}
