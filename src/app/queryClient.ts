import { QueryClient } from '@tanstack/react-query';
import { config } from '../config';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: config.query.staleTimeMs,
        retry: config.query.retry,
        refetchOnWindowFocus: false,
      },
    },
  });
}
