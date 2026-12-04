import { isSamePlace, toPlace, type Place } from '../domain/place';
import { createStoredValue } from './storedValue';

/**
 * Favorites in localStorage, on top of createStoredValue (memory fallback, other tabs).
 *
 * - Stored data is untrusted: invalid JSON or items are skipped, never thrown. Broken data is
 *   left in place until the user changes favorites, so nothing is overwritten by a read.
 */
export interface FavoritesStore {
  /** Raw stored value: a string, so React can compare snapshots cheaply. */
  getSnapshot: () => string | null;
  subscribe: (onChange: () => void) => () => void;
  read: () => readonly Place[];
  write: (places: readonly Place[]) => void;
  isPersistent: () => boolean;
}

export function parseFavorites(raw: string | null): Place[] {
  if (raw === null) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const places: Place[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) continue;
    const record = item as Record<string, unknown>;
    const place = toPlace({
      name: record.name,
      region: record.region,
      latitude: record.latitude,
      longitude: record.longitude,
    });
    if (place && !places.some((p) => isSamePlace(p, place))) places.push(place);
  }
  return places;
}

export function createFavoritesStore(
  key: string,
  getStorage: () => Storage = () => window.localStorage,
): FavoritesStore {
  const stored = createStoredValue(key, getStorage);
  let parsedRaw: string | null = null;
  let parsed: Place[] = [];

  const read = (): readonly Place[] => {
    const raw = stored.getSnapshot();
    if (raw !== parsedRaw) {
      parsedRaw = raw;
      parsed = parseFavorites(raw);
    }
    return parsed;
  };

  const write = (places: readonly Place[]): void => {
    stored.write(
      JSON.stringify(
        places.map(({ name, region, latitude, longitude }) => ({
          name,
          region,
          latitude,
          longitude,
        })),
      ),
    );
  };

  return { ...stored, read, write };
}
