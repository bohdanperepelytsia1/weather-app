import type { City } from '../api/types';

/**
 * Ids of places that the name, region and country alone cannot tell apart
 * (the geocoder returns e.g. two "Київське, Миколаївська область, Україна").
 * The UI shows coordinates for these.
 */
export function ambiguousCityIds(cities: readonly City[]): ReadonlySet<number> {
  const byLabel = new Map<string, number[]>();
  for (const city of cities) {
    const key = [city.name, city.admin1 ?? '', city.country ?? '']
      .join('\u0000')
      .toLocaleLowerCase();
    byLabel.set(key, [...(byLabel.get(key) ?? []), city.id]);
  }
  return new Set([...byLabel.values()].filter((ids) => ids.length > 1).flat());
}

/**
 * GeoNames "section of populated place": a district or quarter, not a place on its own
 * ("Київський район" in Kharkiv). Searching "Київ" returns four of them out of ten.
 */
const PART_OF_PLACE = 'PPLX';

/**
 * Places first, parts of places (districts, quarters) last. Nothing is removed: someone may
 * look for a district. Within each group the geocoder's order (by relevance and population)
 * is kept.
 */
export function rankCities(cities: readonly City[]): City[] {
  const isPart = (city: City) => city.featureCode === PART_OF_PLACE;
  return [...cities.filter((city) => !isPart(city)), ...cities.filter(isPart)];
}
