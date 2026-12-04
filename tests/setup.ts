import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  // Favorites, settings and the last place must not leak into the next test.
  localStorage.clear();
});
