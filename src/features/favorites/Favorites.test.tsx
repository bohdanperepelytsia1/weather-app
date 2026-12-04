import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { mockApi } from '../../../tests/helpers/mockApi';
import { App } from '../../app/App';
import { placeSearch } from '../../app/placeUrl';
import { config } from '../../config';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';

const KEY = config.favorites.storageKey;
const kyiv = { name: 'Київ', region: 'Місто Київ, Україна', latitude: 50.4547, longitude: 30.5238 };
const lviv = {
  name: 'Львів',
  region: 'Львівська область, Україна',
  latitude: 49.8383,
  longitude: 24.0232,
};
const odesa = {
  name: 'Одеса',
  region: 'Одеська область, Україна',
  latitude: 46.4775,
  longitude: 30.7326,
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  mockApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function openPlace(place: typeof kyiv) {
  window.history.replaceState(null, '', `/${placeSearch(place)}`);
}

const star = () => screen.getByRole('button', { name: t.favorites.toggle });
const favoritesList = () =>
  within(screen.getByRole('region', { name: t.favorites.title })).queryByRole('list');
const favoriteNames = () =>
  within(favoritesList() ?? document.createElement('ul'))
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('span')?.textContent);

describe('favorites', () => {
  it('the star adds the open city, and the list survives a reload', () => {
    openPlace(kyiv);
    const { unmount } = render(<App />);

    expect(star()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('region', { name: t.favorites.title })).not.toBeInTheDocument();
    fireEvent.click(star());

    expect(star()).toHaveAttribute('aria-pressed', 'true');
    expect(favoriteNames()).toEqual(['Київ']);
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual([kyiv]);

    unmount();
    window.history.replaceState(null, '', '/');
    render(<App />);
    expect(favoriteNames()).toEqual(['Київ']);
  });

  it('the star again removes it', () => {
    localStorage.setItem(KEY, JSON.stringify([kyiv]));
    openPlace(kyiv);
    render(<App />);

    fireEvent.click(star());

    expect(star()).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem(KEY)).toBe('[]');
  });

  it('a favorite opens its city and is marked as the current one', async () => {
    localStorage.setItem(KEY, JSON.stringify([kyiv, lviv]));
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^Львів/ }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Львів' })).toHaveFocus();
    expect(new URLSearchParams(window.location.search).get('name')).toBe('Львів');
    expect(screen.getByRole('button', { name: /^Львів/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: /^Київ/ })).not.toHaveAttribute('aria-current');
  });

  it('removing is immediate and can be undone, back in the same position', () => {
    localStorage.setItem(KEY, JSON.stringify([kyiv, lviv, odesa]));
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: formatMessage(t.favorites.removeCity, { city: 'Львів' }),
      }),
    );

    expect(favoriteNames()).toEqual(['Київ', 'Одеса']);
    const favorites = within(screen.getByRole('region', { name: t.favorites.title }));
    expect(favorites.getByRole('status')).toHaveTextContent(
      formatMessage(t.favorites.removed, { city: 'Львів' }),
    );
    // The removed button is gone; focus is not lost.
    const undo = screen.getByRole('button', { name: t.favorites.undo });
    expect(undo).toHaveFocus();

    fireEvent.click(undo);
    expect(favoriteNames()).toEqual(['Київ', 'Львів', 'Одеса']);
  });

  it('shows a change made in another tab', () => {
    render(<App />);
    expect(screen.queryByRole('region', { name: t.favorites.title })).not.toBeInTheDocument();

    // What the browser does when another tab writes to localStorage.
    localStorage.setItem(KEY, JSON.stringify([odesa]));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });

    expect(favoriteNames()).toEqual(['Одеса']);
  });

  it('broken stored data does not break the app, and the next change replaces it', () => {
    localStorage.setItem(KEY, '{oops');
    openPlace(kyiv);
    render(<App />);

    expect(screen.getByRole('heading', { level: 2, name: 'Київ' })).toBeInTheDocument();
    fireEvent.click(star());
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual([kyiv]);
  });

  it('says so when the browser does not let favorites be saved', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    openPlace(kyiv);
    render(<App />);

    fireEvent.click(star());

    expect(favoriteNames()).toEqual(['Київ']);
    expect(screen.getByText(t.favorites.notPersistent)).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
