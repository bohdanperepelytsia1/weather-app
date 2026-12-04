import { describe, expect, it } from 'vitest';
import { cityDetails, formatCoordinates } from './cityLabel';

describe('formatCoordinates', () => {
  it('uses the Ukrainian decimal comma and hemisphere names', () => {
    expect(formatCoordinates(47.33772, 32.62253)).toBe('47,34° пн. ш., 32,62° сх. д.');
    expect(formatCoordinates(-33.4489, -70.6693)).toBe('33,45° пд. ш., 70,67° зх. д.');
  });

  it('keeps two decimals so neighbouring places do not look identical', () => {
    expect(formatCoordinates(50, 30)).toBe('50,00° пн. ш., 30,00° сх. д.');
  });
});

describe('cityDetails', () => {
  const city = {
    id: 1,
    name: 'X',
    latitude: 0,
    longitude: 0,
    timezone: 'UTC',
    countryCode: 'UA',
    featureCode: 'PPL',
  };

  it('joins region and country', () => {
    expect(cityDetails({ ...city, admin1: 'Сумська область', country: 'Україна' })).toBe(
      'Сумська область, Україна',
    );
  });

  it('skips parts the geocoder did not return', () => {
    expect(cityDetails({ ...city, admin1: undefined, country: 'Україна' })).toBe('Україна');
    expect(cityDetails({ ...city, admin1: undefined, country: undefined })).toBe('');
  });
});
