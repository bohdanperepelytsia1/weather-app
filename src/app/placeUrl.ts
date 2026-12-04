import type { City } from '../api/types';

/**
 * The chosen place lives in the URL: a link can be shared or bookmarked and Back works.
 * `?lat=50.4547&lon=30.5238&name=Київ&region=Місто Київ, Україна`
 *
 * `region` is part of the link on purpose: there are three "Київ" in the geocoder, and a shared
 * link must say which one it is without another search.
 */
export interface Place {
  name: string;
  /** "Миколаївська область, Україна"; empty when unknown. */
  region: string;
  latitude: number;
  longitude: number;
}

/** ~11 m: more digits only make the link longer and split the forecast cache. */
const URL_COORDINATE_DIGITS = 4;
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;
/** Hand-edited links: keep the heading sane. Real names are far shorter. */
const MAX_TEXT_LENGTH = 200;

function roundCoordinate(value: number): number {
  return Number(value.toFixed(URL_COORDINATE_DIGITS));
}

export function placeFromCity(city: City, region: string): Place {
  return {
    name: city.name,
    region,
    latitude: roundCoordinate(city.latitude),
    longitude: roundCoordinate(city.longitude),
  };
}

function readCoordinate(params: URLSearchParams, key: string, max: number): number | undefined {
  const text = params.get(key);
  if (text === null || text.trim() === '') return undefined;
  const value = Number(text);
  return Number.isFinite(value) && Math.abs(value) <= max ? roundCoordinate(value) : undefined;
}

function readText(params: URLSearchParams, key: string): string {
  return (params.get(key) ?? '').trim().slice(0, MAX_TEXT_LENGTH);
}

/** The place in `search`, or undefined when the link has none or it is broken. */
export function readPlace(search: string): Place | undefined {
  const params = new URLSearchParams(search);
  const latitude = readCoordinate(params, 'lat', MAX_LATITUDE);
  const longitude = readCoordinate(params, 'lon', MAX_LONGITUDE);
  const name = readText(params, 'name');
  if (latitude === undefined || longitude === undefined || name === '') return undefined;
  return { name, region: readText(params, 'region'), latitude, longitude };
}

export function placeSearch(place: Place): string {
  const params = new URLSearchParams({
    lat: String(place.latitude),
    lon: String(place.longitude),
    name: place.name,
  });
  if (place.region !== '') params.set('region', place.region);
  return `?${params.toString()}`;
}
