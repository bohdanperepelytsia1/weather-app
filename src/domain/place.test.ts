import { describe, expect, it } from 'vitest';
import { isSamePlace, placeKey, toPlace } from './place';

const kyiv = { name: 'Київ', region: 'Місто Київ, Україна', latitude: 50.4547, longitude: 30.5238 };

describe('toPlace', () => {
  it('accepts numbers and numeric strings, rounding to 4 digits', () => {
    expect(toPlace({ ...kyiv, latitude: '50.45466', longitude: 30.52381 })).toEqual(kyiv);
  });

  it.each([
    ['no name', { ...kyiv, name: '  ' }],
    ['name is not text', { ...kyiv, name: 42 }],
    ['latitude is not a number', { ...kyiv, latitude: 'abc' }],
    ['empty latitude (Number("") is 0)', { ...kyiv, latitude: '' }],
    ['latitude out of range', { ...kyiv, latitude: 91 }],
    ['longitude out of range', { ...kyiv, longitude: -181 }],
    ['infinite', { ...kyiv, latitude: Infinity }],
    ['null coordinates', { ...kyiv, latitude: null }],
    ['boolean coordinates', { ...kyiv, longitude: true }],
  ])('rejects %s', (_name, input) => {
    expect(toPlace(input)).toBeUndefined();
  });

  it('treats a missing or odd region as empty, not as an error', () => {
    expect(toPlace({ ...kyiv, region: undefined })?.region).toBe('');
    expect(toPlace({ ...kyiv, region: { x: 1 } })?.region).toBe('');
  });

  it('caps text length', () => {
    expect(toPlace({ ...kyiv, name: 'я'.repeat(500) })?.name).toHaveLength(200);
  });
});

describe('place identity', () => {
  it('is the coordinates, not the name', () => {
    expect(isSamePlace(kyiv, { ...kyiv, name: 'Kyiv', region: '' })).toBe(true);
    expect(isSamePlace(kyiv, { ...kyiv, latitude: 47.864 })).toBe(false);
    expect(placeKey(kyiv)).toBe('50.4547,30.5238');
  });
});
