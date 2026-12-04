import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  persistQueryClientRestore,
  persistQueryClientSave,
} from '@tanstack/react-query-persist-client';
import { saveForecast } from '../../tests/helpers/savedForecast';
import { config } from '../config';
import { createPersistence } from './persister';
import { createQueryClient } from './queryClient';

const KYIV = { latitude: 50.4547, longitude: 30.5238 };
const SAVED_AT = Date.UTC(2026, 11, 4, 19, 30);
const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function restore() {
  const client = createQueryClient();
  await persistQueryClientRestore({ queryClient: client, ...createPersistence().options });
  return client;
}

const forecasts = (client: ReturnType<typeof createQueryClient>) =>
  client.getQueryCache().findAll({ queryKey: ['forecast'] });

describe('the saved query cache', () => {
  it('keeps a forecast under its own key, for the next visit', async () => {
    await saveForecast(KYIV, SAVED_AT);
    expect(localStorage.getItem(config.storage.queryCacheKey)).toContain('Europe/Kyiv');

    vi.setSystemTime(SAVED_AT + MINUTE);
    const [saved] = forecasts(await restore());
    expect(saved?.queryKey.slice(0, 3)).toEqual(['forecast', KYIV.latitude, KYIV.longitude]);
    expect(saved?.state.data).toMatchObject({ receivedAt: SAVED_AT });
  });

  it('keeps only forecasts that came in: no search answers, no failed requests', async () => {
    vi.setSystemTime(SAVED_AT);
    const client = createQueryClient();
    client.setQueryData(['search', 'Київ'], [{ name: 'Київ' }]);
    await client
      .fetchQuery({
        queryKey: ['forecast', 1, 2],
        queryFn: () => Promise.reject(new Error('offline')),
        retry: false,
      })
      .catch(() => undefined);
    await persistQueryClientSave({ queryClient: client, ...createPersistence().options });

    const restored = await restore();
    expect(restored.getQueryCache().getAll()).toHaveLength(0);
  });

  it('forgets a forecast older than maxAge: there is little left in it to show', async () => {
    await saveForecast(KYIV, SAVED_AT);

    vi.setSystemTime(SAVED_AT + config.query.persistMaxAgeMs + MINUTE);
    expect(forecasts(await restore())).toHaveLength(0);
    expect(localStorage.getItem(config.storage.queryCacheKey)).toBeNull();
  });

  it('the query cache keeps data at least as long as it is saved', () => {
    const { gcTime } = createQueryClient().getDefaultOptions().queries ?? {};
    expect(gcTime).toBeGreaterThanOrEqual(config.query.persistMaxAgeMs);
  });
});
