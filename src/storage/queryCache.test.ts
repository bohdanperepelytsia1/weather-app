import { describe, expect, it } from 'vitest';
import { createQueryCacheStorage } from './queryCache';

const KEY = 'weather.queryCache.test';

describe('query cache storage', () => {
  it('reads and writes localStorage', () => {
    const storage = createQueryCacheStorage();
    storage.setItem(KEY, 'saved');
    expect(localStorage.getItem(KEY)).toBe('saved');
    expect(storage.getItem(KEY)).toBe('saved');
    storage.removeItem(KEY);
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('without a usable localStorage, there is simply nothing saved', () => {
    const storage = createQueryCacheStorage(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    expect(storage.getItem(KEY)).toBeNull();
    expect(() => storage.removeItem(KEY)).not.toThrow();
  });

  it('a full quota reaches the persister, so it can drop old forecasts and try again', () => {
    const full = {
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
    } as unknown as Storage;
    expect(() => createQueryCacheStorage(() => full).setItem(KEY, 'big')).toThrow('Quota exceeded');
  });

  it('a paused storage drops writes until it is resumed', () => {
    const storage = createQueryCacheStorage();
    storage.pause();
    storage.setItem(KEY, 'late');
    expect(localStorage.getItem(KEY)).toBeNull();

    storage.resume();
    storage.setItem(KEY, 'now');
    expect(localStorage.getItem(KEY)).toBe('now');
  });
});
