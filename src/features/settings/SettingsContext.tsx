import { createContext, useState, type ReactNode } from 'react';
import { config } from '../../config';
import { createSettingsStore, type SettingsStore } from '../../storage/settings';

export const SettingsContext = createContext<SettingsStore | null>(null);

/** One store per app; tests can pass their own (e.g. with a broken storage). */
export function SettingsProvider({
  children,
  store,
}: {
  children: ReactNode;
  store?: SettingsStore | undefined;
}) {
  const [value] = useState(() => store ?? createSettingsStore(config.storage.settingsKey));
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
