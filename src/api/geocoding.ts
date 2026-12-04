import { config } from '../config';
import { buildUrl, getJson } from './openMeteo';
import type { City } from './types';
import { fail, isRecord, optionalString, requireRecord } from './validate';

/** Trims and collapses inner whitespace. Apostrophe variants (' ʼ ’) need no mapping: the API treats them alike. */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ');
}

export function isSearchableQuery(query: string): boolean {
  return normalizeQuery(query).length >= config.search.minQueryLength;
}

/**
 * Finds places by name (Ukrainian or English). Resolves to [] when nothing matches
 * or the query is too short; the latter sends no request at all.
 */
export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const name = normalizeQuery(query);
  if (!isSearchableQuery(name)) return [];

  const url = buildUrl(config.api.geocodingUrl, {
    name,
    count: config.search.maxResults,
    language: config.search.language,
    format: 'json',
  });
  return parseGeocodingResponse(await getJson(url, { signal }));
}

/**
 * When nothing is found Open-Meteo omits `results` entirely (no empty array).
 * Items without the fields we need (e.g. no time zone) are skipped, not fatal:
 * one odd place should not break the whole search.
 */
export function parseGeocodingResponse(data: unknown): City[] {
  const body = requireRecord(data, 'response');
  if (body.results === undefined) return [];
  if (!Array.isArray(body.results)) fail('response.results', 'an array');
  return body.results.flatMap((item) => {
    const city = toCity(item);
    return city ? [city] : [];
  });
}

function toCity(item: unknown): City | undefined {
  if (!isRecord(item)) return undefined;
  const { id, name, latitude, longitude, timezone } = item;
  if (
    typeof id !== 'number' ||
    typeof name !== 'string' ||
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    typeof timezone !== 'string' ||
    timezone === ''
  ) {
    return undefined;
  }
  return {
    id,
    name,
    latitude,
    longitude,
    timezone,
    country: optionalString(item, 'country'),
    countryCode: optionalString(item, 'country_code'),
    admin1: optionalString(item, 'admin1'),
    featureCode: optionalString(item, 'feature_code'),
  };
}
