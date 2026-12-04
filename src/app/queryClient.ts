import { QueryClient } from '@tanstack/react-query';
import { isRetryableError } from '../api/openMeteo';
import { config } from '../config';

/** Automatic retries only for errors that a repeat can fix; see isRetryableError. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < config.query.retry && isRetryableError(error);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: config.query.staleTimeMs,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
    },
  });
}
