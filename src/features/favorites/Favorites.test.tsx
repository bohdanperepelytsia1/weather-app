import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { mockApi } from '../../../tests/helpers/mockApi';
import { App } from '../../app/App';
import { placeSearch } from '../../app/placeUrl';
import { config } from '../../config';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';

const KEY = config.storage.favoritesKey;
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
const removeButton = (city: string) =>
  screen.getByRole('button', { name: formatMessage(t.favorites.removeCity, { city }) });
const undoButton = () => screen.queryByRole('button', { name: t.favorites.undo });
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

  it('removing with the keyboard is immediate, moves focus to Undo, and Undo restores the position', () => {
    localStorage.setItem(KEY, JSON.stringify([kyiv, lviv, odesa]));
    render(<App />);
    // The live region is there before the offer, so the offer is announced.
    expect(
      within(screen.getByRole('region', { name: t.favorites.title })).getByRole('status'),
    ).toBeEmptyDOMElement();

    // detail 0: activated with Enter or Space, not a pointer.
    fireEvent.click(removeButton('Львів'), { detail: 0 });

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

  it('removing with a pointer does not move focus', () => {
    localStorage.setItem(KEY, JSON.stringify([kyiv, lviv]));
    render(<App />);

    fireEvent.click(removeButton('Львів'), { detail: 1 });

    expect(undoButton()).toBeInTheDocument();
    expect(undoButton()).not.toHaveFocus();
  });

  describe('the undo offer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const removeLviv = (detail: number) => {
      localStorage.setItem(KEY, JSON.stringify([kyiv, lviv]));
      render(<App />);
      fireEvent.click(removeButton('Львів'), { detail });
    };
    const wait = (ms: number) => {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    };
    const offer = () =>
      within(screen.getByRole('region', { name: t.favorites.title })).getByRole('status');

    it('goes away by itself after a while', () => {
      removeLviv(1);

      wait(config.favorites.undoTimeoutMs - 1);
      expect(undoButton()).toBeInTheDocument();
      wait(1);
      expect(undoButton()).not.toBeInTheDocument();
      expect(favoriteNames()).toEqual(['Київ']);
    });

    it('stays while the pointer is over it, and gets the full time again after', () => {
      removeLviv(1);

      fireEvent.mouseEnter(offer());
      wait(config.favorites.undoTimeoutMs * 2);
      expect(undoButton()).toBeInTheDocument();

      fireEvent.mouseLeave(offer());
      wait(config.favorites.undoTimeoutMs - 1);
      expect(undoButton()).toBeInTheDocument();
      wait(1);
      expect(undoButton()).not.toBeInTheDocument();
    });

    it('stays while it has keyboard focus', () => {
      removeLviv(0);
      expect(undoButton()).toHaveFocus();

      wait(config.favorites.undoTimeoutMs * 2);
      expect(undoButton()).toBeInTheDocument();

      act(() => {
        undoButton()?.blur();
      });
      wait(config.favorites.undoTimeoutMs);
      expect(undoButton()).not.toBeInTheDocument();
    });
  });

  it('shows the region only where names repeat', () => {
    const otherOdesa = {
      name: 'Одеса',
      region: 'Техас, США',
      latitude: 31.8457,
      longitude: -102.3676,
    };
    localStorage.setItem(KEY, JSON.stringify([kyiv, odesa, otherOdesa]));
    render(<App />);

    const chip = (name: RegExp) => screen.getByRole('button', { name });
    expect(chip(/^Київ/)).toHaveAccessibleName('Київ');
    expect(chip(/Одеська область/)).toHaveAccessibleName('Одеса Одеська область, Україна');
    expect(chip(/Техас/)).toHaveAccessibleName('Одеса Техас, США');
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
