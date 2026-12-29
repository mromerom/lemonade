import { useRef, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { citations, curriculum, type Unit } from '../../content/curriculum';
import { currentUnit, isReached, isVisible, nextLesson, unitPath, unitPractice, unitProgress, type UnitTab } from '../../lib/path';
import { dueMistakes, whenLabel } from '../../lib/review';
import { unitCheckState, unitMistakes } from '../../lib/unitCheck';
import { plain } from '../../lib/mixed';
import { language } from '../../languages';
import { useLearner } from '../../store/learnerStore';
import type { LearnerState } from '../../types';
import BackLink from '../BackLink';
import Cited from '../Cited';
import Glossed from '../Glossed';
import Mixed from '../Mixed';
import { UnitProgressBar } from '../PathProgress';
import { LessonList } from './Lessons';
import Pointers from './Pointers';
import styles from './Curriculum.module.css';

const TABS: { id: UnitTab; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'how', label: 'How it works' },
  { id: 'practice', label: 'Practice' },
  { id: 'check', label: 'Check' },
];

const unitById = (id: string) => curriculum.units.find((u) => u.id === id);

/** Whether a unit has its "How it works" written yet. */
const hasHowItWorks = (unit: Unit) => unit.table.length > 0 || unit.notes.length > 0 || unit.exceptions.length > 0;

/**
 * A unit's page (/curriculum/unit/:unitId), in four tabs: what it's about,
 * how it works, its lessons, and its check. A unit already completed opens
 * on How it works, to look something up; any other on About.
 */
export default function UnitPage({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const [params, setParams] = useSearchParams();
  const tabs = TABS.filter((t) => t.id !== 'how' || hasHowItWorks(unit));
  const fallback: UnitTab = isReached(unit, state) && hasHowItWorks(unit) ? 'how' : 'about';
  const tab = tabs.find((t) => t.id === params.get('tab'))?.id ?? fallback;
  const tabRefs = useRef<Partial<Record<UnitTab, HTMLButtonElement | null>>>({});

  const choose = (id: UnitTab) => setParams({ tab: id }, { replace: true });
  // Arrow keys move between tabs, as in any tab list.
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const next = tabs[(tabs.findIndex((t) => t.id === tab) + step + tabs.length) % tabs.length].id;
    choose(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <article className={styles.unitPage} aria-labelledby="unit-title">
      <div className={styles.phoneOnly}>
        <BackLink to="/curriculum" label="Curriculum" />
      </div>
      <p className={styles.eyebrow}>{eyebrow(unit, state)}</p>
      <h2 id="unit-title" className={styles.unitTitle}>
        <Mixed text={unit.title} />
      </h2>
      <div role="tablist" aria-label="About this unit" className={styles.tabs} onKeyDown={onKeyDown}>
        {tabs.map((t) => (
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
        {tab === 'how' && <HowItWorks unit={unit} />}
        {tab === 'practice' && <Practice unit={unit} />}
        {tab === 'check' && <CheckBlock unit={unit} />}
      </div>
    </article>
  );
}

/** "A1 · Unit 5 of 16 · Current unit" */
function eyebrow(unit: Unit, state: LearnerState) {
  const n = curriculum.units.indexOf(unit) + 1;
  const status = isReached(unit, state) ? ' · ✓ Complete' : currentUnit(state) === unit ? ' · Current unit' : '';
  return `${unit.level} · Unit ${n} of ${curriculum.units.length}${status}`;
}

function About({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const lesson = nextLesson(unit, state);
  const { done } = unitProgress(unit, state);
  const builds = unit.requires.map(unitById).filter((u): u is Unit => !!u);
  return (
    <div className={styles.about}>
      {unit.can && <p className={styles.can}>{unit.can}</p>}
      {unit.examples.length > 0 && (
        <ul className={styles.examples}>
          {unit.examples.map((e) => (
            <li key={e.text}>
              <span lang={language.code} className={styles.exampleText}>
                {e.text.split('==').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
              </span>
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
      {!hasHowItWorks(unit) && <Provenance unit={unit} />}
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
      {!isVisible(unit, state) ? (
        <CheckBlock unit={unit} />
      ) : (
        lesson && (
          <div className={styles.startRow}>
            <Link to={lesson.to} className="btn btn-primary">
              {done ? 'Continue' : 'Start'}
            </Link>
            <span className={styles.hint}>
              {done ? 'Next' : 'First'}: {lesson.text ? <span lang={language.code}>{lesson.label}</span> : <Mixed text={lesson.label} />}
            </span>
          </div>
        )
      )}
    </div>
  );
}

function HowItWorks({ unit }: { unit: Unit }) {
  const [head, ...rows] = unit.table;
  return (
    <div className={styles.how}>
      {head && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {head.map((cell) => (
                  <th key={cell} scope="col">
                    <Mixed text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, i) => (
                    <td key={i}>
                      <Mixed text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {unit.notes.length > 0 && (
        <div className={styles.notes}>
          {unit.notes.map((n) => (
            <section key={n.title} className={styles.note}>
              <h3 className={styles.listTitle}>
                <Mixed text={n.title} />
              </h3>
              <p>
                <Mixed text={n.body} />
              </p>
            </section>
          ))}
        </div>
      )}
      {unit.exceptions.length > 0 && (
        <div>
          <h3 className={styles.listTitle}>Watch out for</h3>
          <Pointers items={unit.exceptions} />
        </div>
      )}
      <Provenance unit={unit} />
    </div>
  );
}

/**
 * Where a unit's explanation comes from, and whether a native speaker has
 * reviewed it, so a learner knows how far to trust it. Units with nothing
 * written beyond their summary say nothing.
 */
function Provenance({ unit }: { unit: Unit }) {
  if (!unit.intro.length && !unit.table.length && !unit.rules.length) return null;
  return (
    <aside className={styles.provenance} aria-label="Where this comes from">
      <p>
        {unit.checked ? <Cited text={unit.checked} /> : 'Not yet checked against a published grammar.'}{' '}
        {unit.reviewed ? `Reviewed by ${unit.reviewed}.` : 'Not yet reviewed by a native speaker.'}
      </p>
      {unit.checked && citations(unit.checked).length > 0 && (
        <ul className={styles.whySources}>
          {[...new Set(citations(unit.checked))].map((key) => (
            <li key={key} id={`ref-${key}`} tabIndex={-1}>
              {curriculum.sources[key]}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

function Practice({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  const items = unitPractice(unit, state);
  const readings = items.filter((i) => i.text);
  const exercises = items.filter((i) => !i.text);
  const { done, total } = unitProgress(unit, state);
  const canChoose = !isReached(unit, state) && currentUnit(state) !== unit && isVisible(unit, state);
  return (
    <div className={styles.practice}>
      <UnitProgressBar done={done} total={total} label={`Lessons done in ${plain(unit.title)}`} />
      {readings.length > 0 && <LessonList title="Readings" items={readings} />}
      {exercises.length > 0 && <LessonList title="Exercises" items={exercises} />}
      <UnitMistakes unit={unit} />
      {canChoose && (
        <button type="button" className="btn" onClick={() => dispatch({ type: 'setCurrentUnit', id: unit.id })}>
          Make this my current unit
        </button>
      )}
    </div>
  );
}

/** How many mistakes the learner has made in a unit, and when they come back. */
export function UnitMistakes({ unit }: { unit: Unit }) {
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
          {due} {due === 1 ? 'is' : 'are'} due now in <Link to="/curriculum?section=review">The Squeeze</Link>.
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
  if (!isVisible(unit, state)) {
    return (
      <div className={styles.checkBlock}>
        <p>
          <strong>Locked by the recommended order.</strong> Explore it first: passages from the readings that use it. If
          you already know it, a short assessment there opens it.
        </p>
        <Link to={`/curriculum/unit/${unit.id}/preview`} className="btn">
          Explore this unit
        </Link>
      </div>
    );
  }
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
