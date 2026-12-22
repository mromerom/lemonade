import type { ReactNode } from 'react';
import styles from './Switch.module.css';

/**
 * An on/off switch: a button with role="switch", so screen readers announce
 * it as on or off. `icon` goes before the label, `state` after the track
 * (e.g. "On · 3 hidden").
 */
export default function Switch({
  checked,
  onChange,
  label,
  icon,
  state,
  describedBy,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  icon?: ReactNode;
  state?: ReactNode;
  /** Id of the text that explains the switch */
  describedBy?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={describedBy}
      className={styles.switch}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      <span className={styles.label}>{label}</span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      {state !== undefined && <span className={styles.state}>{state}</span>}
    </button>
  );
}
