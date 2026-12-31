import { useRef, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { citations, curriculum, type Unit } from '../../content/curriculum';
import { currentUnit, isReached, isVisible, unitPath, unitPractice, unitProgress, type UnitNavState, type UnitTab } from '../../lib/path';
import { dueMistakes, whenLabel } from '../../lib/review';
import { unitCheckState, unitMistakes } from '../../lib/unitCheck';
import { plain } from '../../lib/mixed';
import { useStressMarks } from '../../lib/useStressMarks';
import { useLearner } from '../../store/learnerStore';
import type { LearnerState } from '../../types';
import BackLink from '../BackLink';
import Cited from '../Cited';
import Glossed from '../Glossed';
import Lang from '../Lang';
import Mixed from '../Mixed';
import { Explanation, Provenance } from './Explanation';
import Pointers from './Pointers';
import UnitReadings, { LockedBlock } from './UnitReadings';
import styles from './Curriculum.module.css';

const TABS: { id: UnitTab; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'practice', label: 'Practice' },
  { id: 'check', label: 'Check' },
];

const unitById = (id: string) => curriculum.units.find((u) => u.id === id);

/**
 * A unit's page (/curriculum/unit/:unitId): the unit, its readings to pick
 * from, then three tabs: what it's about and how it works, its exercises, and
 * its check.
 */
export default function UnitPage({ unit }: { unit: Unit }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'about';
  const tabRefs = useRef<Partial<Record<UnitTab, HTMLButtonElement | null>>>({});

  const choose = (id: UnitTab) => setParams({ tab: id }, { replace: true });
  // Arrow keys move between tabs, as in any tab list.
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length].id;
    choose(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <article className={styles.unitPage} aria-labelledby="unit-title">
      <div className={styles.phoneOnly}>
        <BackLink to="/curriculum" label="Curriculum" />
      </div>
      <UnitCard unit={unit} />
      <UnitReadings unit={unit} />
      <div role="tablist" aria-label="About this unit" className={styles.tabs} onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === tab}
            aria-controls="unit-panel"
            tabIndex={t.id === tab ? 0 : -1}
            className={styles.tab}
            onClick={() => choose(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="unit-panel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
        {tab === 'about' && <About unit={unit} />}
        {tab === 'practice' && <Practice unit={unit} />}
        {tab === 'check' && <CheckBlock unit={unit} />}
      </div>
    </article>
  );
}

/** The unit open on the page, highlighted: where it sits on the path, what it's about, how far along it is. */
/**
 * The unit open, between arrows to the units before and after it. Stepping
 * through them highlights each in the list beside, which shows where to
 * find them all. The arrows sit outside the card, so that a lone › reads as
 * "next unit", not as "go".
 */
function UnitCard({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  const { done, total } = unitProgress(unit, state);
  const canChoose = !isReached(unit, state) && currentUnit(state) !== unit && isVisible(unit, state);
  const { previous, next } = neighbours(unit, state);
  return (
    <div className={styles.unitStepper}>
      <UnitStep to={previous} direction="previous" />
      <section aria-labelledby="unit-title" className={styles.unitCard}>
        <p className={styles.eyebrow}>{eyebrow(unit, state)}</p>
        <h2 id="unit-title" className={styles.unitTitle}>
          <Mixed text={unit.title} />
        </h2>
        <p className={styles.unitSummary}>
          <Mixed text={unit.about} />
        </p>
        {total > 0 && (
          <p className={styles.unitDone}>
            {done} of {total} lessons done
          </p>
        )}
        {canChoose && (
          <button type="button" className={`btn ${styles.makeCurrent}`} onClick={() => dispatch({ type: 'setCurrentUnit', id: unit.id })}>
            Make this my current unit
          </button>
        )}
      </section>
      <UnitStep to={next} direction="next" />
    </div>
  );
}

/** The units before and after this one that the list shows: with the recommended order on, the ones it hasn't hidden. */
function neighbours(unit: Unit, state: LearnerState): { previous?: Unit; next?: Unit } {
  const shown = curriculum.units.filter((u) => u === unit || isVisible(u, state));
  const i = shown.indexOf(unit);
  return { previous: shown[i - 1], next: shown[i + 1] };
}

/** Navigation state that says the unit was reached by an arrow: the page then stays where it is (see Path). */
const STEPPED: UnitNavState = { stepped: true };

/** An arrow to the unit before or after; a blank of the same size at either end, so the card keeps its shape. */
function UnitStep({ to, direction }: { to?: Unit; direction: 'previous' | 'next' }) {
  if (!to) return <span className={styles.unitStep} aria-hidden="true" />;
  const label = `${direction === 'previous' ? 'Previous' : 'Next'} unit: ${plain(to.title)}`;
  return (
    <Link to={unitPath(to.id)} state={STEPPED} className={styles.unitStep} aria-label={label} title={label}>
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" focusable="false">
        <path d={direction === 'previous' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

/** "A1 · Unit 5 of 16 · Current unit" */
function eyebrow(unit: Unit, state: LearnerState) {
  const n = curriculum.units.indexOf(unit) + 1;
  const status = isReached(unit, state) ? ' · ✓ Complete' : currentUnit(state) === unit ? ' · Current unit' : '';
  return `${unit.level} · Unit ${n} of ${curriculum.units.length}${status}`;
}

function About({ unit }: { unit: Unit }) {
  const builds = unit.requires.map(unitById).filter((u): u is Unit => !!u);
  const mark = useStressMarks();
  return (
    <div className={styles.about}>
      {unit.can && <p className={styles.can}>{unit.can}</p>}
      {unit.examples.length > 0 && (
        <ul className={styles.examples}>
          {unit.examples.map((e) => (
            <li key={e.text}>
              <Lang className={styles.exampleText}>
                {e.text.split('==').map((part, i) => (i % 2 ? <strong key={i}>{mark(part)}</strong> : mark(part)))}
              </Lang>
              <span className={styles.exampleEn}>{e.en}</span>
              {e.form && (
                <span className={styles.exampleForm}>
                  <Mixed text={e.form} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {unit.intro.length ? (
        unit.intro.map((p) => <Glossed key={p} text={p} className={styles.prose} />)
      ) : (
        <p className={styles.prose}>
          <Mixed text={unit.about} />
        </p>
      )}
      <Explanation unit={unit} />
      {(builds.length > 0 || unit.later.length > 0) && (
        <div className={styles.context}>
          {builds.length > 0 && (
            <div>
              <h3 className={styles.listTitle}>Builds on</h3>
              <ul className={styles.pointers}>
                {builds.map((u) => (
                  <li key={u.id}>
                    <Link to={unitPath(u.id)}>
                      <Mixed text={u.title} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {unit.later.length > 0 && (
            <div>
              <h3 className={styles.listTitle}>Not in this unit</h3>
              <Pointers items={unit.later} />
            </div>
          )}
        </div>
      )}
      <details className={styles.why}>
        <summary>Why it’s here</summary>
        <p>
          <Cited text={unit.why} />
        </p>
        <ul className={styles.whySources}>
          {[...new Set(citations(unit.why))].map((key) => (
            <li key={key} id={`ref-${key}`} tabIndex={-1}>
              {curriculum.sources[key]}
            </li>
          ))}
        </ul>
      </details>
      {(unit.intro.length > 0 || unit.table.length > 0 || unit.rules.length > 0) && (
        <Provenance checked={unit.checked} reviewed={unit.reviewed} />
      )}
    </div>
  );
}

function Practice({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const exercises = unitPractice(unit, state).filter((i) => !i.text);
  return (
    <div className={styles.practice}>
      {exercises.length > 0 && (
        <section aria-labelledby="exercises-title">
          <h3 id="exercises-title" className={styles.sectionTitle}>
            Exercises
          </h3>
          <ul className={styles.exerciseCards}>
            {exercises.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={styles.exerciseCard}>
                  <span className={styles.kindTag}>{item.kind}</span>
                  <strong className={styles.exerciseName}>
                    <Mixed text={item.label} />
                  </strong>
                  {item.about && (
                    <span className={styles.hint}>
                      <Mixed text={item.about} />
                    </span>
                  )}
                  <span className={item.done ? styles.lessonDone : styles.lessonTodo}>{item.done ? '✓ Done' : 'Not done'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <UnitMistakes unit={unit} />
    </div>
  );
}

/** How many mistakes the learner has made in a unit, and when they come back. */
function UnitMistakes({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const waiting = unitMistakes(state, unit);
  if (!waiting.length) return <p className={styles.hint}>No mistakes in this unit waiting to come back.</p>;
  const due = dueMistakes(state).filter((m) => m.units.includes(unit)).length;
  const next = Math.min(...waiting.map((m) => m.dueAt));
  return (
    <p className={styles.unitMistakes}>
      Your mistakes in this unit: <strong>{waiting.length}</strong>.{' '}
      {due ? (
        <>
          {due} {due === 1 ? 'is' : 'are'} due now in <Link to="/exercises?section=review">The Squeeze</Link>.
        </>
      ) : (
        <>The next comes back in The Squeeze {whenLabel(next)}.</>
      )}{' '}
      <Link to="/exercises/sour-sip">Try one now in The Sour Sip</Link>.
    </p>
  );
}

/** Completing the unit (its check), or, for a locked unit, exploring it first. */
function CheckBlock({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const record = unitCheckState(state, unit);
  if (!isVisible(unit, state)) return <LockedBlock unit={unit} />;
  if (record.completedAt) {
    return (
      <div className={styles.checkBlock}>
        <p>
          <span aria-hidden="true">✓ </span>
          <strong>Complete.</strong> You passed its check on{' '}
          {new Date(record.completedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.
        </p>
        <Link to={`/curriculum/unit/${unit.id}/check`} className="btn btn-quiet">
          Take the check again
        </Link>
      </div>
    );
  }
  const tries = record.attempts.filter((a) => a.kind === 'check').length;
  return (
    <div className={styles.checkBlock}>
      <p>
        <strong>Complete this unit</strong> by passing its check: fill in the blank, Proofread, and writing sentences,
        scored separately. Take it whenever you feel ready{tries ? '; you can take it as many times as you like' : ''}.
      </p>
      <Link to={`/curriculum/unit/${unit.id}/check`} className="btn">
        {tries ? 'Take the check again' : 'Take the check'}
      </Link>
    </div>
  );
}

