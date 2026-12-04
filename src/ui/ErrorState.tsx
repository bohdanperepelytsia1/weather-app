import { useOnline } from '../app/online';
import { isApiError } from '../api/openMeteo';
import { describeError } from '../i18n/errors';
import { t } from '../i18n';
import styles from './ErrorState.module.css';

interface ErrorStateProps {
  /** What failed, in user terms: "Не вдалося виконати пошук". */
  title: string;
  error: unknown;
  /** Must really start the request again (e.g. query.refetch). */
  onRetry: () => void;
  isRetrying: boolean;
}

/** Inline error with a retry button. Stays visible until the request succeeds. */
export function ErrorState({ title, error, onRetry, isRetrying }: ErrorStateProps) {
  const isOnline = useOnline();
  // Offline, OfflineBanner already explains a network error: repeating it here would show and
  // announce the same words twice. The title and the retry button are enough.
  const explainedByBanner = !isOnline && isApiError(error) && error.kind === 'network';
  return (
    <div className={styles.error} role="alert">
      <p className={styles.title}>{title}</p>
      {!explainedByBanner && <p className={styles.message}>{describeError(error)}</p>}
      <button
        type="button"
        className={styles.retry}
        onClick={() => {
          if (!isRetrying) onRetry();
        }}
        aria-disabled={isRetrying}
      >
        {isRetrying ? t.errors.retrying : t.errors.retry}
      </button>
    </div>
  );
}
