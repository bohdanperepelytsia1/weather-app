import { useEffect, useState } from 'react';

/**
 * How often the clock re-renders. A displayed "HH:mm" is at most this late; checking more often
 * would only burn battery on a phone.
 */
export const CLOCK_TICK_MS = 15_000;

/** Current time (epoch ms), refreshed every CLOCK_TICK_MS. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
