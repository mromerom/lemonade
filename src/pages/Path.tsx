import { Link } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Cited from '../components/Cited';
import { curriculum, LEVELS, type Level, type Unit } from '../content/curriculum';
import { isBelowStart, pathState, suggestions, unitPractice, unitStatus, type UnitStatus } from '../lib/path';
import { useLearner } from '../store/learnerStore';
import styles from './Path.module.css';

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Getting started',
  A2: 'Everyday situations',
  B1: 'Telling stories, giving reasons',
};

const STATUS_LABEL: Record<UnitStatus, string> = {
  new: 'Not started',
  started: 'Started',
  practised: 'Practised',
};

/** The curriculum: units by level, the learner's choices, and why each unit is there. */
export default function Path() {
  const { state, dispatch } = useLearner();
  const path = pathState(state);
  const next = suggestions(state);

  return (
    <div className={styles.page}>
      <section className={styles.intro}>
        <BackLink />
        <h1>Your path</h1>
        <p>
          <Cited text={curriculum.intro} />
        </p>
      </section>

      <section className={styles.choices} aria-labelledby="choices-title">
        <h2 id="choices-title" className={styles.h2}>
          Your choices
        </h2>
        <fieldset className={styles.field}>
          <legend>Where are you starting?</legend>
          <p className={styles.hint}>Units before your level stay open as optional review.</p>
          <div className={styles.options}>
            {([undefined, ...LEVELS] as (Level | undefined)[]).map((level) => (
              <label key={level ?? 'start'} className={styles.option}>
                <input
                  type="radio"
                  name="start"
                  checked={path.start === level}
                  onChange={() => dispatch({ type: 'setStartLevel', level })}
                />
                {level ? `${level} · ${LEVEL_NAME[level]}` : 'From the beginning'}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.field}>
          <legend>What would you like to read about?</legend>
          <p className={styles.hint}>Every topic has versions at different levels. Your topics come first.</p>
          <div className={styles.options}>
            {curriculum.topics.map((t) => (
              <button
                key={t.id}
                type="button"
                className={styles.topic}
                aria-pressed={path.topics.includes(t.id)}
                onClick={() => dispatch({ type: 'toggleTopic', id: t.id })}
              >
                <span aria-hidden="true">{path.topics.includes(t.id) ? '✓ ' : '+ '}</span>
                <span className={styles.topicTitle}>{t.title}</span>
                <span className={styles.topicAbout}>{t.about}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      {next.length > 0 && (
        <section aria-labelledby="next-title">
          <h2 id="next-title" className={styles.h2}>
            Up next
          </h2>
          <p className={styles.hint}>Pick one. Pin a unit below to see it here first.</p>
          <ul className={styles.next}>
            {next.map((s, i) => (
              <li key={s.unit.id} className={styles.nextCard}>
                <span className={styles.nextLabel}>
                  {s.pinned ? 'Pinned' : i === 0 ? 'Recommended' : 'Or'} · {s.unit.level}
                </span>
                <a href={`#unit-${s.unit.id}`} className={styles.nextTitle} onClick={(e) => scrollTo(e, `unit-${s.unit.id}`)}>
                  {s.unit.title}
                </a>
                <span className={styles.nextAbout}>{s.unit.about}</span>
                {s.next && (
                  <Link to={s.next.to} className={`btn ${i === 0 ? 'btn-primary' : ''} ${styles.nextAction}`}>
                    {s.next.kind}: <span lang={s.next.text ? 'es' : undefined}>{s.next.label}</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {LEVELS.map((level) => (
        <section key={level} aria-labelledby={`level-${level}`} className={styles.level}>
          <h2 id={`level-${level}`} className={styles.h2}>
            {level} <span className={styles.levelName}>{LEVEL_NAME[level]}</span>
          </h2>
          <ol className={styles.units}>
            {curriculum.units
              .filter((u) => u.level === level)
              .map((unit) => (
                <UnitCard key={unit.id} unit={unit} />
              ))}
          </ol>
        </section>
      ))}

      <section aria-labelledby="refs-title" className={styles.refs}>
        <h2 id="refs-title" className={styles.h2}>
          References
        </h2>
        <ul>
          {Object.entries(curriculum.sources)
            .sort(([, a], [, b]) => a.localeCompare(b))
            .map(([key, ref]) => (
              <li key={key} id={`ref-${key}`} tabIndex={-1}>
                {ref}
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function UnitCard({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  const status = unitStatus(unit, state);
  const items = unitPractice(unit, state);
  const pinned = pathState(state).pinned.includes(unit.id);
  const optional = isBelowStart(unit, state);
  const requires = unit.requires.map((id) => curriculum.units.find((u) => u.id === id)?.title).filter(Boolean);

  return (
    <li id={`unit-${unit.id}`} tabIndex={-1} className={`${styles.unit} ${optional ? styles.optional : ''}`}>
      <div className={styles.unitHead}>
        <h3 className={styles.unitTitle}>{unit.title}</h3>
        <span className={`${styles.status} ${styles[status]}`}>
          <span aria-hidden="true">{status === 'practised' ? '✓ ' : status === 'started' ? '◐ ' : '○ '}</span>
          {STATUS_LABEL[status]}
          {optional ? ' · optional review' : ''}
        </span>
      </div>
      <p className={styles.unitAbout}>{unit.about}</p>
      {requires.length > 0 && <p className={styles.requires}>After: {requires.join(', ')}</p>}
      <details className={styles.why}>
        <summary>Why</summary>
        <p>
          <Cited text={unit.why} />
        </p>
      </details>
      <ul className={styles.practice} aria-label={`Practice for ${unit.title}`}>
        {items.map((item) => (
          <li key={item.to + item.label}>
            <Link to={item.to}>
              <span className={styles.practiceKind}>{item.kind}</span>{' '}
              <span lang={item.text ? 'es' : undefined}>{item.label}</span>
            </Link>
            {item.done && <span className={styles.done}> ✓ Done</span>}
          </li>
        ))}
      </ul>
      {status !== 'practised' && (
        <button
          type="button"
          className={`btn btn-quiet ${styles.pin}`}
          aria-pressed={pinned}
          onClick={() => dispatch({ type: 'togglePinned', id: unit.id })}
        >
          {pinned ? 'Pinned: unpin' : 'I want to work on this'}
        </button>
      )}
    </li>
  );
}

function scrollTo(e: React.MouseEvent, id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}
