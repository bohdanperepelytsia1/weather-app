import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

/**
 * One answer to "is there a network" for the whole app: TanStack Query's onlineManager, which
 * also decides when to refetch on reconnect. It follows the browser's online/offline events
 * but starts as "online", so a page opened offline would never see a change when the network
 * returns, and nothing would reload. Seed it from navigator.onLine first.
 *
 * navigator.onLine is reliable only as false: there is no network at all. true only means some
 * network interface is up (Wi-Fi with a dead provider is "online"). So the app draws
 * conclusions only from false: the banner, no automatic retries, no "no internet" wording.
 * true never claims the internet works; a failed request is described neutrally.
 */
export function syncOnlineState(): void {
  onlineManager.setOnline(navigator.onLine);
}

/** false: certainly offline. true: maybe online, see above. */
export function isOnline(): boolean {
  return onlineManager.isOnline();
}

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, isOnline);
}
