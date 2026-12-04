import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import kyiv from '../../../tests/fixtures/forecast-kyiv.json';
import polarNight from '../../../tests/fixtures/forecast-longyearbyen-polar-night.json';
import { mockFetch, mockFetchJson, requestedUrl } from '../../../tests/helpers/fetchMock';
import { renderWithClient } from '../../../tests/helpers/render';
import { t } from '../../i18n';
import { WeatherPanel } from './WeatherPanel';

const KYIV = { latitude: 50.4547, longitude: 30.5238 };

beforeEach(() => {
  // Only Date is faked: TanStack Query keeps its real timers.
  vi.useFakeTimers({ toFake: ['Date'] });
  // 17:00 in Kyiv on the fixture's first day.
  vi.setSystemTime(Date.UTC(2026, 11, 4, 15, 0));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const dayRows = async () => {
  const list = await screen.findByRole('list');
  return within(list).getAllByRole('listitem');
};

describe('WeatherPanel', () => {
  it('shows a labelled placeholder while loading, then the data', async () => {
    mockFetchJson(kyiv);
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    expect(screen.getByRole('status', { name: t.forecast.loading })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: t.forecast.loading })).not.toBeInTheDocument();
  });

  it('requests the forecast for the given coordinates', async () => {
    const fetch = mockFetchJson(kyiv);
    renderWithClient(<WeatherPanel coordinates={KYIV} />);
    await screen.findByRole('heading', { name: t.forecast.now });

    expect(requestedUrl(fetch).searchParams.get('latitude')).toBe('50.4547');
    expect(requestedUrl(fetch).searchParams.get('longitude')).toBe('30.5238');
  });

  it('shows current weather from the real Kyiv response, in city-local time', async () => {
    mockFetchJson(kyiv);
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    const now = (await screen.findByRole('heading', { name: t.forecast.now })).closest('section');
    if (!now) throw new Error('no current weather section');
    const card = within(now);
    expect(card.getByText('0°')).toBeInTheDocument();
    expect(card.getByText('Похмуро')).toBeInTheDocument();
    expect(card.getByText('Відчувається як −3°')).toBeInTheDocument();
    // Humidity, wind, precipitation; units are joined with a no-break space.
    expect([...now.querySelectorAll('dd')].map((dd) => dd.textContent)).toEqual([
      '92%',
      '12 км/год, північно-західний',
      '0 мм',
    ]);
    expect(card.getByText('Станом на 17:45 за місцевим часом')).toBeInTheDocument();
  });

  it('lists 7 days, labelled relative to the city date', async () => {
    mockFetchJson(kyiv);
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    expect(await screen.findByRole('heading', { name: 'Прогноз на 7 днів' })).toBeInTheDocument();
    const rows = await dayRows();
    expect(rows).toHaveLength(7);
    expect(rows[0]).toHaveTextContent('Сьогодні4 грудня');
    expect(rows[1]).toHaveTextContent('Завтра5 грудня');
    expect(rows[2]).toHaveTextContent('Неділя6 грудня');
    // Max and min are named for screen readers, not only shown as two bare numbers.
    expect(rows[0]).toHaveTextContent('Максимум 2°, Мінімум −2°');
    expect(rows[0]).toHaveTextContent('Ймовірність опадів 58%');
    expect(rows[0]).toHaveTextContent('Схід сонця 07:40');
    expect(rows[0]).toHaveTextContent('Захід сонця 15:55');
  });

  it('uses the city "today", not the device one: in Auckland 4 December is already over', async () => {
    // Same data, but the place is in Auckland (UTC+13 in December): at 15:00 UTC it is
    // 04:00 on 5 December there, while a device in Kyiv is still on the 4th.
    mockFetchJson({ ...kyiv, timezone: 'Pacific/Auckland' });
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    const rows = await dayRows();
    expect(rows[0]).toHaveTextContent('Пʼятниця4 грудня');
    expect(rows[1]).toHaveTextContent('Сьогодні5 грудня');
  });

  it('shows "Полярна ніч" instead of fake sunrise times (real Longyearbyen response)', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 4, 12, 0));
    mockFetchJson(polarNight);
    renderWithClient(<WeatherPanel coordinates={{ latitude: 78.2232, longitude: 15.6267 }} />);

    const rows = await dayRows();
    expect(rows[0]).toHaveTextContent(t.forecast.polarNight);
    expect(rows[0]).not.toHaveTextContent(t.forecast.sunrise);
    expect(rows[0]).not.toHaveTextContent('00:00');
  });

  it('shows a human error, and the retry button loads the forecast', async () => {
    let answer = json({ error: true, reason: 'Internal error' }, 503);
    mockFetch(() => Promise.resolve(answer.clone()));
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t.forecast.errorTitle);
    expect(alert).toHaveTextContent(t.errors.server);

    answer = json(kyiv);
    fireEvent.click(within(alert).getByRole('button', { name: t.errors.retry }));

    expect(await screen.findByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('weather icons are decorative: the weather is always written as text too', async () => {
    mockFetchJson(kyiv);
    const { container } = renderWithClient(<WeatherPanel coordinates={KYIV} />);
    await screen.findByRole('heading', { name: t.forecast.now });

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });
});
