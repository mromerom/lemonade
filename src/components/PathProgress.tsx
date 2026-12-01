import { Link } from 'react-router-dom';
import { curriculum, LEVELS } from '../content/curriculum';
import { currentUnit, isReached } from '../lib/path';
import { useLearner } from '../store/learnerStore';
import styles from './PathProgress.module.css';
import Mixed from './Mixed';
import { plain } from '../lib/mixed';

/**
 * The whole path as one bar: a dot per unit (its checkpoint), filled when
 * reached, ringed for the current unit, with the levels marked underneath.
 */
export default function PathProgress({ compact = false }: { compact?: boolean }) {
  const { state } = useLearner();
  const units = curriculum.units;
  const current = currentUnit(state);
  const reached = units.filter((u) => isReached(u, state)).length;
  const at = current ? units.indexOf(current) : units.length - 1;
  const fill = units.length > 1 ? at / (units.length - 1) : 1;

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ''}`}>
      <p className={styles.summary}>
        <strong>
          {reached} of {units.length} checkpoints
        </strong>
        {current && (
          <>
            {' '}
            · Now: <Mixed text={current.title} /> <span className={styles.lvl}>({current.level})</span>
          </>
        )}
      </p>
      <div className={styles.bar} style={{ gridTemplateColumns: `repeat(${units.length}, 1fr)` }}>
        <div className={styles.track} aria-hidden="true">
          <div className={styles.fill} style={{ width: `${fill * 100}%` }} />
        </div>
        <ol className={styles.dots} aria-label="Checkpoints in your curriculum">
          {units.map((u) => {
            const done = isReached(u, state);
            const isCurrent = u === current;
            const label = `${u.level}: ${plain(u.title)}. ${done ? 'Checkpoint reached' : isCurrent ? 'Current unit' : 'Not reached yet'}`;
            return (
              <li key={u.id} className={styles.dotCell}>
                <Link
                  to={`/curriculum?unit=${u.id}`}
                  className={`${styles.dot} ${done ? styles.done : ''} ${isCurrent ? styles.current : ''}`}
                  aria-label={label}
                  aria-current={isCurrent ? 'step' : undefined}
                  title={label}
                >
                  <span aria-hidden="true">{done ? '✓' : ''}</span>
                </Link>
              </li>
            );
          })}
        </ol>
        {LEVELS.map((level) => {
          const first = units.findIndex((u) => u.level === level);
          const count = units.filter((u) => u.level === level).length;
          if (first < 0) return null;
          return (
            <span
              key={level}
              className={styles.level}
              style={{ gridColumn: `${first + 1} / span ${count}` }}
              aria-hidden="true"
            >
              {level}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A small bar for progress inside one unit. */
export function UnitProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div className={styles.unitBar}>
      <div
        className={styles.unitTrack}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={label}
      >
        <div className={styles.unitFill} style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
      </div>
      <span className={styles.unitText}>
        {done} of {total} lessons done
      </span>
    </div>
  );
}
