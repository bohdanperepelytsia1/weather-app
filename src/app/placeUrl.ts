import type { City } from '../api/types';
import { roundCoordinate, toPlace, type Place } from '../domain/place';

/**
 * The chosen place lives in the URL: a link can be shared or bookmarked and Back works.
 * `?lat=50.4547&lon=30.5238&name=Київ&region=Місто Київ, Україна`
 *
 * `region` is part of the link on purpose: there are three "Київ" in the geocoder, and a shared
 * link must say which one it is without another search.
 */
export function placeFromCity(city: City, region: string): Place {
  return {
    name: city.name,
    region,
    latitude: roundCoordinate(city.latitude),
    longitude: roundCoordinate(city.longitude),
  };
}

/** The place in `search`, or undefined when the link has none or it is broken. */
export function readPlace(search: string): Place | undefined {
  const params = new URLSearchParams(search);
  return toPlace({
    name: params.get('name'),
    region: params.get('region'),
    latitude: params.get('lat'),
    longitude: params.get('lon'),
  });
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
