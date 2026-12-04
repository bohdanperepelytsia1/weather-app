import { ApiError } from './openMeteo';

/**
 * Minimal runtime checks for API responses: the network gives us `unknown`,
 * and a silently wrong shape is worse than a clear "parse" error.
 */

export type JsonRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function fail(path: string, expected: string): never {
  throw new ApiError('parse', `Unexpected response shape: ${path} is not ${expected}`);
}

export function requireRecord(value: unknown, path: string): JsonRecord {
  return isRecord(value) ? value : fail(path, 'an object');
}

export function requireString(record: JsonRecord, key: string, path: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : fail(`${path}.${key}`, 'a string');
}

export function requireNumber(record: JsonRecord, key: string, path: string): number {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fail(`${path}.${key}`, 'a number');
}

/** Open-Meteo uses null for missing measurements. */
export function requireNullableNumber(
  record: JsonRecord,
  key: string,
  path: string,
): number | null {
  const value = record[key];
  if (value === null) return null;
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fail(`${path}.${key}`, 'a number or null');
}

export function optionalString(record: JsonRecord, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function requireArray(
  record: JsonRecord,
  key: string,
  path: string,
  length?: number,
): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${path}.${key}`, 'an array');
  if (length !== undefined && value.length !== length)
    fail(`${path}.${key}`, `an array of ${length} items`);
  return value;
}

export function requireStringItem(value: unknown, path: string): string {
  return typeof value === 'string' ? value : fail(path, 'a string');
}

export function requireNullableNumberItem(value: unknown, path: string): number | null {
  if (value === null) return null;
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fail(path, 'a number or null');
}
