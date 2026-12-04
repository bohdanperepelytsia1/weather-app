import { describe, expect, it } from 'vitest';
import { parseGeocodingResponse } from '../api/geocoding';
import kyiv from '../../tests/fixtures/geocoding-kyiv.json';
import kyivEn from '../../tests/fixtures/geocoding-kyiv-en.json';
import springfield from '../../tests/fixtures/geocoding-springfield.json';
import { ambiguousCityIds, rankCities } from './cities';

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
      featureCode: 'PPL',
    };
    const cities = [
      { ...base, id: 1, name: 'Іванівка', admin1: undefined },
      { ...base, id: 2, name: 'Іванівка', admin1: 'Херсонська область' },
      { ...base, id: 3, name: 'Іванівка', admin1: undefined },
    ];
    expect([...ambiguousCityIds(cities)].sort()).toEqual([1, 3]);
  });
});

describe('rankCities', () => {
  it('moves districts (PPLX) to the end and keeps the geocoder order within groups (real "Kyiv" response)', () => {
    // The English query mixes districts between cities: positions 2, 4 and 6 are PPLX.
    const ranked = rankCities(parseGeocodingResponse(kyivEn));

    expect(ranked.map((c) => `${c.name} ${c.featureCode}`)).toEqual([
      'Київ PPLC',
      'Київ PPL',
      'Kyyivka PPL',
      'Київське PPL',
      'Kyyivs’ke PPL',
      'Kiyivs’ke PPL',
      'Kyyivets’ PPL',
      'Київський район PPLX',
      'Київський район PPLX',
      'Київський район PPLX',
    ]);
  });

  it('filters nothing out', () => {
    const cities = parseGeocodingResponse(kyiv);
    expect(rankCities(cities)).toHaveLength(cities.length);
  });

  it('keeps places without a feature code among the places', () => {
    const [first, second] = parseGeocodingResponse(kyiv);
    if (!first || !second) throw new Error('fixture has fewer than two results');
    const ranked = rankCities([
      { ...first, featureCode: 'PPLX' },
      { ...second, featureCode: undefined },
    ]);
    expect(ranked.map((c) => c.id)).toEqual([second.id, first.id]);
  });
});
