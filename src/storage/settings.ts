import type { ForecastOptions } from '../api/types';
import { config } from '../config';
import { createStoredValue, type StoredValue } from './storedValue';

/** What the user chose in "Налаштування": what to request, and how many hours to show. */
export interface Settings extends ForecastOptions {
  hours: (typeof config)['settings']['hours'][number];
}

export const DEFAULT_SETTINGS: Settings = {
  temperatureUnit: config.forecast.units.temperature,
  windSpeedUnit: config.forecast.units.windSpeed,
  precipitationUnit: config.forecast.units.precipitation,
  days: config.forecast.days,
  hours: config.forecast.hours,
};

/** The stored value if it is one of the options, else the default. */
function pick<T>(value: unknown, options: readonly T[], fallback: T): T {
  return options.find((option) => option === value) ?? fallback;
}

/**
 * Stored settings are untrusted: each field is checked on its own against the options in
 * config, and a bad or missing one falls back to its default. One broken field (an option
 * removed from config, a hand-edited value) does not reset the others.
 */
export function parseSettings(raw: string | null): Settings {
  if (raw === null) return DEFAULT_SETTINGS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_SETTINGS;
  const record = data as Record<string, unknown>;
  const { settings: options } = config;
  return {
    temperatureUnit: pick(
      record.temperatureUnit,
      options.temperatureUnits,
      DEFAULT_SETTINGS.temperatureUnit,
    ),
    windSpeedUnit: pick(
      record.windSpeedUnit,
      options.windSpeedUnits,
      DEFAULT_SETTINGS.windSpeedUnit,
    ),
    precipitationUnit: pick(
      record.precipitationUnit,
      options.precipitationUnits,
      DEFAULT_SETTINGS.precipitationUnit,
    ),
    days: pick(record.days, options.days, DEFAULT_SETTINGS.days),
    hours: pick(record.hours, options.hours, DEFAULT_SETTINGS.hours),
  };
}

export interface SettingsStore extends StoredValue {
  read: () => Settings;
  update: (change: Partial<Settings>) => void;
}

export function createSettingsStore(
  key: string,
  getStorage: () => Storage = () => window.localStorage,
): SettingsStore {
  const stored = createStoredValue(key, getStorage);
  const read = () => parseSettings(stored.getSnapshot());
  // From the latest stored value: another tab may have changed a different field.
  const update = (change: Partial<Settings>) =>
    stored.write(JSON.stringify({ ...read(), ...change }));
  return { ...stored, read, update };
}
