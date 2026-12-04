import { QueryClient } from '@tanstack/react-query';
import { isRetryableError } from '../api/openMeteo';
import { config } from '../config';
import { isOnline, syncOnlineState } from './online';

/**
 * Automatic retries only for errors that a repeat can fix; see isRetryableError. Offline a
 * repeat cannot help: the queries reload by themselves when the network returns.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < config.query.retry && isRetryableError(error) && isOnline();
}

export function createQueryClient(): QueryClient {
  syncOnlineState();
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: config.query.staleTimeMs,
        // Not shorter than the saved cache's maxAge: a forecast dropped from memory would also
        // be dropped from storage before it could be read offline.
        gcTime: config.query.persistMaxAgeMs,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
        // The default ('online') pauses requests while the browser says it is offline: the
        // screen would then show "Завантажую…" forever, with no error and no retry button.
        // Always ask, so offline ends in a clear error.
        networkMode: 'always',
        // With networkMode 'always' TanStack turns this off by default: say it explicitly, or
        // nothing reloads when the network returns.
        refetchOnReconnect: true,
      },
    },
  });
}
