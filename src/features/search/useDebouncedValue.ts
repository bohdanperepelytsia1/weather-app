import { useCallback, useEffect, useState } from 'react';

/**
 * `value` after it has stopped changing for `delayMs`.
 * `flush` applies the latest value at once (e.g. the user pressed Enter).
 */
export function useDebouncedValue<T>(value: T, delayMs: number): [T, () => void] {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  const flush = useCallback(() => setDebounced(value), [value]);
  return [debounced, flush];
}
