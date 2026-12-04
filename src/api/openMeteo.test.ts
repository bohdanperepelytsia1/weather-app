import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, buildUrl, getJson, isRetryableError } from './openMeteo';
import { mockFetch, mockFetchJson, mockHangingFetch } from '../../tests/helpers/fetchMock';
import invalidLatitude from '../../tests/fixtures/forecast-error-invalid-latitude.json';

const URL_UNDER_TEST = 'https://example.test/data';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject');
}

describe('getJson', () => {
  it('returns the parsed JSON body', async () => {
    mockFetchJson({ hello: 'світ' });
    await expect(getJson(URL_UNDER_TEST)).resolves.toEqual({ hello: 'світ' });
  });

  it('reports a non-2xx answer as "http" with the status and Open-Meteo reason', async () => {
    mockFetchJson(invalidLatitude, 400);
    const error = await catchError(getJson(URL_UNDER_TEST));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 400 });
    expect((error as ApiError).message).toContain('Latitude must be in range');
  });

  it('reports a non-JSON error page as "http" without crashing on the body', async () => {
    mockFetch(() => Promise.resolve(new Response('<html>Bad Gateway</html>', { status: 502 })));
    await expect(getJson(URL_UNDER_TEST)).rejects.toMatchObject({ kind: 'http', status: 502 });
  });

  it('reports a rejected fetch (offline, DNS, CORS) as "network"', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(getJson(URL_UNDER_TEST)).rejects.toMatchObject({ kind: 'network' });
  });

  it('reports an invalid JSON body as "parse"', async () => {
    mockFetch(() => Promise.resolve(new Response('{not json', { status: 200 })));
    await expect(getJson(URL_UNDER_TEST)).rejects.toMatchObject({ kind: 'parse' });
  });

  it('aborts a hung request after the timeout and reports "timeout"', async () => {
    vi.useFakeTimers();
    const fetchMock = mockHangingFetch();
    const result = catchError(getJson(URL_UNDER_TEST, { timeoutMs: 5000 }));

    await vi.advanceTimersByTimeAsync(4999);
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toMatchObject({ kind: 'timeout' });
  });

  it('rethrows the caller abort unchanged instead of an ApiError, so the UI shows no error', async () => {
    mockHangingFetch();
    const caller = new AbortController();
    const result = catchError(getJson(URL_UNDER_TEST, { signal: caller.signal }));
    const reason = new DOMException('Superseded by a newer search', 'AbortError');

    caller.abort(reason);

    const error = await result;
    expect(error).toBe(reason);
    expect(error).not.toBeInstanceOf(ApiError);
  });

  it('does not call the network at all when the caller signal is already aborted', async () => {
    const fetchMock = mockHangingFetch();
    const caller = new AbortController();
    caller.abort();

    await expect(getJson(URL_UNDER_TEST, { signal: caller.signal })).rejects.toBe(
      caller.signal.reason,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears its timeout timer once the request settles', async () => {
    vi.useFakeTimers();
    mockFetchJson({});
    await getJson(URL_UNDER_TEST, { timeoutMs: 5000 });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('buildUrl', () => {
  it('encodes values and skips undefined ones', () => {
    expect(buildUrl('https://x.test/s', { name: 'Кам’янець', count: 10, skip: undefined })).toBe(
      'https://x.test/s?name=%D0%9A%D0%B0%D0%BC%E2%80%99%D1%8F%D0%BD%D0%B5%D1%86%D1%8C&count=10',
    );
  });
});

describe('isRetryableError', () => {
  it.each([
    ['network', new ApiError('network', 'x'), true],
    ['HTTP 500', new ApiError('http', 'x', { status: 500 }), true],
    ['HTTP 503', new ApiError('http', 'x', { status: 503 }), true],
    ['HTTP 400', new ApiError('http', 'x', { status: 400 }), false],
    ['HTTP 404', new ApiError('http', 'x', { status: 404 }), false],
    ['HTTP 429', new ApiError('http', 'x', { status: 429 }), false],
    ['timeout', new ApiError('timeout', 'x'), false],
    ['parse', new ApiError('parse', 'x'), false],
    ['cancellation', new DOMException('aborted', 'AbortError'), false],
    ['programming error', new TypeError('x is undefined'), false],
  ])('%s → %s', (_name, error, expected) => {
    expect(isRetryableError(error)).toBe(expected);
  });
});
