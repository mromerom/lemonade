import styles from './ProgressBar.module.css';

/**
 * A plain bar: how much of something is done, with the count in words
 * beside it, so the bar's length is never the only way to read it.
 */
export default function ProgressBar({
  done,
  total,
  label,
  text,
}: {
  done: number;
  total: number;
  /** What the bar measures, for screen readers */
  label: string;
  /** The count in words, e.g. "2 of 2 readings · 0 of 2 exercises done" */
  text: string;
}) {
  return (
    <div className={styles.bar}>
      <div
        className={styles.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={label}
      >
        <div className={styles.fill} style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
      </div>
      <span className={styles.text}>{text}</span>
    </div>
  );
}
