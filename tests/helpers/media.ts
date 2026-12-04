import { vi } from 'vitest';

/** jsdom has no layout: pretend the window is desktop-wide (or not) for matchMedia. */
export function stubWideScreen(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => mediaQueryList(query, wide));
}

export function mediaQueryList(query: string, matches: boolean): MediaQueryList {
  return {
    matches,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  };
}
