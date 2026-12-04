/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Every test runs in three machine time zones: city-local time must not depend on the device.
// - UTC: baseline.
// - Pacific/Kiritimati (UTC+14): device is a calendar day ahead of most cities.
// - Pacific/Pago_Pago (UTC−11, no DST): "YYYY-MM-DD" parsed as UTC midnight falls on the
//   previous local day here; positive offsets never expose that bug.
const TEST_TIME_ZONES = ['UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'];

export default defineConfig({
  plugins: [react()],
  test: {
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
