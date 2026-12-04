import { config } from '../config';
import { toPlace, type Place } from '../domain/place';

/**
 * The last opened place, for the start screen. Like favorites, the stored value is untrusted
 * and storage may be unavailable: any problem simply means "no last place".
 */
export function readLastPlace(
  getStorage: () => Storage = () => window.localStorage,
): Place | undefined {
  try {
    const raw = getStorage().getItem(config.storage.lastPlaceKey);
    if (raw === null) return undefined;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return undefined;
    const record = data as Record<string, unknown>;
    return toPlace({
      name: record.name,
      region: record.region,
      latitude: record.latitude,
      longitude: record.longitude,
    });
  } catch {
    return undefined;
  }
}

export function saveLastPlace(
  place: Place,
  getStorage: () => Storage = () => window.localStorage,
): void {
  const { name, region, latitude, longitude } = place;
  try {
    getStorage().setItem(
      config.storage.lastPlaceKey,
      JSON.stringify({ name, region, latitude, longitude }),
    );
  } catch {
    // Not saved: next time the app starts with the search, which is fine.
  }
}
