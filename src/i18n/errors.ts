import { isApiError } from '../api/openMeteo';
import { t } from '.';

const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR_MIN = 500;

/**
 * A message a person can act on. No HTTP codes or technical details (they stay in the console).
 * isOnline is what the browser reports: a network error then means "no internet", not a
 * problem with the service.
 */
export function describeError(
  error: unknown,
  { isOnline = true }: { isOnline?: boolean } = {},
): string {
  if (!isApiError(error)) return t.errors.generic;
  switch (error.kind) {
    case 'network':
      return isOnline ? t.errors.network : t.errors.offline;
    case 'timeout':
      return t.errors.timeout;
    case 'http':
      if (error.status === HTTP_TOO_MANY_REQUESTS) return t.errors.tooManyRequests;
      if (error.status !== undefined && error.status >= HTTP_SERVER_ERROR_MIN) {
        return t.errors.server;
      }
      return t.errors.badResponse;
    case 'parse':
      return t.errors.badResponse;
  }
}
