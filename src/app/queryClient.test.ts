import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/openMeteo';
import { config } from '../config';
import { createQueryClient } from './queryClient';

/** Runs a query through the real client defaults and counts how many times it was attempted. */
async function attemptsFor(error: unknown): Promise<number> {
  const client = createQueryClient();
  const queryFn = vi.fn(() => Promise.reject(error));
  await client.fetchQuery({ queryKey: ['probe'], queryFn, retryDelay: 0 }).catch(() => undefined);
  return queryFn.mock.calls.length;
}

describe('query client retry policy', () => {
  const withRetries = 1 + config.query.retry;

  it.each([
    ['network error', withRetries, new ApiError('network', 'x')],
    ['HTTP 503', withRetries, new ApiError('http', 'x', { status: 503 })],
    ['HTTP 400', 1, new ApiError('http', 'x', { status: 400 })],
    ['HTTP 429', 1, new ApiError('http', 'x', { status: 429 })],
    ['parse error', 1, new ApiError('parse', 'x')],
    ['timeout', 1, new ApiError('timeout', 'x')],
  ])('%s → %i attempt(s)', async (_name, expected, error) => {
    expect(await attemptsFor(error)).toBe(expected);
  });

  it('stops after a transient error once the request succeeds', async () => {
    const client = createQueryClient();
    const queryFn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new ApiError('network', 'ECONNRESET'))
      .mockResolvedValueOnce('ok');

    await expect(client.fetchQuery({ queryKey: ['flaky'], queryFn, retryDelay: 0 })).resolves.toBe(
      'ok',
    );
    expect(queryFn).toHaveBeenCalledTimes(2);
  });
});
