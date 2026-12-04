import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { ApiError } from '../api/openMeteo';
import { t } from '../i18n';
import { ErrorState } from './ErrorState';

afterEach(() => {
  onlineManager.setOnline(true);
});

function renderError(error: unknown) {
  render(
    <ErrorState title="Не вдалося" error={error} onRetry={() => undefined} isRetrying={false} />,
  );
  return screen.getByRole('alert');
}

describe('ErrorState', () => {
  it('"online" per the browser (maybe Wi-Fi without internet): a neutral network message', () => {
    const alert = renderError(new ApiError('network', 'Failed to fetch'));
    expect(alert).toHaveTextContent(t.errors.network);
  });

  it('offline: no reason under the title, the banner already gives it', () => {
    onlineManager.setOnline(false);
    const alert = renderError(new ApiError('network', 'Failed to fetch'));
    expect(alert).toHaveTextContent('Не вдалося');
    expect(alert).not.toHaveTextContent(t.errors.network);
    expect(screen.getByRole('button', { name: t.errors.retry })).toBeInTheDocument();
  });

  it('offline does not hide other reasons: the banner does not explain them', () => {
    onlineManager.setOnline(false);
    expect(renderError(new ApiError('http', 'x', { status: 429 }))).toHaveTextContent(
      t.errors.tooManyRequests,
    );
  });
});
