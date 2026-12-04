import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import kyiv from '../../../tests/fixtures/forecast-kyiv.json';
import { mockFetch, mockFetchJson, requestedUrl } from '../../../tests/helpers/fetchMock';
import { renderWithClient } from '../../../tests/helpers/render';
import { config } from '../../config';
import { t } from '../../i18n';
import { WeatherPanel } from '../weather/WeatherPanel';
import { SettingsMenu } from './SettingsMenu';

const KYIV = { latitude: 50.4547, longitude: 30.5238 };
const KEY = config.storage.settingsKey;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // 17:00 in Kyiv on the fixture's first day.
  vi.setSystemTime(Date.UTC(2026, 11, 4, 15, 0));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderApp() {
  return renderWithClient(
    <>
      <SettingsMenu />
      <WeatherPanel coordinates={KYIV} />
    </>,
  );
}

const loaded = () => screen.findByRole('heading', { name: t.forecast.now });
const openSettings = () => fireEvent.click(screen.getByRole('button', { name: t.settings.open }));
const choose = (group: string, option: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: group })).getByRole('radio', { name: option }),
  );

describe('settings', () => {
  it('open in a window over the page, showing the current choices', async () => {
    mockFetchJson(kyiv);
    renderApp();
    await loaded();

    // An icon button: no visible text, but a name for screen readers.
    const button = screen.getByRole('button', { name: t.settings.open });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    openSettings();
    const dialog = screen.getByRole('dialog', { name: t.settings.title });
    const temperature = within(dialog).getByRole('group', { name: t.settings.temperature });
    expect(within(temperature).getByRole('radio', { name: '°C' })).toBeChecked();
    const days = screen.getByRole('group', { name: t.settings.days });
    expect(within(days).getByRole('radio', { name: '7 днів' })).toBeChecked();
    // Plural forms, not "16 дні".
    expect(within(days).getByRole('radio', { name: '3 дні' })).toBeInTheDocument();
    const hours = screen.getByRole('group', { name: t.settings.hours });
    expect(within(hours).getByRole('radio', { name: '24 години' })).toBeChecked();
  });

  it('a choice reloads the forecast in the new units and is remembered', async () => {
    const fetch = mockFetchJson(kyiv);
    renderApp();
    await loaded();
    expect(requestedUrl(fetch).searchParams.get('temperature_unit')).toBe('celsius');

    openSettings();
    choose(t.settings.temperature, '°F');
    choose(t.settings.windSpeed, 'м/с');
    choose(t.settings.days, '14 днів');

    await vi.waitFor(() =>
      expect(
        requestedUrl(fetch, fetch.mock.calls.length - 1).searchParams.get('forecast_days'),
      ).toBe('14'),
    );
    const last = requestedUrl(fetch, fetch.mock.calls.length - 1).searchParams;
    expect(last.get('temperature_unit')).toBe('fahrenheit');
    expect(last.get('wind_speed_unit')).toBe('ms');
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toMatchObject({
      temperatureUnit: 'fahrenheit',
      windSpeedUnit: 'ms',
      days: 14,
    });
    // The value is labelled in the unit it was requested in.
    const now = (await loaded()).closest('section');
    if (!now) throw new Error('no current weather section');
    expect(await within(now).findByText(/^10 м\/с/)).toBeInTheDocument();
  });

  // Every option is part of the cache key: otherwise the °C answer would be shown as °F.
  it.each([
    [t.settings.temperature, '°F', 'temperature_unit', 'fahrenheit'],
    [t.settings.windSpeed, 'вуз.', 'wind_speed_unit', 'kn'],
    [t.settings.precipitation, 'дюйми', 'precipitation_unit', 'inch'],
    [t.settings.days, '3 дні', 'forecast_days', '3'],
  ])('choosing only %s → %s asks the API again', async (group, option, param, value) => {
    const fetch = mockFetchJson(kyiv);
    renderApp();
    await loaded();
    openSettings();

    choose(group, option);

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(requestedUrl(fetch, 1).searchParams.get(param)).toBe(value);
  });

  it('while the new units load, the old numbers stay, dimmed and still in their own units', async () => {
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
    let answerSecond: (response: Response) => void = () => undefined;
    const fetch = mockFetch(() =>
      fetch.mock.calls.length === 1
        ? Promise.resolve(json(kyiv))
        : new Promise<Response>((resolve) => (answerSecond = resolve)),
    );
    const { container } = renderApp();
    const now = (await loaded()).closest('section');
    if (!now) throw new Error('no current weather section');

    openSettings();
    choose(t.settings.windSpeed, 'м/с');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));

    // No loading flash: the old answer is there, labelled with the units it came in.
    expect(within(now).getByText(/^10 км\/год/)).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();

    answerSecond(json({ ...kyiv, current: { ...kyiv.current, wind_speed_10m: 2.9 } }));
    expect(await within(now).findByText(/^3 м\/с/)).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('while °F loads, the °C bars keep their °C colors', async () => {
    const fetch = mockFetch(() =>
      fetch.mock.calls.length === 1
        ? Promise.resolve(
            new Response(JSON.stringify(kyiv), { headers: { 'Content-Type': 'application/json' } }),
          )
        : new Promise<Response>(() => undefined),
    );
    const { container } = renderApp();
    await loaded();

    openSettings();
    choose(t.settings.temperature, '°F');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));

    // Today's maximum is +1.6 °C, "cool"; read as °F it would be deep frost.
    const today = container.querySelector<HTMLElement>('ol li [aria-hidden] > span');
    expect(today?.style.getPropertyValue('--range-to')).toBe('var(--color-temp-cool)');
  });

  it('stored settings apply from the first request', async () => {
    localStorage.setItem(KEY, JSON.stringify({ precipitationUnit: 'inch', hours: 12 }));
    const fetch = mockFetchJson(kyiv);
    renderApp();
    await loaded();

    expect(requestedUrl(fetch).searchParams.get('precipitation_unit')).toBe('inch');
    expect(fetch).toHaveBeenCalledTimes(1);
    const hourly = screen.getByRole('heading', { name: 'Найближчі 12 годин' }).closest('section');
    if (!hourly) throw new Error('no hourly section');
    expect(within(hourly).getAllByRole('listitem')).toHaveLength(12);
  });

  it('colors the range bars by what the numbers mean in the chosen unit', async () => {
    // The same numbers as the Kyiv fixture (about 0..+2), but now they are °F: deep frost.
    localStorage.setItem(KEY, JSON.stringify({ temperatureUnit: 'fahrenheit' }));
    mockFetchJson(kyiv);
    const { container } = renderApp();
    await loaded();

    const today = container.querySelector<HTMLElement>('ol li [aria-hidden] > span');
    expect(today?.style.getPropertyValue('--range-to')).toBe('var(--color-temp-frost)');
  });

  describe('the window closes, and focus goes back to the settings button', () => {
    async function openWindow() {
      mockFetchJson(kyiv);
      renderApp();
      await loaded();
      openSettings();
      return screen.getByRole('dialog', { name: t.settings.title });
    }
    const expectClosed = () => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: t.settings.open })).toHaveFocus();
    };

    it('by the × button', async () => {
      const dialog = await openWindow();
      fireEvent.click(within(dialog).getByRole('button', { name: t.settings.close }));
      expectClosed();
    });

    it('by Escape', async () => {
      await openWindow();
      const celsius = screen.getByRole('radio', { name: '°C' });
      celsius.focus();
      fireEvent.keyDown(celsius, { key: 'Escape' });
      expectClosed();
    });

    it('by a click outside the window (on the backdrop), but not by a click inside', async () => {
      const dialog = await openWindow();
      fireEvent.click(within(dialog).getByRole('heading', { name: t.settings.title }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      // The backdrop belongs to the <dialog> element itself.
      fireEvent.click(dialog);
      expectClosed();
    });
  });

  it('says when the browser will not keep them', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    mockFetchJson(kyiv);
    renderApp();
    await loaded();
    openSettings();

    choose(t.settings.hours, '48 годин');

    expect(await screen.findByText(t.settings.notPersistent)).toBeInTheDocument();
    // Still applied for this tab.
    expect(
      within(screen.getByRole('group', { name: t.settings.hours })).getByRole('radio', {
        name: '48 годин',
      }),
    ).toBeChecked();
    setItem.mockRestore();
  });
});
