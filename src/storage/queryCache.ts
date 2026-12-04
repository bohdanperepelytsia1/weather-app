/**
 * The storage under the saved query cache (forecasts for offline use). Only src/storage touches
 * localStorage; src/app/persister.ts builds the TanStack persister on top of this.
 *
 * - Storage missing or disabled: reading gives nothing and writing does nothing. The app still
 *   works, only without offline data.
 * - A full quota: setItem lets the error through, so the persister can drop the oldest forecast and retry.
 * - Paused: writes are dropped. A closed app must not write a cache after it is gone (a late,
 *   throttled write would otherwise land in the next page of a test run).
 */
export interface QueryCacheStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  /** Writes are accepted again (the app is on screen). */
  resume: () => void;
  /** Writes are dropped until resume (the app is gone). */
  pause: () => void;
}

export function createQueryCacheStorage(
  getStorage: () => Storage = () => window.localStorage,
): QueryCacheStorage {
  let active = true;
  const storage = (): Storage | undefined => {
    try {
      return getStorage();
    } catch {
      return undefined;
    }
  };
  return {
    getItem: (key) => {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem: (key, value) => {
      if (active) storage()?.setItem(key, value);
    },
    removeItem: (key) => {
      try {
        storage()?.removeItem(key);
      } catch {
        // Nothing to remove from a storage that cannot be read.
      }
    },
    resume: () => {
      active = true;
    },
    pause: () => {
      active = false;
    },
  };
}
