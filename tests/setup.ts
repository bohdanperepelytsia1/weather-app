import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { mediaQueryList } from './helpers/media';

// jsdom lacks these browser APIs. Minimal stand-ins: tests that care stub them further.
// A phone-sized window by default; stubWideScreen(true) for desktop.
window.matchMedia = (query: string) => mediaQueryList(query, false);

afterEach(() => {
  cleanup();
  // Favorites, settings and the last place must not leak into the next test.
  localStorage.clear();
});
