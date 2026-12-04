import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

/**
 * One answer to "is there a network" for the whole app: TanStack Query's onlineManager, which
 * also decides when to refetch on reconnect. It follows the browser's online/offline events
 * but starts as "online", so a page opened offline would never see a change when the network
 * returns, and nothing would reload. Seed it from navigator.onLine first.
 */
export function syncOnlineState(): void {
  onlineManager.setOnline(navigator.onLine);
}

export function isOnline(): boolean {
  return onlineManager.isOnline();
}

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, isOnline);
}
