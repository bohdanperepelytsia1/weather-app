import { vi, type Mock } from 'vitest';

export type FetchMock = Mock<typeof fetch>;

/** Replaces global fetch with a mock that answers with `body` as JSON. */
export function mockFetchJson(body: unknown, status = 200): FetchMock {
  return mockFetch(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );
}

export function mockFetch(implementation: typeof fetch): FetchMock {
  const mock = vi.fn<typeof fetch>(implementation);
  vi.stubGlobal('fetch', mock);
  return mock;
}

/** A fetch that never answers until its signal aborts, like a hung server. */
export function mockHangingFetch(): FetchMock {
  return mockFetch(
    (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      }),
  );
}

/** URL of the n-th fetch call, parsed for easy assertions on query parameters. */
export function requestedUrl(mock: FetchMock, call = 0): URL {
  const input = mock.mock.calls[call]?.[0];
  if (input === undefined) throw new Error(`fetch was not called ${call + 1} time(s)`);
  return new URL(input instanceof Request ? input.url : String(input));
}
