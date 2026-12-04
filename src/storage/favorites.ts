import { isSamePlace, toPlace, type Place } from '../domain/place';

/**
 * Favorites in localStorage. The only module that touches localStorage.
 *
 * - Stored data is untrusted: invalid JSON or items are skipped, never thrown. Broken data is
 *   left in place until the user changes favorites, so nothing is overwritten by a read.
 * - localStorage may be missing or throw (private mode, disabled storage, full quota). Then
 *   favorites live in memory for this tab and `isPersistent()` is false, so the UI can say so.
 * - Other tabs: the browser fires a `storage` event there on every change.
 */
export interface FavoritesStore {
  /** Raw stored value: a string, so React can compare snapshots cheaply. */
  getSnapshot: () => string | null;
  subscribe: (onChange: () => void) => () => void;
  read: () => readonly Place[];
  write: (places: readonly Place[]) => void;
  isPersistent: () => boolean;
}

/** Same-tab change notification (`storage` events only reach other tabs). */
const LOCAL_CHANGE_EVENT = 'weather:favorites';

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
  let persistent = true;
  let memory: string | null = null;
  let parsedRaw: string | null = null;
  let parsed: Place[] = [];

  const storage = (): Storage | undefined => {
    if (!persistent) return undefined;
    try {
      return getStorage();
    } catch {
      persistent = false;
      return undefined;
    }
  };

  const getSnapshot = (): string | null => {
    const target = storage();
    if (!target) return memory;
    try {
      return target.getItem(key);
    } catch {
      persistent = false;
      return memory;
    }
  };

  const read = (): readonly Place[] => {
    const raw = getSnapshot();
    if (raw !== parsedRaw) {
      parsedRaw = raw;
      parsed = parseFavorites(raw);
    }
    return parsed;
  };

  const write = (places: readonly Place[]): void => {
    const raw = JSON.stringify(
      places.map(({ name, region, latitude, longitude }) => ({
        name,
        region,
        latitude,
        longitude,
      })),
    );
    memory = raw;
    const target = storage();
    try {
      target?.setItem(key, raw);
    } catch {
      persistent = false; // quota or disabled storage: keep the change in memory
    }
    window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
  };

  const subscribe = (onChange: () => void) => {
    const onStorage = (event: StorageEvent) => {
      // key === null means another tab cleared the whole storage.
      if (event.key === key || event.key === null) onChange();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(LOCAL_CHANGE_EVENT, onChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(LOCAL_CHANGE_EVENT, onChange);
    };
  };

  return { getSnapshot, subscribe, read, write, isPersistent: () => persistent };
}
