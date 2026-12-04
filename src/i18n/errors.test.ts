import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/openMeteo';
import { t } from '.';
import { describeError } from './errors';

describe('describeError', () => {
  it.each([
    ['no connection', new ApiError('network', 'x'), t.errors.network],
    ['timeout', new ApiError('timeout', 'x'), t.errors.timeout],
    ['HTTP 429', new ApiError('http', 'x', { status: 429 }), t.errors.tooManyRequests],
    ['HTTP 503', new ApiError('http', 'x', { status: 503 }), t.errors.server],
    ['HTTP 400', new ApiError('http', 'x', { status: 400 }), t.errors.badResponse],
    ['bad data', new ApiError('parse', 'x'), t.errors.badResponse],
    ['a bug', new TypeError('x is undefined'), t.errors.generic],
  ])('%s', (_name, error, expected) => {
    expect(describeError(error)).toBe(expected);
  });

  it('a network error while the browser is offline says so, instead of blaming the service', () => {
    expect(describeError(new ApiError('network', 'x'), { isOnline: false })).toBe(t.errors.offline);
    expect(describeError(new ApiError('network', 'x'), { isOnline: true })).toBe(t.errors.network);
    // Offline does not rewrite other errors: a 429 is still a 429.
    expect(describeError(new ApiError('http', 'x', { status: 429 }), { isOnline: false })).toBe(
      t.errors.tooManyRequests,
    );
  });

  it('never shows HTTP codes or technical details', () => {
    const text = describeError(new ApiError('http', 'HTTP 503: upstream', { status: 503 }));
    expect(text).not.toMatch(/\d{3}|HTTP|upstream/);
  });
});
