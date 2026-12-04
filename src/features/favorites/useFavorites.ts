import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { isSamePlace, type Place } from '../../domain/place';
import { parseFavorites } from '../../storage/favorites';
import { FavoritesContext } from './FavoritesContext';

export function useFavorites() {
  const store = useContext(FavoritesContext);
  if (!store) throw new Error('useFavorites must be used inside FavoritesProvider');

  const raw = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const favorites = useMemo(() => parseFavorites(raw), [raw]);

  // Always start from the latest stored list: another tab may have changed it.
  const add = useCallback(
    (place: Place) => {
      const current = store.read();
      if (!current.some((p) => isSamePlace(p, place))) store.write([...current, place]);
    },
    [store],
  );

  const remove = useCallback(
    (place: Place) => store.write(store.read().filter((p) => !isSamePlace(p, place))),
    [store],
  );

  /** Undo of remove: puts the place back where it was. */
  const restore = useCallback(
    (place: Place, index: number) => {
      const current = store.read().filter((p) => !isSamePlace(p, place));
      store.write([...current.slice(0, index), place, ...current.slice(index)]);
    },
    [store],
  );

  const isFavorite = useCallback(
    (place: Place) => favorites.some((p) => isSamePlace(p, place)),
    [favorites],
  );

  return { favorites, isFavorite, add, remove, restore, isPersistent: store.isPersistent() };
}
