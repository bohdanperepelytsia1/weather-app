import styles from './DataFreshness.module.css';

interface DataFreshnessProps {
  /** "Збережені дані станом на …". */
  message: string;
}

/**
 * Says how old the data on screen is, when it was saved on an earlier visit. Quiet: nothing
 * failed, the user can read on. Put it inside a role="status" region already on the page.
 */
export function DataFreshness({ message }: DataFreshnessProps) {
  return <p className={styles.freshness}>{message}</p>;
}
