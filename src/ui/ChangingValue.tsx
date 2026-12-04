import styles from './ChangingValue.module.css';

/**
 * A number that fades in when it changes (other units, a refresh): the key makes a new value a
 * new element, and CSS plays its entrance. No animation library, nothing to clean up; off with
 * prefers-reduced-motion.
 */
export function ChangingValue({ value }: { value: string }) {
  return (
    <span key={value} className={styles.value}>
      {value}
    </span>
  );
}
