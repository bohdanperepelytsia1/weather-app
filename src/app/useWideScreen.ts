import { useSyncExternalStore } from 'react';

/**
 * The desktop breakpoint from tokens.css: there the current weather and the forecast sit side
 * by side, and a chosen day's hours fill the left column. Change both together.
 */
export const WIDE_SCREEN_QUERY = '(min-width: 960px)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE_SCREEN_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const getSnapshot = () => window.matchMedia(WIDE_SCREEN_QUERY).matches;

/** True on a desktop-wide window; follows resizing and rotation. */
export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
