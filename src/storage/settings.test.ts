import { beforeEach, describe, expect, it } from 'vitest';
import { act } from '@testing-library/react';
import { config } from '../config';
import { createSettingsStore, DEFAULT_SETTINGS, parseSettings } from './settings';

const KEY = config.storage.settingsKey;

beforeEach(() => {
  localStorage.clear();
});

describe('parseSettings', () => {
  it('defaults come from config.forecast', () => {
    expect(parseSettings(null)).toEqual({
      temperatureUnit: config.forecast.units.temperature,
      windSpeedUnit: config.forecast.units.windSpeed,
      precipitationUnit: config.forecast.units.precipitation,
      days: config.forecast.days,
      hours: config.forecast.hours,
    });
  });

  it.each([
    ['invalid JSON', '{oops'],
    ['not an object', '"celsius"'],
    ['JSON null', 'null'],
  ])('%s → defaults', (_name, raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it('checks every field on its own: one bad value does not reset the others', () => {
    const raw = JSON.stringify({
      temperatureUnit: 'fahrenheit',
      windSpeedUnit: 'furlongs',
      precipitationUnit: 'inch',
      days: 99,
      hours: '12',
    });
    expect(parseSettings(raw)).toEqual({
      ...DEFAULT_SETTINGS,
      temperatureUnit: 'fahrenheit',
      precipitationUnit: 'inch',
    });
  });
});

describe('settings store', () => {
  it('saves a change and keeps the other fields', () => {
    const store = createSettingsStore(KEY);
    store.update({ days: 14 });
    store.update({ windSpeedUnit: 'ms' });
    expect(store.read()).toEqual({ ...DEFAULT_SETTINGS, days: 14, windSpeedUnit: 'ms' });
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toMatchObject({ days: 14 });
  });

  it('works in memory when the browser does not allow storage, and says so', () => {
    const store = createSettingsStore(KEY, () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    store.update({ hours: 48 });
    expect(store.read().hours).toBe(48);
    expect(store.isPersistent()).toBe(false);
  });

  it('notices a change made in another tab', () => {
    const store = createSettingsStore(KEY);
    let changes = 0;
    const unsubscribe = store.subscribe(() => (changes += 1));
    localStorage.setItem(KEY, JSON.stringify({ temperatureUnit: 'fahrenheit' }));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });
    unsubscribe();
    expect(changes).toBe(1);
    expect(store.read().temperatureUnit).toBe('fahrenheit');
  });
});
