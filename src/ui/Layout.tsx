import type { ReactNode } from 'react';
import { t } from '../i18n';
import styles from './Layout.module.css';

interface LayoutProps {
  children: ReactNode;
  /** Next to the app name, e.g. the settings button; may add a full-width row under it. */
  headerActions?: ReactNode;
}

export function Layout({ children, headerActions }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.app.title}</h1>
        {headerActions}
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        {t.footer.attribution}{' '}
        <a href={t.footer.attributionUrl} target="_blank" rel="noopener noreferrer">
          {t.footer.attributionLinkText}
        </a>
      </footer>
    </div>
  );
}
