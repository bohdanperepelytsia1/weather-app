import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { mockApi } from '../../tests/helpers/mockApi';
import { App } from './App';
import { config } from '../config';
import { t } from '../i18n';
import { placeSearch } from './placeUrl';

// jsdom keeps history between tests: start every test without a place in the URL.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function choose(query: string, option: RegExp) {
  fireEvent.change(screen.getByRole('searchbox', { name: t.search.label }), {
    target: { value: query },
  });
  // Wait for the option itself: while the new term loads, the previous list is still shown.
  fireEvent.click(await screen.findByRole('button', { name: option }));
}

describe('App', () => {
  it('renders the title and the Open-Meteo attribution', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: t.app.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: t.footer.attributionLinkText })).toHaveAttribute(
      'href',
      t.footer.attributionUrl,
    );
  });

  it('shows the chosen city and moves focus to it, so keyboard users are not lost', async () => {
    mockApi();
    render(<App />);

    await choose('Київ', /Північна Дакота/);

    const heading = screen.getByRole('heading', { level: 2, name: 'Київ' });
    expect(heading).toHaveFocus();
    expect(screen.getByText('Північна Дакота, США')).toBeInTheDocument();
    expect(screen.queryByText(t.app.searchHint)).not.toBeInTheDocument();
  });

  it('hints what to do while nothing is chosen', () => {
    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent(t.app.searchHint);
  });

  it('puts the chosen place into the URL and shows its weather', async () => {
    mockApi();
    render(<App />);

    await choose('Київ', /Місто Київ/);

    const params = new URLSearchParams(window.location.search);
    expect(Object.fromEntries(params)).toEqual({
      lat: '50.4547',
      lon: '30.5238',
      name: 'Київ',
      region: 'Місто Київ, Україна',
    });
    expect(await screen.findByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
    expect(document.title).toBe('Київ · Погода');
  });

  it('opens a shared link straight to the weather, without moving focus', async () => {
    mockApi();
    window.history.replaceState(
      null,
      '',
      '/?lat=50.4547&lon=30.5238&name=Київ&region=Місто Київ, Україна',
    );
    render(<App />);

    expect(screen.getByRole('heading', { level: 2, name: 'Київ' })).not.toHaveFocus();
    expect(screen.getByText('Місто Київ, Україна')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
  });

  it('Back returns to the previous city', async () => {
    mockApi();
    render(<App />);

    await choose('Київ', /Місто Київ/);
    await screen.findByRole('heading', { level: 2, name: 'Київ' });
    await choose('Springfield', /Іллінойс/);
    await screen.findByRole('heading', { level: 2, name: 'Спрингфілд' });

    window.history.back();

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Київ'),
    );
  });

  it('treats a broken link as no place, not as a crash', () => {
    window.history.replaceState(null, '', '/?lat=abc&lon=30&name=X');
    render(<App />);

    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(t.app.searchHint);
  });
});

describe('start screen', () => {
  const lviv = {
    name: 'Львів',
    region: 'Львівська область, Україна',
    latitude: 49.8383,
    longitude: 24.0232,
  };

  it('opens the last opened city, without a step for Back', async () => {
    mockApi();
    const { unmount } = render(<App />);
    await choose('Київ', /Місто Київ/);
    await screen.findByRole('heading', { level: 2, name: 'Київ' });
    unmount();

    window.history.replaceState(null, '', '/');
    const historyLength = window.history.length;
    render(<App />);

    const heading = screen.getByRole('heading', { level: 2, name: 'Київ' });
    // A restored city is not a choice: focus stays where the page starts.
    expect(heading).not.toHaveFocus();
    expect(new URLSearchParams(window.location.search).get('name')).toBe('Київ');
    expect(window.history.length).toBe(historyLength);
  });

  it('a link with a place wins over the last city', () => {
    mockApi();
    localStorage.setItem(config.storage.lastPlaceKey, JSON.stringify(lviv));
    window.history.replaceState(null, '', `/${placeSearch(kyivPlace)}`);
    render(<App />);

    expect(screen.getByRole('heading', { level: 2, name: 'Київ' })).toBeInTheDocument();
  });

  it('a broken link stays "no place", even with a last city saved', () => {
    localStorage.setItem(config.storage.lastPlaceKey, JSON.stringify(lviv));
    window.history.replaceState(null, '', '/?lat=abc&lon=30&name=X');
    render(<App />);

    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('a broken saved city means the usual empty start', () => {
    localStorage.setItem(config.storage.lastPlaceKey, JSON.stringify({ ...lviv, latitude: 999 }));
    render(<App />);

    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(t.app.searchHint);
  });
});

const kyivPlace = {
  name: 'Київ',
  region: 'Місто Київ, Україна',
  latitude: 50.4547,
  longitude: 30.5238,
};
