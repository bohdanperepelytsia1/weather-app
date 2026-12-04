/**
 * One raw string in localStorage, safely. The only place (with lastPlace.ts) that touches
 * localStorage; favorites and settings parse and validate on top of it.
 *
 * - localStorage may be missing or throw (private mode, disabled storage, full quota). Then
 *   the value lives in memory for this tab and `isPersistent()` is false, so the UI can say so.
 * - Other tabs: the browser fires a `storage` event there on every change. This tab gets a
 *   local event, since `storage` events only reach other tabs.
 */
export interface StoredValue {
  /** Raw stored value: a string, so React can compare snapshots cheaply. */
  getSnapshot: () => string | null;
  subscribe: (onChange: () => void) => () => void;
  write: (raw: string) => void;
  isPersistent: () => boolean;
}

const LOCAL_CHANGE_EVENT = 'weather:storage';

export function createStoredValue(
  key: string,
  getStorage: () => Storage = () => window.localStorage,
): StoredValue {
  let persistent = true;
  let memory: string | null = null;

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

  const write = (raw: string): void => {
    memory = raw;
    const target = storage();
    try {
      target?.setItem(key, raw);
    } catch {
      persistent = false; // quota or disabled storage: keep the change in memory
    }
    window.dispatchEvent(new CustomEvent(LOCAL_CHANGE_EVENT, { detail: key }));
  };

  const subscribe = (onChange: () => void) => {
    const onStorage = (event: StorageEvent) => {
      // key === null means another tab cleared the whole storage.
      if (event.key === key || event.key === null) onChange();
    };
    const onLocal = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === key) onChange();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(LOCAL_CHANGE_EVENT, onLocal);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(LOCAL_CHANGE_EVENT, onLocal);
    };
  };

  return { getSnapshot, subscribe, write, isPersistent: () => persistent };
}
