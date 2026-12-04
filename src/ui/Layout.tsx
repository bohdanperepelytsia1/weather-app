import type { ReactNode } from 'react';
import { CloudSun } from 'lucide-react';
import { t } from '../i18n';
import styles from './Layout.module.css';

interface LayoutProps {
  children: ReactNode;
  /** The city search: in the header row on wide screens, under it on phones. */
  search?: ReactNode;
  /** On the right of the header, e.g. the settings button. */
  headerActions?: ReactNode;
}

export function Layout({ children, search, headerActions }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <CloudSun className={styles.brandIcon} aria-hidden focusable={false} />
          <h1 className={styles.title}>{t.app.title}</h1>
        </div>
        {search !== undefined && <div className={styles.search}>{search}</div>}
        {headerActions !== undefined && <div className={styles.actions}>{headerActions}</div>}
      </header>
      <main className={styles.main}>{children}</main>
      {/* Required by the Open-Meteo licence (CC BY 4.0): quiet, but always there. */}
      <footer className={styles.footer}>
        {t.footer.attribution}{' '}
        <a href={t.footer.attributionUrl} target="_blank" rel="noopener noreferrer">
          {t.footer.attributionLinkText}
        </a>
      </footer>
    </div>
  );
}
