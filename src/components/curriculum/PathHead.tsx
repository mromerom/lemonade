import { useState } from 'react';
import { curriculum, levels } from '../../content/curriculum';
import { checkpoints, currentUnit, DEMO_CHECKPOINTS, orderVisibility, placementOf, PLACEMENTS } from '../../lib/path';
import { plain } from '../../lib/mixed';
import { settingsOf } from '../../lib/settings';
import { language } from '../../languages';
import { useLearner } from '../../store/learnerStore';
import Cited from '../Cited';
import LevelBars from '../LevelBars';
import PathProgress from '../PathProgress';
import Placement from '../Placement';
import Switch from '../Switch';
import TestingBar, { TestButton } from '../TestingBar';
import styles from './Curriculum.module.css';

/**
 * The top of the curriculum page: its title, what it follows, and the
 * recommended order switch.
 */
export function CurriculumHead() {
  return (
    <header className={styles.head}>
      <div>
        <h1 className={styles.h1}>Curriculum</h1>
        <p className={styles.standard}>
          <Cited text={curriculum.intro} />
        </p>
      </div>
      <OrderLock />
    </header>
  );
}

/** Where the learner is on the path: the checkpoints, the starting point, and what the levels mean. */
export function WhereYouAre() {
  const { state, dispatch } = useLearner();
  const current = currentUnit(state);
  const reached = [...checkpoints(state)];
  const [placing, setPlacing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Testing tools: the first unit the recommended order hides, to show the 70% rule.
  const firstHidden = curriculum.units.find((u) => orderVisibility(u, state) === 'hidden');
  return (
    <section aria-label="Where you are" className={`${styles.card} ${styles.where}`}>
      <TestingBar note="Checkpoints come from passing a unit's check; these set them directly.">
        <TestButton
          disabled={!current}
          onClick={() => current && dispatch({ type: 'setCheckpoints', ids: [...reached, current.id] })}
        >
          Reach this checkpoint
        </TestButton>
        <TestButton disabled={!reached.length} onClick={() => dispatch({ type: 'setCheckpoints', ids: reached.slice(0, -1) })}>
          Undo last checkpoint
        </TestButton>
        <TestButton onClick={() => dispatch({ type: 'setCheckpoints', ids: DEMO_CHECKPOINTS })}>Example checkpoints</TestButton>
        <TestButton onClick={() => dispatch({ type: 'addWeekLaterExamples' })}>Add two “back in 7 days” mistakes</TestButton>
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
        {PLACEMENTS.length > 1 && (
          <TestButton
            onClick={() => {
              dispatch({ type: 'resetPlacement' });
              setDismissed(false);
            }}
          >
            Ask the starting point again
          </TestButton>
        )}
      </TestingBar>
      {settingsOf(state).recommendedOrder ? <PathProgress /> : <LevelBars />}
      {/* A language with no starting points to choose from doesn't ask. */}
      {PLACEMENTS.length > 1 && (
        <>
          <p className={styles.startLine}>
            {placementOf(state) ? <>You said: “{placementOf(state)?.label}.” </> : null}
            <button type="button" className={styles.linkBtn} onClick={() => setPlacing(true)}>
              {placementOf(state) ? 'Change' : 'Tell us where you’re starting'}
            </button>
          </p>
          <Placement
            open={placing || (!!state.onboarded && !placementOf(state) && !dismissed)}
            onClose={() => {
              setPlacing(false);
              setDismissed(true);
            }}
          />
        </>
      )}
      <details className={styles.disclosure}>
        <summary>About levels and checkpoints</summary>
        <p>
          The levels ({levels.join(', ')}) are only a reference for how the path is organized, following{' '}
          {language.phrases.levelsFrom}. Finishing a level here doesn’t mean you have that level officially: only{' '}
          {language.phrases.exam} can say that.
        </p>
        <p>
          Each dot is a checkpoint. You reach it by completing the unit: passing its check, which has three parts (fill
          in the blank, Proofread, and writing sentences). With the recommended order off, each level shows a plain bar of the units you’ve completed instead.
        </p>
      </details>
    </section>
  );
}

/** Every source the curriculum cites, at the bottom of the page. */
export function References() {
  return (
    <details className={styles.refs}>
      <summary>
        <h2 className={styles.h2}>References</h2>
        <span className={styles.refsCount}>{Object.keys(curriculum.sources).length} sources</span>
      </summary>
      <ul>
        {Object.entries(curriculum.sources)
          .sort(([, a], [, b]) => a.localeCompare(b))
          .map(([key, ref]) => (
            <li key={key} id={`ref-${key}`} tabIndex={-1}>
              {ref}
            </li>
          ))}
      </ul>
    </details>
  );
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
