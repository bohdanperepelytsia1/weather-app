import { isKnownWeatherCode } from '../domain/weatherCodes';
import { t } from '.';

/** "Мінлива хмарність" for a WMO code; a neutral text for null or undocumented codes. */
export function describeWeather(code: number | null): string {
  return isKnownWeatherCode(code) ? t.weather.codes[code] : t.weather.unknown;
}
