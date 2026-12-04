import type { ReactNode } from 'react';
import { t } from '../i18n';
import styles from './Layout.module.css';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.app.title}</h1>
        <p className={styles.tagline}>{t.app.tagline}</p>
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
