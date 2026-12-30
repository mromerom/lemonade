import { useState } from 'react';
import { Link } from 'react-router-dom';
import { curriculum, levels, type Level, type Unit } from '../../content/curriculum';
import { currentUnit, isReached, isVisible, orderVisibility, unitPath } from '../../lib/path';
import { useLearner } from '../../store/learnerStore';
import Mixed from '../Mixed';
import styles from './Curriculum.module.css';

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Getting started',
  A2: 'Everyday situations',
  B1: 'Telling stories, giving reasons',
};

/**
 * The curriculum's list: every unit, by level, each level opening and closing
 * on its own; the current unit's level (and the open unit's) start open.
 */
export default function UnitList({ selected }: { selected?: Unit }) {
  const { state } = useLearner();
  const current = currentUnit(state);
  // Units the recommended order hides can be shown, greyed out, to explore them.
  const [showLocked, setShowLocked] = useState(false);
  const [toggled, setToggled] = useState<Partial<Record<Level, boolean>>>({});
  const startsOpen = (level: Level) => level === current?.level || level === selected?.level;

  return (
    <nav aria-label="Units" className={styles.unitNav}>
      {levels.map((level) => {
        const units = curriculum.units.filter((u) => u.level === level);
        const shown = units.filter((u) => isVisible(u, state) || u === selected || showLocked);
        const hidden = units.filter((u) => !isVisible(u, state)).length;
        const complete = units.filter((u) => isReached(u, state)).length;
        const open = toggled[level] ?? startsOpen(level);
        return (
          <section key={level} className={styles.level}>
            <h2 className={styles.levelHead}>
              <button
                type="button"
                className={styles.levelToggle}
                aria-expanded={open}
                aria-controls={`level-${level}`}
                onClick={() => setToggled((t) => ({ ...t, [level]: !open }))}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" className={styles.chevron}>
                  <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className={styles.levelName}>
                  {level} · {LEVEL_NAME[level]}
                </span>
                <span className={styles.levelCount}>
                  {complete} of {units.length} complete
                </span>
              </button>
            </h2>
            <ol id={`level-${level}`} className={styles.unitList} hidden={!open}>
              {shown.map((u) => (
                <li key={u.id}>
                  <Link
                    to={unitPath(u.id)}
                    className={`${styles.unitBtn} ${isVisible(u, state) ? '' : styles.unitLocked}`}
                    aria-current={u === selected ? 'page' : undefined}
                  >
                    <StatusIcon unit={u} />
                    <span className={styles.unitName}>
                      <span>
                        <Mixed text={u.title} />
                      </span>
                      <VisibilityTag unit={u} />
                    </span>
                  </Link>
                </li>
              ))}
              {hidden > 0 && (
                <li className={styles.hiddenNote}>
                  {showLocked ? `${hidden} locked by the recommended order. ` : `${hidden} more hidden by the recommended order. `}
                  <button type="button" className={styles.linkBtn} aria-expanded={showLocked} onClick={() => setShowLocked((v) => !v)}>
                    {showLocked ? 'Hide them' : 'Show them'}
                  </button>
                </li>
              )}
            </ol>
          </section>
        );
      })}
    </nav>
  );
}

function StatusIcon({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const reached = isReached(unit, state);
  const current = currentUnit(state) === unit;
  return (
    <span className={`${styles.icon} ${reached ? styles.iconDone : ''} ${current ? styles.iconCurrent : ''}`}>
      <span aria-hidden="true">{reached ? '✓' : ''}</span>
      <span className="sr-only">{reached ? 'Complete: ' : current ? 'Current unit: ' : ''}</span>
    </span>
  );
}

/** Why a unit is showing when the recommended order would otherwise hide it. */
function VisibilityTag({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  if (isReached(unit, state)) return null;
  const label = {
    claimed: 'you’ve touched on it',
    earned: 'you scored 70%+',
    unlocked: 'you passed its unlock assessment',
    hidden: 'locked',
    open: null,
    always: null,
  }[orderVisibility(unit, state)];
  return label ? <span className={styles.visTag}>{label}</span> : null;
}
