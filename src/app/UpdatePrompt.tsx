import { useRegisterSW } from 'virtual:pwa-register/react';
import { config } from '../config';
import { t } from '../i18n';
import { isOnline } from './online';
import styles from './UpdatePrompt.module.css';

/**
 * Registers the service worker and offers a new version when one is ready. Never applied by
 * itself (registerType 'prompt'): a page that reloads under the reader loses their place.
 * The live region is always in the DOM, only its text changes, so the offer is announced.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // A tab left open checks for a deploy now and then; offline there is nothing to ask.
      setInterval(() => {
        if (isOnline()) registration.update().catch(() => undefined);
      }, config.pwa.updateCheckMs);
    },
  });

  const update = () => {
    // workbox-window reloads only a page that had a service worker when it opened. On the very
    // first visit the new version counts as "external" and nothing would happen: reload here
    // once it takes over.
    navigator.serviceWorker?.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    void updateServiceWorker(true);
  };

  return (
    <div role="status">
      {needRefresh && (
        <div className={styles.prompt}>
          <p className={styles.message}>{t.pwa.updateAvailable}</p>
          <div className={styles.actions}>
            <button type="button" className={styles.update} onClick={update}>
              {t.pwa.update}
            </button>
            <button type="button" className={styles.later} onClick={() => setNeedRefresh(false)}>
              {t.pwa.later}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
