import { useContext, useMemo, useSyncExternalStore } from 'react';
import { parseSettings } from '../../storage/settings';
import { SettingsContext } from './SettingsContext';

/** The user's settings; a change applies at once, here and in other tabs. */
export function useSettings() {
  const store = useContext(SettingsContext);
  if (!store) throw new Error('useSettings must be used inside SettingsProvider');

  const raw = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const settings = useMemo(() => parseSettings(raw), [raw]);
  return { settings, update: store.update, isPersistent: store.isPersistent() };
}
