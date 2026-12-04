import { WifiOff } from 'lucide-react';
import { useOnline } from '../app/online';
import { t } from '../i18n';
import styles from './OfflineBanner.module.css';

/**
 * Says that the network is gone, for the whole page. The live region is always in the DOM
 * and only its text changes: screen readers do not announce a region that appears with text.
 */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status">
      {!online && (
        <p className={styles.banner}>
          <WifiOff className={styles.icon} aria-hidden />
          {t.offline.banner}
        </p>
      )}
    </div>
  );
}
