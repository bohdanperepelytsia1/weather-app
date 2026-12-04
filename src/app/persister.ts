import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { Query } from '@tanstack/react-query';
import {
  removeOldestQuery,
  type PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client';
import { config } from '../config';
import { createQueryCacheStorage, type QueryCacheStorage } from '../storage/queryCache';

/**
 * Only forecasts are saved for offline use: city search answers are cheap to ask again and
 * worthless without a network. Only answers that came in: a pending or failed query has nothing
 * to show later.
 */
export function shouldPersistQuery(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  return query.queryKey[0] === 'forecast' && query.state.status === 'success';
}

export interface AppPersistence {
  options: Omit<PersistQueryClientOptions, 'queryClient'>;
  storage: QueryCacheStorage;
}

/**
 * The saved query cache: forecasts survive a closed browser and open offline. localStorage via
 * src/storage; the async persister, since TanStack deprecated the sync one. When the quota is
 * full, the oldest forecast goes first.
 */
export function createPersistence(storage = createQueryCacheStorage()): AppPersistence {
  const persister = createAsyncStoragePersister({
    storage,
    key: config.storage.queryCacheKey,
    retry: removeOldestQuery,
  });
  return {
    storage,
    options: {
      persister,
      maxAge: config.query.persistMaxAgeMs,
      dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
    },
  };
}
