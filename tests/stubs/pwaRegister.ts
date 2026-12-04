import { useState } from 'react';

/**
 * Tests stand-in for `virtual:pwa-register/react`: the plugin's virtual module exists only in a
 * Vite build. No service worker, no new version, unless a test mocks this further.
 */
export function useRegisterSW() {
  const needRefresh = useState(false);
  const offlineReady = useState(false);
  return { needRefresh, offlineReady, updateServiceWorker: () => Promise.resolve() };
}
