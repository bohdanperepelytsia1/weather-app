import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import kyiv from '../../../tests/fixtures/geocoding-kyiv.json';
import kyivEn from '../../../tests/fixtures/geocoding-kyiv-en.json';
import notFound from '../../../tests/fixtures/geocoding-not-found.json';
import springfield from '../../../tests/fixtures/geocoding-springfield.json';
import {
  mockFetch,
  mockFetchJson,
  requestedUrl,
  type FetchMock,
} from '../../../tests/helpers/fetchMock';
import { renderWithClient } from '../../../tests/helpers/render';
import { config } from '../../config';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { CitySearch } from './CitySearch';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderSearch() {
  const onSelect = vi.fn();
  renderWithClient(<CitySearch onSelect={onSelect} />);
  const input = screen.getByRole('searchbox', { name: t.search.label });
  const type = (value: string) => fireEvent.change(input, { target: { value } });
  return { input, type, onSelect };
}

const searchedNames = (fetch: FetchMock) =>
  fetch.mock.calls.map((_, i) => requestedUrl(fetch, i).searchParams.get('name'));

describe('CitySearch', () => {
  it('sends one request after the user stops typing, not one per keystroke', async () => {
    const fetch = mockFetchJson(kyiv);
    const { type } = renderSearch();

    type('Ки');
    type('Киї');
    type('Київ');

    expect(await screen.findByRole('list', { name: t.search.resultsLabel })).toBeInTheDocument();
    expect(searchedNames(fetch)).toEqual(['Київ']);
    expect(screen.getByRole('status')).toHaveTextContent('Знайдено 10 варіантів');
  });

  it('asks for more letters and sends nothing for a too short query', async () => {
    const fetch = mockFetchJson(kyiv);
    const { type } = renderSearch();

    type('К');

    expect(screen.getByRole('status')).toHaveTextContent(t.search.tooShort);
    await new Promise((resolve) => setTimeout(resolve, config.search.debounceMs * 2));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('lets the user tell same-named places apart: region and country, coordinates for exact twins', async () => {
    mockFetchJson(kyiv);
    const { type } = renderSearch();

    type('Київ');
    const list = await screen.findByRole('list', { name: t.search.resultsLabel });
    const buttons = within(list).getAllByRole('button');

    expect(buttons).toHaveLength(10);
    expect(buttons[0]).toHaveTextContent('Київ' + 'Місто Київ, Україна');
    expect(buttons[2]).toHaveTextContent('Київ' + 'Північна Дакота, США');
    // Only the two "Київське, Миколаївська область" need coordinates.
    const withCoordinates = buttons.filter((b) => /пн\. ш\./.test(b.textContent ?? ''));
    expect(withCoordinates.map((b) => b.textContent)).toEqual([
      'КиївськеМиколаївська область, Україна47,34° пн. ш., 32,62° сх. д.',
      'КиївськеМиколаївська область, Україна47,50° пн. ш., 32,02° сх. д.',
    ]);
  });

  it('reports the selected place by id and clears the field', async () => {
    mockFetchJson(kyiv);
    const { input, type, onSelect } = renderSearch();

    type('Київ');
    const list = await screen.findByRole('list', { name: t.search.resultsLabel });
    fireEvent.click(within(list).getByRole('button', { name: /Північна Дакота/ }));

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 5689962, country: 'США' }));
    expect(input).toHaveValue('');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('explains "nothing found" with a hint instead of an empty list', async () => {
    mockFetchJson(notFound);
    const { type } = renderSearch();

    type('  zzzzqq ');

    expect(
      await screen.findByText(formatMessage(t.search.notFound, { query: 'zzzzqq' })),
    ).toBeInTheDocument();
    expect(screen.getByText(t.search.notFoundHint)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a human error and the retry button really repeats the request', async () => {
    let answer = json({ error: true, reason: 'Internal error' }, 503);
    const fetch = mockFetch(() => Promise.resolve(answer.clone()));
    const { type } = renderSearch();

    type('Київ');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t.errors.server);
    expect(alert).not.toHaveTextContent('503');
    // 1 request + config.query.retry automatic retries for a 5xx.
    expect(fetch).toHaveBeenCalledTimes(1 + config.query.retry);

    answer = json(kyiv);
    fireEvent.click(within(alert).getByRole('button', { name: t.errors.retry }));

    expect(await screen.findByRole('list', { name: t.search.resultsLabel })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2 + config.query.retry);
  });

  it('a late answer for an old query never replaces the results of a newer one', async () => {
    const pending: Array<{
      name: string | null;
      resolve: (r: Response) => void;
      signal: AbortSignal | undefined;
    }> = [];
    mockFetch(
      (input, init) =>
        new Promise<Response>((resolve) => {
          const name = new URL(String(input)).searchParams.get('name');
          pending.push({ name, resolve, signal: init?.signal ?? undefined });
        }),
    );
    const { type } = renderSearch();

    type('Київ');
    await waitFor(() => expect(pending).toHaveLength(1));
    type('Springfield');
    await waitFor(() => expect(pending).toHaveLength(2));

    const [oldRequest, newRequest] = pending;
    if (!oldRequest || !newRequest) throw new Error('expected two requests');

    // The newer request answers first, then the old one arrives late.
    newRequest.resolve(json(springfield));
    const list = await screen.findByRole('list', { name: t.search.resultsLabel });
    oldRequest.resolve(json(kyiv));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(within(list).getAllByRole('button')[0]).toHaveTextContent('Спрингфілд');
    expect(screen.queryByText('Місто Київ, Україна')).not.toBeInTheDocument();
    // The outdated request was cancelled, not just ignored.
    expect(oldRequest.signal?.aborted).toBe(true);
  });

  it('Enter searches at once, without waiting for the typing pause', async () => {
    const fetch = mockFetchJson(kyiv);
    const { input, type } = renderSearch();

    type('Київ');
    fireEvent.submit(input);

    // Well before the debounce would fire on its own.
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1), {
      timeout: config.search.debounceMs / 2,
    });
  });

  it('puts districts after places, without hiding them (real "Kyiv" response)', async () => {
    mockFetchJson(kyivEn);
    const { type } = renderSearch();

    type('Kyiv');
    const list = await screen.findByRole('list', { name: t.search.resultsLabel });
    const names = within(list)
      .getAllByRole('button')
      .map((b) => b.querySelector('span')?.textContent);

    expect(names).toHaveLength(10);
    expect(names.slice(-3)).toEqual(['Київський район', 'Київський район', 'Київський район']);
    expect(names.slice(0, -3)).not.toContain('Київський район');
  });

  describe('while a new term loads', () => {
    /** fetch that answers each search only when the test says so. */
    function controlledFetch() {
      const answers = new Map<string, (response: Response) => void>();
      mockFetch(
        (input) =>
          new Promise<Response>((resolve) => {
            answers.set(new URL(String(input)).searchParams.get('name') ?? '', resolve);
          }),
      );
      return async (name: string, body: unknown) => {
        await waitFor(() => expect(answers.has(name)).toBe(true));
        answers.get(name)?.(json(body));
      };
    }

    it('keeps the previous list on screen, dimmed and marked busy, instead of blinking', async () => {
      const answer = controlledFetch();
      const { type } = renderSearch();

      type('Київ');
      await answer('Київ', kyiv);
      const list = await screen.findByRole('list', { name: t.search.resultsLabel });
      expect(list).toHaveAttribute('aria-busy', 'false');

      type('Springfield');
      await waitFor(() => expect(list).toHaveAttribute('aria-busy', 'true'));
      // The same list element is still there: it was never removed.
      expect(screen.getByRole('list', { name: t.search.resultsLabel })).toBe(list);
      expect(screen.getByRole('status')).toHaveTextContent(t.search.searching);

      await answer('Springfield', springfield);
      await waitFor(() => expect(list).toHaveAttribute('aria-busy', 'false'));
      expect(within(list).getAllByRole('button')[0]).toHaveTextContent('Спрингфілд');
    });

    it('does not show "nothing found" from the previous term under the new one', async () => {
      const answer = controlledFetch();
      const { type } = renderSearch();

      type('zzzzqq');
      await answer('zzzzqq', notFound);
      expect(await screen.findByText(t.search.notFoundHint)).toBeInTheDocument();

      type('Київ');
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.search.searching));
      expect(screen.queryByText(t.search.notFoundHint)).not.toBeInTheDocument();
    });
  });
});
