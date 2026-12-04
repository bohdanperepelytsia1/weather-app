import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { mockApi } from '../../tests/helpers/mockApi';
import { mockFetch } from '../../tests/helpers/fetchMock';
import { config } from '../config';
import { t } from '../i18n';
import { App } from './App';
import { placeSearch } from './placeUrl';

const kyiv = { name: 'Київ', region: 'Місто Київ, Україна', latitude: 50.4547, longitude: 30.5238 };

/** The browser's view of the network, as navigator.onLine and online/offline events. */
let isNetworkUp = true;

function setNetwork(up: boolean) {
  isNetworkUp = up;
  act(() => {
    window.dispatchEvent(new Event(up ? 'online' : 'offline'));
  });
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  isNetworkUp = true;
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => isNetworkUp);
  const answer = mockApi().getMockImplementation();
  if (answer === undefined) throw new Error('mockApi has no implementation');
  // Offline, fetch fails the way browsers do: a TypeError, not an HTTP answer.
  mockFetch((input, init) =>
    isNetworkUp ? answer(input, init) : Promise.reject(new TypeError('Failed to fetch')),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  // onlineManager is global to the page: do not let one test's offline state leak.
  onlineManager.setOnline(true);
});

const banner = () => screen.queryByText(t.offline.banner);
const forecastLoaded = () => screen.findByRole('heading', { name: t.forecast.now });

describe('without a network', () => {
  it('opening a city ends in a clear error, not an endless loader, and loads by itself later', async () => {
    localStorage.setItem(config.storage.favoritesKey, JSON.stringify([kyiv]));
    render(<App />);
    expect(banner()).not.toBeInTheDocument();

    setNetwork(false);
    expect(banner()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Київ/ }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t.forecast.errorTitle);
    // The banner explains why; the error does not repeat it (nor is it announced twice).
    expect(screen.getAllByText(t.offline.banner)).toHaveLength(1);
    expect(alert).not.toHaveTextContent(t.offline.banner);
    expect(alert).not.toHaveTextContent(t.errors.network);
    // Offline a repeat cannot help: one attempt, no automatic retries.
    expect(fetch).toHaveBeenCalledTimes(1);

    setNetwork(true);
    expect(await forecastLoaded()).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(banner()).not.toBeInTheDocument();
  });

  it('a page opened offline also recovers when the network returns', async () => {
    isNetworkUp = false;
    window.history.replaceState(null, '', `/${placeSearch(kyiv)}`);
    render(<App />);

    expect(banner()).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(t.forecast.errorTitle);

    setNetwork(true);
    expect(await forecastLoaded()).toBeInTheDocument();
  });

  it('search says there is no internet, and "Повторити" works once it is back', async () => {
    render(<App />);
    setNetwork(false);

    fireEvent.change(screen.getByRole('searchbox', { name: t.search.label }), {
      target: { value: 'Київ' },
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t.search.errorTitle);
    expect(alert).not.toHaveTextContent(t.errors.network);
    expect(banner()).toBeInTheDocument();

    // The network is back, but the browser has not said so yet: the button must still work.
    isNetworkUp = true;
    fireEvent.click(within(alert).getByRole('button', { name: t.errors.retry }));
    expect(await screen.findByRole('button', { name: /Місто Київ/ })).toBeInTheDocument();
  });
});
