import type { ForecastOptions } from '../../api/types';
import { compassPoint } from '../../domain/wind';
import { t } from '../../i18n';

type WindSpeedUnit = ForecastOptions['windSpeedUnit'];
type PrecipitationUnit = ForecastOptions['precipitationUnit'];

const MINUS_SIGN = '−';
const NO_BREAK_SPACE = ' ';
const PERCENT_MAX = 100;
// A tenth of a millimetre is the smallest amount worth showing; in inches that is 0.004, so
// inches keep one more digit ("0,04 дюйм.", not "0 дюйм.").
const PRECIPITATION_FRACTION_DIGITS = { mm: 1, inch: 2 } satisfies Record<
  PrecipitationUnit,
  number
>;

const percentFormat = new Intl.NumberFormat(t.locale, { style: 'percent' });
const precipitationFormats = new Map<PrecipitationUnit, Intl.NumberFormat>();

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

/** "12 км/год": the value is already in `unit` (the API converts it). */
export function formatWindSpeed(value: number | null, unit: WindSpeedUnit): string {
  if (value === null) return t.forecast.noValue;
  return `${Math.round(value)}${NO_BREAK_SPACE}${t.units.windSpeed[unit]}`;
}

/** "12 км/год, північно-західний"; the direction is omitted when unknown. */
export function formatWind(
  speed: number | null,
  direction: number | null,
  unit: WindSpeedUnit,
): string {
  const text = formatWindSpeed(speed, unit);
  if (speed === null || direction === null) return text;
  return `${text}, ${t.forecast.windFrom[compassPoint(direction)]}`;
}

/** "0,5 мм": the value is already in `unit` (the API converts it). */
export function formatPrecipitation(value: number | null, unit: PrecipitationUnit): string {
  if (value === null) return t.forecast.noValue;
  let format = precipitationFormats.get(unit);
  if (!format) {
    format = new Intl.NumberFormat(t.locale, {
      maximumFractionDigits: PRECIPITATION_FRACTION_DIGITS[unit],
    });
    precipitationFormats.set(unit, format);
  }
  return `${format.format(value)}${NO_BREAK_SPACE}${t.units.precipitation[unit]}`;
}
