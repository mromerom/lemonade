import { curriculum, LEVELS } from '../content/curriculum';
import { isReached } from '../lib/path';
import { useLearner } from '../store/learnerStore';
import ProgressBar from './ProgressBar';
import styles from './LevelBars.module.css';

/** With the recommended order off: one plain bar per level, of the units completed. */
export default function LevelBars() {
  const { state } = useLearner();
  return (
    <ul className={styles.bars}>
      {LEVELS.map((level) => {
        const units = curriculum.units.filter((u) => u.level === level);
        const done = units.filter((u) => isReached(u, state)).length;
        return (
          <li key={level} className={styles.bar}>
            <span className={styles.level}>{level}</span>
            <ProgressBar done={done} total={units.length} label={`${level} units completed`} text={`${done} of ${units.length} units`} />
          </li>
        );
      })}
    </ul>
  );
}
