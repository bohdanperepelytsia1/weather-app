import { config } from '../config';

/**
 * Why a request failed. "Nothing found" is NOT an error: geocoding returns an empty list.
 * - network: no connection, DNS, CORS, connection reset (fetch rejected)
 * - timeout: no complete response within config.api.requestTimeoutMs
 * - http: the service answered with a non-2xx status
 * - parse: the body is not JSON or does not have the expected shape
 */
export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'parse';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;

  constructor(
    kind: ApiErrorKind,
    message: string,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.status = options.status;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export interface GetJsonOptions {
  /** Cancellation from the caller (TanStack Query passes one). Not reported as ApiError. */
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
}

/**
 * GET a JSON document. The only place in the app that calls fetch.
 *
 * - rejects with ApiError for network, timeout, HTTP and JSON problems;
 * - when the caller's signal aborts, rethrows the caller's abort reason unchanged,
 *   so a cancelled request never shows up as an error in the UI.
 */
export async function getJson(url: string, options: GetJsonOptions = {}): Promise<unknown> {
  const { signal: callerSignal, timeoutMs = config.api.requestTimeoutMs } = options;
  // Already cancelled (e.g. the user kept typing): do not touch the network.
  callerSignal?.throwIfAborted();

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort(callerSignal?.reason);
  callerSignal?.addEventListener('abort', forwardAbort, { once: true });

  let phase: 'request' | 'body' = 'request';
  try {
    const response = await fetch(url, { signal: controller.signal });
    phase = 'body';

    if (!response.ok) {
      const reason = await readErrorReason(response);
      throw new ApiError('http', `HTTP ${response.status}${reason ? `: ${reason}` : ''}`, {
        status: response.status,
      });
    }

    const text = await response.text();
    try {
      return JSON.parse(text) as unknown;
    } catch (cause) {
      throw new ApiError('parse', 'Response is not valid JSON', { cause });
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (callerSignal?.aborted) throw callerSignal.reason;
    if (timedOut) {
      throw new ApiError('timeout', `No response within ${timeoutMs} ms`, { cause: error });
    }
    throw new ApiError(
      'network',
      phase === 'request' ? 'Request failed' : 'Connection lost while reading response',
      { cause: error },
    );
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', forwardAbort);
  }
}

/** Open-Meteo reports errors as {"error": true, "reason": "..."}. */
async function readErrorReason(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'reason' in body) {
      return typeof body.reason === 'string' ? body.reason : undefined;
    }
  } catch {
    // Body is not JSON (e.g. a proxy error page): the status code is enough.
  }
  return undefined;
}

/** Builds `${base}?${params}`; numbers are stringified, undefined values are skipped. */
export function buildUrl(
  base: string,
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  return `${base}?${search.toString()}`;
}
