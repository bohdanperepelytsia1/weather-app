import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import kyiv from '../../tests/fixtures/geocoding-kyiv.json';
import { mockFetchJson } from '../../tests/helpers/fetchMock';
import { App } from './App';
import { t } from '../i18n';

afterEach(() => {
  vi.unstubAllGlobals();
});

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
    mockFetchJson(kyiv);
    render(<App />);

    fireEvent.change(screen.getByRole('searchbox', { name: t.search.label }), {
      target: { value: 'Київ' },
    });
    const list = await screen.findByRole('list', { name: t.search.resultsLabel });
    fireEvent.click(within(list).getByRole('button', { name: /Північна Дакота/ }));

    const heading = screen.getByRole('heading', { level: 2, name: 'Київ' });
    expect(heading).toHaveFocus();
    expect(screen.getByText('Північна Дакота, США')).toBeInTheDocument();
    expect(screen.queryByText(t.app.searchHint)).not.toBeInTheDocument();
  });

  it('hints what to do while nothing is chosen', () => {
    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent(t.app.searchHint);
  });
});
