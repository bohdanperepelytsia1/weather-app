/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tests run twice in different machine time zones: city-local time must not depend on the device.
const TEST_TIME_ZONES = ['UTC', 'Pacific/Kiritimati'];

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
