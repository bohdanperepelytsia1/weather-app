/**
 * A chosen place, as it lives in the URL and in favorites.
 * `region` ("Миколаївська область, Україна") tells apart places with the same name.
 */
export interface Place {
  name: string;
  /** Empty when unknown. */
  region: string;
  latitude: number;
  longitude: number;
}

/** ~11 m: more digits only make links longer and split the forecast cache. */
const COORDINATE_DIGITS = 4;
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;
/** Hand-edited links or storage: keep the heading sane. Real names are far shorter. */
const MAX_TEXT_LENGTH = 200;

export function roundCoordinate(value: number): number {
  return Number(value.toFixed(COORDINATE_DIGITS));
}

function toCoordinate(value: unknown, max: number): number | undefined {
  if (typeof value === 'string' && value.trim() === '') return undefined; // Number('') is 0
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(number) && Math.abs(number) <= max ? roundCoordinate(number) : undefined;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, MAX_TEXT_LENGTH) : '';
}

/**
 * A valid Place from untrusted input (URL parameters, localStorage), or undefined.
 * Coordinates may be numbers or numeric strings; they come out rounded.
 */
export function toPlace(input: {
  name: unknown;
  region: unknown;
  latitude: unknown;
  longitude: unknown;
}): Place | undefined {
  const latitude = toCoordinate(input.latitude, MAX_LATITUDE);
  const longitude = toCoordinate(input.longitude, MAX_LONGITUDE);
  const name = toText(input.name);
  if (latitude === undefined || longitude === undefined || name === '') return undefined;
  return { name, region: toText(input.region), latitude, longitude };
}

/** Identity of a place: rounded coordinates, not the name (names repeat). */
export function placeKey(place: Place): string {
  return `${roundCoordinate(place.latitude)},${roundCoordinate(place.longitude)}`;
}

export function isSamePlace(a: Place, b: Place): boolean {
  return placeKey(a) === placeKey(b);
}
