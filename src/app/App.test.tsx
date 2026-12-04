import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from './App';
import { t } from '../i18n';

describe('App', () => {
  it('renders the title and the Open-Meteo attribution', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: t.app.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: t.footer.attributionLinkText })).toHaveAttribute(
      'href',
      t.footer.attributionUrl,
    );
  });
});
