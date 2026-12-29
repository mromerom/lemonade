import { useState } from 'react';
import { Link } from 'react-router-dom';
import { curriculum, levels, type Level, type Unit } from '../../content/curriculum';
import { currentUnit, isReached, isVisible, nextLesson, orderVisibility, unitPath, unitProgress } from '../../lib/path';
import { dueMistakes } from '../../lib/review';
import { settingsOf } from '../../lib/settings';
import { plain } from '../../lib/mixed';
import { language } from '../../languages';
import { useLearner } from '../../store/learnerStore';
import Cited from '../Cited';
import Mixed from '../Mixed';
import Switch from '../Switch';
import TestingBar, { TestButton } from '../TestingBar';
import styles from './Curriculum.module.css';

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Getting started',
  A2: 'Everyday situations',
  B1: 'Telling stories, giving reasons',
};

/**
 * The curriculum's list: the current unit, the Overview, the recommended
 * order, and every unit by level. Beside it, on a wide screen, is the
 * Overview or the unit chosen here.
 */
export default function UnitList({ selected }: { selected?: Unit }) {
  const { state, dispatch } = useLearner();
  const current = currentUnit(state);
  const due = dueMistakes(state).length;
  // Units the recommended order hides can be shown, greyed out, to explore them.
  const [showLocked, setShowLocked] = useState(false);
  // Testing tools: the first unit the recommended order hides, to show the 70% rule.
  const firstHidden = curriculum.units.find((u) => orderVisibility(u, state) === 'hidden');

  return (
    <nav aria-label="Units" className={styles.unitNav}>
      {current && <CurrentCard unit={current} />}
      <Link to="/curriculum" className={styles.overviewRow} aria-current={selected ? undefined : 'page'}>
        <span className={styles.overviewName}>Overview</span>
        <span className={due ? styles.dueNow : styles.overviewMeta}>The Squeeze · {due ? `${due} due` : 'nothing due'}</span>
      </Link>
      <OrderLock />
      <TestingBar>
        <TestButton
          disabled={!firstHidden}
          onClick={() =>
            firstHidden &&
            dispatch({
              type: 'unitAnswers',
              answers: Array.from({ length: 10 }, (_, i) => ({ unit: firstHidden.id, correct: i < 8 })),
            })
          }
        >
          {firstHidden ? `Score 8/10 in “${plain(firstHidden.title)}”` : 'Score 8/10 in a hidden unit'}
        </TestButton>
      </TestingBar>
      {levels.map((level) => {
        const units = curriculum.units.filter((u) => u.level === level);
        const shown = units.filter((u) => isVisible(u, state) || u === selected || showLocked);
        const hidden = units.filter((u) => !isVisible(u, state)).length;
        const complete = units.filter((u) => isReached(u, state)).length;
        return (
          <section key={level} aria-labelledby={`level-${level}`}>
            <h2 id={`level-${level}`} className={styles.levelHead}>
              <span>
                {level} · {LEVEL_NAME[level]}
              </span>
              <span className={styles.levelCount}>
                {complete} of {units.length} complete
              </span>
            </h2>
            <ol className={styles.unitList}>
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

/**
 * The current unit, with the way back in: its next lesson, or, before the
 * first lesson, its page, so the learner reads what it's about first.
 */
function CurrentCard({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const lesson = nextLesson(unit, state);
  const { done } = unitProgress(unit, state);
  const [to, action] = !lesson ? [unitPath(unit.id, 'check'), 'Take the check'] : done ? [lesson.to, 'Continue'] : [unitPath(unit.id, 'about'), 'Start'];
  return (
    <article className={styles.current} aria-labelledby="current-title">
      <span className={styles.eyebrow}>Current unit · {unit.level}</span>
      <h2 id="current-title" className={styles.currentTitle}>
        <Link to={unitPath(unit.id)}>
          <Mixed text={unit.title} />
        </Link>
      </h2>
      {lesson && done > 0 && (
        <p className={styles.hint}>
          Next: {lesson.text ? <span lang={language.code}>{lesson.label}</span> : <Mixed text={lesson.label} />}
        </p>
      )}
      <Link to={to} className={`btn btn-primary ${styles.currentAction}`}>
        {action}
      </Link>
    </article>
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

/** The recommended order: on hides units the learner isn't ready for; off shows all of them. */
function OrderLock() {
  const { state, dispatch } = useLearner();
  const [info, setInfo] = useState(false);
  const { recommendedOrder } = settingsOf(state);
  const hidden = curriculum.units.filter((u) => orderVisibility(u, state) === 'hidden').length;
  return (
    <div className={styles.lock}>
      <div className={styles.lockRow}>
        <Switch
          checked={recommendedOrder}
          onChange={(on) => dispatch({ type: 'changeSettings', settings: { recommendedOrder: on } })}
          label="Recommended order"
          describedBy="lock-state"
        />
        <button
          type="button"
          className={styles.infoBtn}
          aria-expanded={info}
          aria-controls="lock-info"
          aria-label="About the recommended order"
          onClick={() => setInfo((i) => !i)}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="8" cy="4" r="1.3" fill="currentColor" />
            <path d="M8 7v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <p id="lock-state" className={styles.lockState}>
        {recommendedOrder ? `On${hidden > 0 ? ` · ${hidden} units hidden until you’re ready` : ''}` : 'Off · every unit shown'}
      </p>
      {info && (
        <div id="lock-info" role="note" className={styles.lockInfo}>
          <p>
            <Cited text={curriculum.lock} />
          </p>
          <button type="button" className="btn btn-quiet" onClick={() => setInfo(false)}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}
