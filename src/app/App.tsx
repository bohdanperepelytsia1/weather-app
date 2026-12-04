import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { t } from '../i18n';
import { Layout } from '../ui/Layout';
import { createQueryClient } from './queryClient';

export function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <Layout>
        <p>{t.app.searchHint}</p>
      </Layout>
    </QueryClientProvider>
  );
}
