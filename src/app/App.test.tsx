import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import forecastKyiv from '../../tests/fixtures/forecast-kyiv.json';
import kyiv from '../../tests/fixtures/geocoding-kyiv.json';
import springfield from '../../tests/fixtures/geocoding-springfield.json';
import { mockFetch } from '../../tests/helpers/fetchMock';
import { config } from '../config';
import { App } from './App';
import { t } from '../i18n';

// jsdom keeps history between tests: start every test without a place in the URL.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Geocoding answers by name, the forecast answers with the real Kyiv response. */
function mockApi() {
  return mockFetch((input) => {
    const url = new URL(String(input));
    const body = url.href.startsWith(config.api.forecastUrl)
      ? forecastKyiv
      : url.searchParams.get('name') === 'Springfield'
        ? springfield
        : kyiv;
    return Promise.resolve(
      new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }),
    );
  });
}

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
