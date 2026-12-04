import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { Place } from '../domain/place';
import { placeSearch, readPlace } from './placeUrl';

const NAVIGATION_EVENT = 'weather:navigate';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATION_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATION_EVENT, onChange);
  };
}

const getSearch = () => window.location.search;

/**
 * The place from the URL, and a way to choose another one.
 * Choosing pushes a history entry, so Back returns to the previous city.
 */
export function usePlace(): [
  Place | undefined,
  (place: Place, options?: { replace?: boolean }) => void,
] {
  // The search string is a primitive: equal strings mean no re-render.
  const search = useSyncExternalStore(subscribe, getSearch);
  const place = useMemo(() => readPlace(search), [search]);

  const choose = useCallback((next: Place, { replace = false }: { replace?: boolean } = {}) => {
    const nextSearch = placeSearch(next);
    if (nextSearch === window.location.search) return;
    const url = `${window.location.pathname}${nextSearch}`;
    // replace: restoring the last city at start must not add a history entry.
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
  }, []);

  return [place, choose];
}
