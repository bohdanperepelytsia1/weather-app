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
