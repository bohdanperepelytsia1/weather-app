import { t } from '../i18n';
import styles from './RefreshNotice.module.css';

interface RefreshNoticeProps {
  /** "Не вдалося оновити. Дані станом на …". */
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}

/**
 * Quiet notice for a failed background refresh while older data stays on screen.
 * Not an alert: nothing is lost, the user can keep reading.
 */
export function RefreshNotice({ message, onRetry, isRetrying }: RefreshNoticeProps) {
  return (
    <div className={styles.notice} role="status">
      <p className={styles.message}>{message}</p>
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
