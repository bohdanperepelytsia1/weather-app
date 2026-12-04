import { createContext, useState, type ReactNode } from 'react';
import { config } from '../../config';
import { createFavoritesStore, type FavoritesStore } from '../../storage/favorites';

export const FavoritesContext = createContext<FavoritesStore | null>(null);

/** One store per app; tests can pass their own (e.g. with a broken storage). */
export function FavoritesProvider({
  children,
  store,
}: {
  children: ReactNode;
  store?: FavoritesStore | undefined;
}) {
  const [value] = useState(() => store ?? createFavoritesStore(config.storage.favoritesKey));
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
