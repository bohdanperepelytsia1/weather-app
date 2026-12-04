import type { City } from '../../api/types';
import { t } from '../../i18n';

/** "Миколаївська область, Україна" (parts the geocoder did not return are skipped). */
export function cityDetails(city: City): string {
  return [city.admin1, city.country].filter((part) => part !== undefined && part !== '').join(', ');
}

/** About 1 km: enough to tell apart places with the same name in the same region. */
const COORDINATE_FRACTION_DIGITS = 2;

const coordinateFormat = new Intl.NumberFormat(t.locale, {
  minimumFractionDigits: COORDINATE_FRACTION_DIGITS,
  maximumFractionDigits: COORDINATE_FRACTION_DIGITS,
});

/** "47,34° пн. ш., 32,62° сх. д." */
export function formatCoordinates(latitude: number, longitude: number): string {
  const lat = `${coordinateFormat.format(Math.abs(latitude))}° ${latitude < 0 ? t.geo.south : t.geo.north}`;
  const lon = `${coordinateFormat.format(Math.abs(longitude))}° ${longitude < 0 ? t.geo.west : t.geo.east}`;
  return `${lat}, ${lon}`;
}
