import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { CLOCK_TICK_MS, useNow } from './useNow';

afterEach(() => {
  vi.useRealTimers();
});

describe('useNow', () => {
  it('moves forward by itself, so a shown clock does not freeze', () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 11, 4, 21, 59, 50));
    const { result, unmount } = renderHook(() => useNow());
    const start = result.current;

    act(() => vi.advanceTimersByTime(CLOCK_TICK_MS));

    expect(result.current).toBe(start + CLOCK_TICK_MS);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
