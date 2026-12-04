import type { ReactElement } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createQueryClient } from '../../src/app/queryClient';

/**
 * Renders with the app's real QueryClient (same retry policy), minus the waits between retries.
 * A fresh client per test: no cached answers leak between tests.
 */
export function renderWithClient(ui: ReactElement) {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retryDelay: 0 },
  });
  return { client, ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>) };
}
