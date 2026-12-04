import { describe, expect, it } from 'vitest';
import { parseGeocodingResponse } from '../api/geocoding';
import kyiv from '../../tests/fixtures/geocoding-kyiv.json';
import springfield from '../../tests/fixtures/geocoding-springfield.json';
import { ambiguousCityIds } from './cities';

describe('ambiguousCityIds', () => {
  it('finds places with the same name, region and country (real response for "Київ")', () => {
    // Two "Київське, Миколаївська область, Україна" with different coordinates.
    expect([...ambiguousCityIds(parseGeocodingResponse(kyiv))].sort()).toEqual([705711, 705712]);
  });

  it('does not flag same-named places in different regions', () => {
    // Ten Springfields, each in its own US state.
    expect(ambiguousCityIds(parseGeocodingResponse(springfield)).size).toBe(0);
  });

  it('treats a missing region as a value of its own, not as a wildcard', () => {
    const base = {
      latitude: 0,
      longitude: 0,
      timezone: 'UTC',
      countryCode: 'UA',
      country: 'Україна',
    };
    const cities = [
      { ...base, id: 1, name: 'Іванівка', admin1: undefined },
      { ...base, id: 2, name: 'Іванівка', admin1: 'Херсонська область' },
      { ...base, id: 3, name: 'Іванівка', admin1: undefined },
    ];
    expect([...ambiguousCityIds(cities)].sort()).toEqual([1, 3]);
  });
});
