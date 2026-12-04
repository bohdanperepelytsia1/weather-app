import type { ReactElement } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createQueryClient } from '../../src/app/queryClient';
import { SettingsProvider } from '../../src/features/settings/SettingsContext';

/**
 * Renders with the app's real QueryClient (same retry policy), minus the waits between retries.
 * A fresh client per test: no cached answers leak between tests. Settings are the defaults
 * (localStorage is cleared after every test).
 */
export function renderWithClient(ui: ReactElement) {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retryDelay: 0 },
  });
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <SettingsProvider>{ui}</SettingsProvider>
      </QueryClientProvider>,
    ),
  };
}
