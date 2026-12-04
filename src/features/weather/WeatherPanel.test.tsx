import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import kyiv from '../../../tests/fixtures/forecast-kyiv.json';
import polarNight from '../../../tests/fixtures/forecast-longyearbyen-polar-night.json';
import { mockFetch, mockFetchJson, requestedUrl } from '../../../tests/helpers/fetchMock';
import { stubWideScreen } from '../../../tests/helpers/media';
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

/** Rows of the daily forecast (the hourly strip is a list too). */
const dayRows = async (days = 7) => {
  const heading = await screen.findByRole('heading', { name: `Прогноз на ${days} днів` });
  const section = heading.closest('section');
  if (!section) throw new Error('no forecast section');
  return within(section).getAllByRole('listitem');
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
      '10 км/год, північно-західний',
      '0 мм',
      // Today's sun, once, instead of a sunrise and sunset in every forecast row.
      '07:40 – 15:55',
    ]);
    expect(card.getByText('Станом на 21:15 за місцевим часом')).toBeInTheDocument();
  });

  it('lists 7 days, labelled relative to the city date', async () => {
    mockFetchJson(kyiv);
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    expect(await screen.findByRole('heading', { name: 'Прогноз на 7 днів' })).toBeInTheDocument();
    const rows = await dayRows();
    expect(rows).toHaveLength(7);
    expect(rows[0]).toHaveTextContent(/^Сьогодні/);
    expect(rows[1]).toHaveTextContent(/^Завтра/);
    expect(rows[2]).toHaveTextContent(/^Неділя/);
    // Min and max are named for screen readers, not only shown as two bare numbers.
    expect(rows[0]).toHaveTextContent('Мінімум −2°, Максимум 2°');
    expect(rows[0]).toHaveTextContent('4 грудня · Дрібний сніг · Ймовірність опадів 58%');
    // Sunrise and sunset change by a minute a day: not repeated in every row.
    rows.forEach((row) => expect(row).not.toHaveTextContent(/\d\d:\d\d/));
  });

  it('uses the city "today", not the device one: in Auckland 4 December is already over', async () => {
    // Same data, but the place is in Auckland (UTC+13 in December): at 15:00 UTC it is
    // 04:00 on 5 December there, while a device in Kyiv is still on the 4th.
    mockFetchJson({ ...kyiv, timezone: 'Pacific/Auckland' });
    renderWithClient(<WeatherPanel coordinates={KYIV} />);

    const rows = await dayRows(6);
    // 4 December has passed in the city: not shown as a plain "Пʼятниця" ahead.
    expect(rows[0]).toHaveTextContent(/^Сьогодні.*5 грудня/);
    expect(rows[1]).toHaveTextContent(/^Завтра.*6 грудня/);
    expect(rows).toHaveLength(6);
  });

  it('shows "Полярна ніч" instead of fake sunrise times (real Longyearbyen response)', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 4, 12, 0));
    mockFetchJson(polarNight);
    renderWithClient(<WeatherPanel coordinates={{ latitude: 78.2232, longitude: 15.6267 }} />);

    const now = (await screen.findByRole('heading', { name: t.forecast.now })).closest('section');
    if (!now) throw new Error('no current weather section');
    const daylight = within(now).getByText(t.forecast.daylight).nextElementSibling;
    expect(daylight).toHaveTextContent(t.forecast.polarNight);
    expect(now).not.toHaveTextContent('00:00');
  });

  it('every day sits on one week scale: the range bars line up with the temperatures', async () => {
    mockFetchJson(kyiv);
    const { container } = renderWithClient(<WeatherPanel coordinates={KYIV} />);
    await dayRows();

    // The fixture's week runs from −6.7° (Sunday's minimum) to +1.6° (today's maximum);
    // today is −1.8°..+1.6°.
    const fills = [...container.querySelectorAll<HTMLElement>('ol li [aria-hidden] > span')];
    expect(fills).toHaveLength(7);
    const today = fills[0];
    const sunday = fills[2];
    if (!today || !sunday) throw new Error('no range bars');
    expect(parseFloat(today.style.insetInlineStart)).toBeCloseTo(((-1.8 + 6.7) / 8.3) * 100);
    expect(parseFloat(today.style.inlineSize)).toBeCloseTo(((1.6 + 1.8) / 8.3) * 100);
    expect(parseFloat(sunday.style.insetInlineStart)).toBe(0);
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

  describe('the sky behind the city and its weather now', () => {
    const withCurrent = (weatherCode: number | null, isDay: 0 | 1) => ({
      ...kyiv,
      current: { ...kyiv.current, weather_code: weatherCode, is_day: isDay },
    });
    const skyOfBlock = async (body: unknown) => {
      mockFetchJson(body);
      renderWithClient(<WeatherPanel coordinates={KYIV} header={<h2>Київ</h2>} />);
      const now = await screen.findByRole('heading', { name: t.forecast.now });
      // The city's name sits in the same block as the current weather.
      const block = now.closest('[data-sky], div');
      return { block, sky: now.closest('[data-sky]')?.getAttribute('data-sky') ?? null };
    };

    it('follows the weather now in the city (real Kyiv answer: overcast)', async () => {
      const { block, sky } = await skyOfBlock(kyiv);
      expect(sky).toBe('cloudy');
      expect(block).toContainElement(screen.getByRole('heading', { name: 'Київ' }));
    });

    it.each([
      [0, 1, 'clear'],
      [0, 0, 'night'],
      [63, 0, 'rain'],
      [73, 1, 'snow'],
      [95, 1, 'storm'],
    ] as const)('code %i, is_day %i → %s', async (code, isDay, expected) => {
      expect((await skyOfBlock(withCurrent(code, isDay))).sky).toBe(expected);
    });

    it('unknown weather keeps the plain card, no made-up sky', async () => {
      expect((await skyOfBlock(withCurrent(null, 1))).sky).toBeNull();
    });

    it('while loading there is no sky yet, but the city is already shown', () => {
      mockFetch(() => new Promise(() => undefined));
      const { container } = renderWithClient(
        <WeatherPanel coordinates={KYIV} header={<h2>Київ</h2>} />,
      );
      expect(screen.getByRole('heading', { name: 'Київ' })).toBeInTheDocument();
      expect(container.querySelector('[data-sky]')).toBeNull();
    });
  });

  it('weather icons are decorative: the weather is always written as text too', async () => {
    mockFetchJson(kyiv);
    const { container } = renderWithClient(<WeatherPanel coordinates={KYIV} />);
    await screen.findByRole('heading', { name: t.forecast.now });

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });

  it('shows the city clock, so it is visible that times are local (Kyiv vs Tokyo)', async () => {
    // 15:00 UTC: 17:00 in Kyiv, already 00:00 of the next day in Tokyo.
    mockFetchJson(kyiv);
    const { unmount } = renderWithClient(<WeatherPanel coordinates={KYIV} />);
    expect(await screen.findByText('Місцевий час 17:00')).toBeInTheDocument();
    unmount();

    mockFetchJson({ ...kyiv, timezone: 'Asia/Tokyo' });
    renderWithClient(<WeatherPanel coordinates={{ latitude: 35.6895, longitude: 139.6917 }} />);
    expect(await screen.findByText('Місцевий час 00:00')).toBeInTheDocument();
  });

  describe('a forecast day opens its hours (from the same response, no new request)', () => {
    const dayButton = async (name: RegExp) => {
      const rows = await dayRows();
      const row = rows.find((item) => name.test(item.textContent ?? ''));
      if (!row) throw new Error(`no row ${String(name)}`);
      return within(row).getAllByRole('button')[0] as HTMLElement;
    };
    const hourTimes = (section: HTMLElement) =>
      within(section)
        .getAllByRole('listitem')
        .map((item) => /\d\d:\d\d|Зараз/.exec(item.textContent ?? '')?.[0]);

    it('on a phone, the day opens right in the list; a second press closes it', async () => {
      const fetch = mockFetchJson(kyiv);
      renderWithClient(<WeatherPanel coordinates={KYIV} />);
      const tomorrow = await dayButton(/^Завтра/);
      expect(tomorrow).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(tomorrow);

      expect(tomorrow).toHaveAttribute('aria-expanded', 'true');
      const panel = document.getElementById(tomorrow.getAttribute('aria-controls') ?? '');
      if (!panel) throw new Error('no hours under the day');
      expect(within(panel).getByRole('region', { name: 'Завтра, 5 грудня — по годинах' }));
      const times = hourTimes(panel);
      expect(times).toHaveLength(24);
      expect(times[0]).toBe('00:00');
      expect(times[23]).toBe('23:00');
      expect(fetch).toHaveBeenCalledTimes(1);

      fireEvent.click(tomorrow);
      expect(tomorrow).toHaveAttribute('aria-expanded', 'false');
      expect(panel).not.toBeInTheDocument();
    });

    it('one day at a time: opening another closes the first', async () => {
      mockFetchJson(kyiv);
      renderWithClient(<WeatherPanel coordinates={KYIV} />);
      const tomorrow = await dayButton(/^Завтра/);
      const sunday = await dayButton(/^Неділя/);

      fireEvent.click(tomorrow);
      fireEvent.click(sunday);

      expect(tomorrow).toHaveAttribute('aria-expanded', 'false');
      expect(sunday).toHaveAttribute('aria-expanded', 'true');
    });

    it('today\'s hours mark the city\'s current hour as "Зараз"', async () => {
      mockFetchJson(kyiv);
      renderWithClient(<WeatherPanel coordinates={KYIV} />);
      const today = await dayButton(/^Сьогодні/);
      fireEvent.click(today);

      const panel = document.getElementById(today.getAttribute('aria-controls') ?? '');
      if (!panel) throw new Error('no hours under the day');
      // 17:00 in Kyiv: the whole day is there, and its current hour is "Зараз".
      const times = hourTimes(panel);
      expect(times).toHaveLength(24);
      expect(times[16]).toBe('16:00');
      expect(times[17]).toBe('Зараз');
    });

    it('on a desktop, the hourly section on the left shows the chosen day', async () => {
      stubWideScreen(true);
      mockFetchJson(kyiv);
      renderWithClient(<WeatherPanel coordinates={KYIV} />);
      const sunday = await dayButton(/^Неділя/);
      expect(sunday).toHaveAttribute('aria-pressed', 'false');
      expect(sunday).not.toHaveAttribute('aria-expanded');

      fireEvent.click(sunday);

      expect(sunday).toHaveAttribute('aria-pressed', 'true');
      const hourly = document.getElementById(sunday.getAttribute('aria-controls') ?? '');
      if (!hourly) throw new Error('no hourly section');
      expect(within(hourly).getByRole('heading', { level: 3 })).toHaveTextContent(
        'Неділя, 6 грудня — по годинах',
      );
      expect(hourTimes(hourly)[0]).toBe('00:00');
      // Not opened in the list as well.
      expect(within(sunday.closest('li') as HTMLElement).queryByRole('region')).toBeNull();

      // Back to the next hours; focus does not get lost with the button.
      fireEvent.click(within(hourly).getByRole('button', { name: t.forecast.showUpcoming }));
      const heading = within(hourly).getByRole('heading', { level: 3 });
      expect(heading).toHaveTextContent('Найближчі 24 години');
      expect(heading).toHaveFocus();
      expect(sunday).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('when a background refresh fails', () => {
    async function showThenFailRefresh() {
      let answer: () => Promise<Response> = () => Promise.resolve(json(kyiv));
      mockFetch(() => answer());
      const { client } = renderWithClient(<WeatherPanel coordinates={KYIV} />);
      await screen.findByRole('heading', { name: t.forecast.now });
      // The live region is there before the notice: a region that appears with text is often
      // not announced.
      expect(screen.getByRole('status')).toBeEmptyDOMElement();

      // Ten minutes later the data is stale and the network is gone.
      answer = () => Promise.reject(new TypeError('Failed to fetch'));
      await act(() => client.refetchQueries());
      // A network error is retried automatically first; the notice comes after the retries.
      await screen.findByText(/^Не вдалося оновити/);
      return { setAnswer: (next: () => Promise<Response>) => (answer = next) };
    }

    it('keeps the forecast on screen and quietly says how old it is', async () => {
      await showThenFailRefresh();

      expect(screen.getByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
      expect(await dayRows()).toHaveLength(7);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      // Saved at 15:00 UTC = 17:00 in Kyiv, shown in city time.
      expect(screen.getByRole('status')).toHaveTextContent(
        'Не вдалося оновити. Дані станом на 4 грудня о 17:00 за місцевим часом.',
      );
    });

    it('its retry button refreshes the data and the notice goes away', async () => {
      const { setAnswer } = await showThenFailRefresh();
      setAnswer(() => Promise.resolve(json(kyiv)));

      fireEvent.click(
        within(screen.getByRole('status')).getByRole('button', { name: t.errors.retry }),
      );

      await vi.waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement());
      expect(screen.getByRole('heading', { name: t.forecast.now })).toBeInTheDocument();
    });
  });
});
