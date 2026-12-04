import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Place } from '../domain/place';
import { readLastPlace, saveLastPlace } from '../storage/lastPlace';

/**
 * The start screen is the last opened city (docs/PLAN.md, decisions). Only a bare address
 * restores it: a link with a place wins, and a broken link still means "no place".
 */
export function useLastPlace(
  place: Place | undefined,
  choose: (place: Place, options: { replace: boolean }) => void,
): void {
  const isStart = useRef(true);

  // Before the first paint, so the empty start screen never flashes.
  useLayoutEffect(() => {
    if (!isStart.current) return;
    isStart.current = false;
    if (window.location.search !== '') return;
    const last = readLastPlace();
    // replace: the restored city is the start page itself, not a step Back can undo.
    if (last) choose(last, { replace: true });
  }, [choose]);

  useEffect(() => {
    if (place) saveLastPlace(place);
  }, [place]);
}
