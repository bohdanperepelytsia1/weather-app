import { afterEach, describe, expect, it, vi } from 'vitest';
import { config } from '../config';
import { ApiError } from './openMeteo';
import { normalizeQuery, parseGeocodingResponse, searchCities } from './geocoding';
import { mockFetchJson, requestedUrl } from '../../tests/helpers/fetchMock';
import kyiv from '../../tests/fixtures/geocoding-kyiv.json';
import kyivEn from '../../tests/fixtures/geocoding-kyiv-en.json';
import springfield from '../../tests/fixtures/geocoding-springfield.json';
import notFound from '../../tests/fixtures/geocoding-not-found.json';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchCities', () => {
  it('sends the normalized query with language and result count from config', async () => {
    const fetchMock = mockFetchJson(kyiv);
    await searchCities('  Київ  ');

    const url = requestedUrl(fetchMock);
    expect(`${url.origin}${url.pathname}`).toBe(config.api.geocodingUrl);
    expect(url.searchParams.get('name')).toBe('Київ');
    expect(url.searchParams.get('language')).toBe(config.search.language);
    expect(url.searchParams.get('count')).toBe(String(config.search.maxResults));
  });

  it('maps results to City objects', async () => {
    mockFetchJson(kyiv);
    const [first] = await searchCities('Київ');

    expect(first).toEqual({
      id: 703448,
      name: 'Київ',
      latitude: 50.45466,
      longitude: 30.5238,
      timezone: 'Europe/Kyiv',
      country: 'Україна',
      countryCode: 'UA',
      featureCode: 'PPLC',
      admin1: 'Місто Київ',
    });
  });

  it('finds the city by its English name and returns the Ukrainian name', async () => {
    mockFetchJson(kyivEn);
    const [first] = await searchCities('Kyiv');
    expect(first?.name).toBe('Київ');
  });

  it('returns several same-named places that differ by region', async () => {
    mockFetchJson(springfield);
    const cities = await searchCities('Springfield');

    expect(cities.length).toBeGreaterThan(1);
    expect(new Set(cities.map((c) => c.admin1)).size).toBe(cities.length);
  });

  it('returns [] when the API omits "results" (nothing found), not an error', async () => {
    expect(notFound).not.toHaveProperty('results');
    mockFetchJson(notFound);
    await expect(searchCities('zzzzqq')).resolves.toEqual([]);
  });

  it.each(['', ' ', 'К', '  К  '])(
    'does not call the API for a too short query "%s"',
    async (query) => {
      const fetchMock = mockFetchJson(kyiv);
      await expect(searchCities(query)).resolves.toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});

describe('parseGeocodingResponse', () => {
  it('skips items without the fields we need instead of failing the whole search', () => {
    const [valid] = kyiv.results;
    const cities = parseGeocodingResponse({
      results: [valid, { ...valid, id: 1, timezone: undefined }, { name: 'No coordinates' }, null],
    });
    expect(cities.map((c) => c.id)).toEqual([703448]);
  });

  it('treats missing optional fields as undefined', () => {
    const [valid] = kyiv.results;
    const [city] = parseGeocodingResponse({
      results: [{ ...valid, admin1: undefined, country: '' }],
    });
    expect(city?.admin1).toBeUndefined();
    expect(city?.country).toBeUndefined();
  });

  it.each([null, 'text', [], { results: 'oops' }])(
    'rejects a malformed body %j as "parse"',
    (body) => {
      expect(() => parseGeocodingResponse(body)).toThrow(ApiError);
      expect(() => parseGeocodingResponse(body)).toThrow(
        expect.objectContaining({ kind: 'parse' }),
      );
    },
  );
});

describe('normalizeQuery', () => {
  it('trims and collapses inner whitespace', () => {
    expect(normalizeQuery('  Нью   Йорк \t')).toBe('Нью Йорк');
  });
});
