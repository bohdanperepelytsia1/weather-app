import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFavoritesStore, parseFavorites } from './favorites';

const KEY = 'test.favorites.v1';
const kyiv = { name: 'Київ', region: 'Місто Київ, Україна', latitude: 50.4547, longitude: 30.5238 };
const lviv = {
  name: 'Львів',
  region: 'Львівська область, Україна',
  latitude: 49.8383,
  longitude: 24.0232,
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('parseFavorites: stored data is untrusted', () => {
  it.each([
    ['nothing stored', null],
    ['invalid JSON', '{oops'],
    ['not an array', '{"name":"Київ"}'],
    ['a number', '42'],
    ['JSON null', 'null'],
  ])('%s → empty list, no exception', (_name, raw) => {
    expect(parseFavorites(raw)).toEqual([]);
  });

  it('keeps valid items and skips broken ones and duplicates', () => {
    const raw = JSON.stringify([
      kyiv,
      null,
      'Львів',
      { name: 'Без координат' },
      { ...lviv, latitude: 'abc' },
      { ...kyiv, name: 'Kyiv' }, // same coordinates: the same place
      lviv,
    ]);
    expect(parseFavorites(raw)).toEqual([kyiv, lviv]);
  });
});

describe('favorites store', () => {
  it('writes to localStorage under the versioned key and reads back', () => {
    const store = createFavoritesStore(KEY);
    store.write([kyiv, lviv]);

    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual([kyiv, lviv]);
    expect(createFavoritesStore(KEY).read()).toEqual([kyiv, lviv]);
    expect(store.isPersistent()).toBe(true);
  });

  it('a read never overwrites broken data', () => {
    localStorage.setItem(KEY, '{oops');
    expect(createFavoritesStore(KEY).read()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe('{oops');
  });

  it('works in memory when localStorage is unavailable (e.g. blocked by the browser)', () => {
    const store = createFavoritesStore(KEY, () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });

    expect(store.read()).toEqual([]);
    store.write([kyiv]);
    expect(store.read()).toEqual([kyiv]);
    expect(store.isPersistent()).toBe(false);
  });

  it('keeps a change in memory when the quota is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const store = createFavoritesStore(KEY);

    store.write([kyiv]);

    expect(store.read()).toEqual([kyiv]);
    expect(store.isPersistent()).toBe(false);
  });

  it('notifies about changes from this tab and from other tabs (storage event)', () => {
    const store = createFavoritesStore(KEY);
    const onChange = vi.fn();
    const unsubscribe = store.subscribe(onChange);

    store.write([kyiv]);
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    window.dispatchEvent(new StorageEvent('storage', { key: null })); // another tab cleared all
    window.dispatchEvent(new StorageEvent('storage', { key: 'something.else' }));
    expect(onChange).toHaveBeenCalledTimes(3);

    unsubscribe();
    store.write([]);
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});
