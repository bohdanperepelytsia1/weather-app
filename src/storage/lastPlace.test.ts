import { beforeEach, describe, expect, it } from 'vitest';
import { config } from '../config';
import { readLastPlace, saveLastPlace } from './lastPlace';

const KEY = config.storage.lastPlaceKey;
const lviv = {
  name: 'Львів',
  region: 'Львівська область, Україна',
  latitude: 49.8383,
  longitude: 24.0232,
};

beforeEach(() => {
  localStorage.clear();
});

describe('last opened place', () => {
  it('is saved under the versioned key and read back', () => {
    saveLastPlace(lviv);
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual(lviv);
    expect(readLastPlace()).toEqual(lviv);
  });

  it.each([
    ['nothing saved', null],
    ['invalid JSON', '{oops'],
    ['not an object', '"Львів"'],
    ['JSON null', 'null'],
    ['invalid place', JSON.stringify({ ...lviv, latitude: 999 })],
  ])('%s → no last place', (_name, raw) => {
    if (raw !== null) localStorage.setItem(KEY, raw);
    expect(readLastPlace()).toBeUndefined();
  });

  it('unavailable storage means no last place, not a crash', () => {
    const broken = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    expect(readLastPlace(broken)).toBeUndefined();
    expect(() => saveLastPlace(lviv, broken)).not.toThrow();
  });
});
