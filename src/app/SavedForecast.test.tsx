import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import kyivForecast from '../../tests/fixtures/forecast-kyiv.json';
import { mockFetch } from '../../tests/helpers/fetchMock';
import { saveForecast } from '../../tests/helpers/savedForecast';
import { config } from '../config';
import { t } from '../i18n';
import { App } from './App';
import { placeSearch } from './placeUrl';

const kyiv = { name: 'Київ', region: 'Місто Київ, Україна', latitude: 50.4547, longitude: 30.5238 };
// The fixture's forecast came at 21:30 in Kyiv on 4 December; its days are 4–10 December.
const SAVED_AT = Date.UTC(2026, 11, 4, 19, 30);
// The next afternoon in Kyiv: 4 December has passed.
const NEXT_DAY = Date.UTC(2026, 11, 5, 13, 0);
const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

let isNetworkUp = true;

/** Fetch as a browser does it: fails offline, answers with `answer` online. */
function network(answer: () => Promise<Response>) {
  return mockFetch(() =>
    isNetworkUp ? answer() : Promise.reject(new TypeError('Failed to fetch')),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  window.history.replaceState(null, '', `/${placeSearch(kyiv)}`);
  isNetworkUp = true;
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => isNetworkUp);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  onlineManager.setOnline(true);
});

const dayRows = async () => {
  const heading = await screen.findByRole('heading', { name: /^Прогноз на/ });
  const list = heading.closest('section')?.querySelector('ol');
  if (!list) throw new Error('no forecast list');
  return within(list).getAllByRole('listitem');
};
const nowSection = async () => {
  const section = (await screen.findByRole('heading', { name: t.forecast.now })).closest('section');
  if (!section) throw new Error('no current weather section');
  return section;
};

describe('a forecast saved on an earlier visit', () => {
  it('opens offline the next day: only the days ahead, each part dated', async () => {
    await saveForecast(kyiv, SAVED_AT);
    vi.setSystemTime(NEXT_DAY);
    isNetworkUp = false;
    const fetch = network(() => Promise.resolve(json(kyivForecast)));
    render(<App />);

    const rows = await dayRows();
    // Yesterday is gone, not shown as a plain "Пʼятниця" ahead.
    expect(rows[0]).toHaveTextContent(/^Сьогодні.*5 грудня/);
    expect(rows).toHaveLength(6);
    expect(screen.getByRole('heading', { name: 'Прогноз на 6 днів' })).toBeInTheDocument();
    // "Зараз" is yesterday's: it says so, with the date.
    expect(await nowSection()).toHaveTextContent('Станом на 4 грудня, 21:15 за місцевим часом');
    // The refresh failed offline: when the data is from, and a way to try again.
    expect(
      await screen.findByText(/^Не вдалося оновити\. Дані станом на 4 грудня/),
    ).toHaveTextContent('21:30');
    expect(screen.getByText(t.offline.banner)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('online, it is on screen at once with its time, until the fresh answer replaces it', async () => {
    await saveForecast(kyiv, SAVED_AT);
    vi.setSystemTime(NEXT_DAY);
    let answer: (response: Response) => void = () => undefined;
    const fetch = network(() => new Promise<Response>((resolve) => (answer = resolve)));
    render(<App />);

    await dayRows();
    const freshness = await screen.findByText(/^Дані станом на 4 грудня/);
    expect(freshness).toHaveTextContent('21:30 за місцевим часом.');
    expect(freshness.closest('[role="status"]')).not.toBeNull();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));

    const fresh = structuredClone(kyivForecast);
    fresh.current.time = '2026-12-05T15:00';
    act(() => answer(json(fresh)));
    expect(await screen.findByText('Станом на 15:00 за місцевим часом')).toBeInTheDocument();
    expect(screen.queryByText(/^Дані станом на/)).not.toBeInTheDocument();
  });

  it('when all its days have passed, it says so and offers to try again', async () => {
    await saveForecast(kyiv, SAVED_AT);
    // 11 December in Kyiv: past the fixture's last day, still within maxAge.
    vi.setSystemTime(Date.UTC(2026, 11, 11, 10, 0));
    isNetworkUp = false;
    const fresh = structuredClone(kyivForecast);
    fresh.daily.time = fresh.daily.time.map((_, index) => `2026-12-${String(11 + index)}`);
    network(() => Promise.resolve(json(fresh)));
    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t.forecast.outdatedTitle);
    expect(alert).toHaveTextContent(t.forecast.outdated);
    expect(screen.queryByRole('heading', { name: t.forecast.now })).not.toBeInTheDocument();

    // The network is back, but the page has not noticed yet: the button asks again.
    isNetworkUp = true;
    fireEvent.click(within(alert).getByRole('button', { name: t.errors.retry }));
    expect((await dayRows())[0]).toHaveTextContent(/^Сьогодні.*11 грудня/);
  });

  it('older than maxAge, it is not shown at all', async () => {
    await saveForecast(kyiv, SAVED_AT);
    vi.setSystemTime(SAVED_AT + config.query.persistMaxAgeMs + 60_000);
    isNetworkUp = false;
    network(() => Promise.resolve(json(kyivForecast)));
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(t.forecast.errorTitle);
  });
});
