/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { uk } from './src/i18n/uk.ts';

// The light theme's page color (--color-bg in src/styles/tokens.css): the splash screen and the
// title bar of the installed app. The manifest cannot read CSS variables.
const APP_BACKGROUND = '#f4f6fa';

// Every test runs in four machine time zones: city-local time must not depend on the device.
// - UTC: baseline.
// - Pacific/Kiritimati (UTC+14): device is a calendar day ahead of most cities.
// - Pacific/Pago_Pago (UTC−11, no DST): "YYYY-MM-DD" parsed as UTC midnight falls on the
//   previous local day here; positive offsets never expose that bug.
// - Europe/Kyiv (UTC+2/+3, DST): the only device zone with clock changes. A city time such as
//   03:30 on 2027-03-28 does not exist on a Kyiv device, so parsing it as a device-local Date
//   shifts it. Also the most common real device zone for this app.
// The zone cannot be switched inside a test: Node only re-reads TZ on the main thread.
const TEST_TIME_ZONES = ['UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Europe/Kyiv'];

export default defineConfig({
  plugins: [
    react(),
    // Offline, layer 1: the service worker keeps the app shell (HTML, JS, CSS, icons). It does
    // not cache API answers: forecasts are saved by the TanStack Query persister (layer 2), and
    // two caches of the same data would disagree.
    VitePWA({
      // A new version waits for the user's "Оновити" (UpdatePrompt), never mid-reading.
      registerType: 'prompt',
      // Registered from the bundle (src/app/UpdatePrompt.tsx): an inline script breaks the CSP.
      injectRegister: false,
      // No service worker in `npm run dev`: it would serve stale code while editing.
      devOptions: { enabled: false },
      // workbox.globPatterns below already takes every icon: no second copy in the precache.
      includeManifestIcons: false,
      manifest: {
        name: uk.pwa.name,
        short_name: uk.pwa.name,
        description: uk.pwa.description,
        lang: 'uk',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: APP_BACKGROUND,
        theme_color: APP_BACKGROUND,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          // The drawing stays inside the maskable safe zone: one image serves both.
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,woff2}'],
        // Any address (?lat=…&lon=…) opens the app offline: it is one page.
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // The first visit's page is taken over at once, so "Оновити" also works there. A new
        // version still waits: it activates only after the user agrees (skipWaiting on click).
        clientsClaim: true,
      },
    }),
  ],
  test: {
    // The plugin's virtual module exists only in a Vite build: a plain stand-in for tests.
    alias: {
      'virtual:pwa-register/react': fileURLToPath(
        new URL('./tests/stubs/pwaRegister.ts', import.meta.url),
      ),
    },
    projects: TEST_TIME_ZONES.map((tz) => ({
      extends: true,
      test: {
        name: `tz:${tz}`,
        environment: 'jsdom',
        setupFiles: ['./tests/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
        env: { TZ: tz },
      },
    })),
  },
});
