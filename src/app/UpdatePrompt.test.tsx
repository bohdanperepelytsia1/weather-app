import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { useState } from 'react';
import type { RegisterSWOptions } from 'vite-plugin-pwa/types';
import { config } from '../config';
import { t } from '../i18n';
import { UpdatePrompt } from './UpdatePrompt';

const sw = vi.hoisted(() => ({
  hasUpdate: false,
  updateServiceWorker: vi.fn<(reload?: boolean) => Promise<void>>(),
  options: undefined as RegisterSWOptions | undefined,
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options?: RegisterSWOptions) => {
    sw.options = options;
    const needRefresh = useState(sw.hasUpdate);
    const offlineReady = useState(false);
    return { needRefresh, offlineReady, updateServiceWorker: sw.updateServiceWorker };
  },
}));

beforeEach(() => {
  sw.hasUpdate = false;
  sw.updateServiceWorker.mockReset().mockResolvedValue(undefined);
  sw.options = undefined;
});

afterEach(() => {
  vi.useRealTimers();
  onlineManager.setOnline(true);
});

describe('a new version of the app', () => {
  it('is not offered while there is none, but the live region is already there', () => {
    render(<UpdatePrompt />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('is offered, and applied only when the user says so', () => {
    sw.hasUpdate = true;
    render(<UpdatePrompt />);

    expect(screen.getByRole('status')).toHaveTextContent(t.pwa.updateAvailable);
    expect(sw.updateServiceWorker).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: t.pwa.update }));
    // true: reload the page once the new service worker has taken over.
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('"Пізніше" puts the offer away without updating', () => {
    sw.hasUpdate = true;
    render(<UpdatePrompt />);

    fireEvent.click(screen.getByRole('button', { name: t.pwa.later }));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(sw.updateServiceWorker).not.toHaveBeenCalled();
  });

  it('a tab left open asks for one now and then, but not offline', () => {
    vi.useFakeTimers();
    render(<UpdatePrompt />);
    const update = vi.fn(() => Promise.resolve());
    sw.options?.onRegisteredSW?.('/sw.js', { update } as unknown as ServiceWorkerRegistration);

    vi.advanceTimersByTime(config.pwa.updateCheckMs);
    expect(update).toHaveBeenCalledTimes(1);

    onlineManager.setOnline(false);
    vi.advanceTimersByTime(config.pwa.updateCheckMs);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
