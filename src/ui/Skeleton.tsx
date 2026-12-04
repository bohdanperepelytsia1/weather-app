import styles from './Skeleton.module.css';

interface SkeletonProps {
  /** Announced to screen readers instead of the grey blocks. */
  label: string;
  /** Visual shape: a large card and a list of rows. */
  rows: number;
}

/** Placeholder with the shape of the content, so nothing jumps when data arrives. */
export function Skeleton({ label, rows }: SkeletonProps) {
  return (
    <div className={styles.skeleton} role="status" aria-label={label}>
      <div className={`${styles.block} ${styles.card}`} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${styles.block} ${styles.row}`} />
      ))}
    </div>
  );
}
