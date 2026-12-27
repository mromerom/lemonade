import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Cited from '../components/Cited';
import PathProgress, { UnitProgressBar } from '../components/PathProgress';
import TestingBar, { TestButton } from '../components/TestingBar';
import Switch from '../components/Switch';
import LevelBars from '../components/LevelBars';
import RoundLength from '../components/RoundLength';
import { curriculum, levels, type Level, type Unit } from '../content/curriculum';
import Placement from '../components/Placement';
import {
  alternatives,
  isVisible,
  orderVisibility,
  placementOf,
  PLACEMENTS,
  checkpoints,
  currentUnit,
  isReached,
  nextLesson,
  pathState,
  reachedUnits,
  reviewLesson,
  unitPractice,
  unitProgress,
  type PracticeItem,
} from '../lib/path';
import { dueMistakes, limoncelloMistakes, waitingMistakes, whenLabel, type Mistake } from '../lib/review';
import { settingsOf } from '../lib/settings';
import { unitCheckState } from '../lib/unitCheck';
import { topicProgress } from '../lib/vocabAssessment';
import ProgressBar from '../components/ProgressBar';
import { useLearner } from '../store/learnerStore';
import styles from './Path.module.css';
import Mixed from '../components/Mixed';
import { plain } from '../lib/mixed';
import { language } from '../languages';

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Getting started',
  A2: 'Everyday situations',
  B1: 'Telling stories, giving reasons',
};

/** The curriculum: where you are, what's next, every unit by level, and review. */
export default function Path() {
  const { state, dispatch } = useLearner();
  const [params, setParams] = useSearchParams();
  const current = currentUnit(state);
  const others = alternatives(state);
  const selected =
    curriculum.units.find((u) => u.id === params.get('unit')) ?? current ?? curriculum.units[0];
  const [level, setLevel] = useState<Level>(selected.level);
  const shownLevel = params.get('unit') && selected.level !== level ? selected.level : level;
  const basics = reachedUnits(state);

  const select = (unit: Unit) => {
    setLevel(unit.level);
    setParams({ unit: unit.id }, { replace: true });
    requestAnimationFrame(() => {
      const el = document.getElementById('unit-detail');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el?.focus({ preventScroll: true });
    });
  };
  const reached = [...checkpoints(state)];
  const [placing, setPlacing] = useState(false);
  // Locked units can be shown, greyed out, to explore them.
  const [showLocked, setShowLocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Testing tools: the first unit the recommended order hides, to show the 70% rule.
  const firstHidden = curriculum.units.find((u) => orderVisibility(u, state) === 'hidden');
  const hiddenAt = (l: Level) => curriculum.units.filter((u) => u.level === l && !isVisible(u, state)).length;

  return (
    <div className={styles.page}>
      <section className={styles.intro}>
        <BackLink />
        <h1>Personalized curriculum</h1>
        <p>
          <Cited text={curriculum.intro} />
        </p>
      </section>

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
        <TestButton onClick={() => dispatch({ type: 'setCheckpoints', ids: undefined })}>Demo checkpoints</TestButton>
        <TestButton onClick={() => dispatch({ type: 'addWeekLaterExamples' })}>Add two “back in 7 days” mistakes</TestButton>
      </TestingBar>

      <section aria-labelledby="where-title" className={styles.card}>
        <h2 id="where-title" className={styles.h2}>
          Where you are
        </h2>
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
            in the blank, Proofread, and writing sentences). The demo learner starts with the A1 checkpoints reached.
            With the recommended order off, each level shows a plain bar of the units you’ve completed instead.
          </p>
        </details>
      </section>

      {current && (
        <section aria-labelledby="next-title">
          <h2 id="next-title" className={styles.h2}>
            Up next
          </h2>
          <div className={styles.upNext}>
            <CurrentCard unit={current} onOpen={() => select(current)} />
            {others.length > 0 && (
              <div className={styles.others}>
                <h3 className={styles.othersTitle}>Or work on</h3>
                <ul>
                  {others.map((u) => (
                    <li key={u.id}>
                      <button type="button" className={styles.otherBtn} onClick={() => select(u)}>
                        <span className={styles.otherName}><Mixed text={u.title} /></span>
                        <span className={styles.tag}>{u.level}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <ReviewSection />

      <section aria-labelledby="units-title" className={styles.divided}>
        <div className={styles.unitsTesting}>
          <TestingBar>
            <TestButton
              onClick={() => {
                dispatch({ type: 'resetPlacement' });
                setDismissed(false);
              }}
            >
              Ask the starting point again
            </TestButton>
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
        </div>
        <div className={styles.unitsHead}>
          <h2 id="units-title" className={styles.h2}>
            All units
          </h2>
          <OrderLock />
        </div>
        <div className={styles.levels} role="group" aria-label="Level">
          {levels.map((l) => (
            <button
              key={l}
              type="button"
              className={styles.levelBtn}
              aria-pressed={shownLevel === l}
              onClick={() => {
                setLevel(l);
                const first = curriculum.units.find((u) => u.level === l && isVisible(u, state));
                setParams(first ? { unit: first.id } : {}, { replace: true });
              }}
            >
              <span className={styles.levelCode}>{l}</span>
              <span className={styles.levelName}>{LEVEL_NAME[l]}</span>
            </button>
          ))}
        </div>
        <div className={styles.browser}>
          <ol className={styles.unitList} aria-label={`${shownLevel} units`}>
            {curriculum.units
              .filter((u) => u.level === shownLevel && (isVisible(u, state) || u === selected || showLocked))
              .map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    className={`${styles.unitBtn} ${isVisible(u, state) ? '' : styles.unitLocked}`}
                    aria-pressed={u === selected}
                    onClick={() => select(u)}
                  >
                    <StatusIcon unit={u} />
                    <span className={styles.unitName}>
                      <span>
                        <Mixed text={u.title} />
                      </span>
                      <VisibilityTag unit={u} />
                    </span>
                  </button>
                </li>
              ))}
            {hiddenAt(shownLevel) > 0 && (
              <li className={styles.hiddenNote}>
                <span aria-hidden="true">🔒 </span>
                {showLocked
                  ? `${hiddenAt(shownLevel)} locked by the recommended order. `
                  : `${hiddenAt(shownLevel)} more ${hiddenAt(shownLevel) === 1 ? 'unit' : 'units'} hidden by the recommended order. `}
                <button type="button" className={styles.linkBtn} aria-expanded={showLocked} onClick={() => setShowLocked((v) => !v)}>
                  {showLocked ? 'Hide them' : 'Show them'}
                </button>
              </li>
            )}
          </ol>
          {selected.level === shownLevel ? (
            <UnitDetail unit={selected} />
          ) : (
            <p className={styles.pick}>No units open at this level yet. Turn off the recommended order to see them.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="basics-title" className={styles.divided}>
        <h2 id="basics-title" className={styles.h2}>
          Back to Basics
        </h2>
        <p className={styles.hint}>
          Units whose checkpoint you’ve reached. Come back to any of them if something feels shaky.
        </p>
        {basics.length ? (
          <ul className={styles.basics}>
            {basics.map((u) => {
              const lesson = nextLesson(u, state);
              return (
                <li key={u.id} className={styles.basic}>
                  <button type="button" className={styles.basicTitle} onClick={() => select(u)}>
                    <Mixed text={u.title} /> <span className={styles.tag}>{u.level}</span>
                  </button>
                  <span className={styles.basicAbout}><Mixed text={u.about} /></span>
                  {lesson && (
                    <Link to={lesson.to} className={styles.basicLink}>
                      Review: {lesson.text ? <span lang={language.code}>{lesson.label}</span> : <Mixed text={lesson.label} />}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.pick}>Nothing here yet: units move here once you reach their checkpoint.</p>
        )}
      </section>

      <section aria-labelledby="topics-title">
        <h2 id="topics-title" className={styles.h2}>
          Reading topics
        </h2>
        <p className={styles.hint}>
          Every topic has readings at different levels. The ones you choose are suggested first. Each topic’s bar shows
          how much of its vocabulary you’ve answered right both ways in vocabulary assessments; there’s no requirement to
          finish one before another.
        </p>
        <div className={styles.topics}>
          {curriculum.topics.map((t) => {
            const on = pathState(state).topics.includes(t.id);
            const words = topicProgress(state, t.id);
            return (
              <div key={t.id} className={styles.topicCell}>
                <button
                  type="button"
                  className={styles.topic}
                  aria-pressed={on}
                  onClick={() => dispatch({ type: 'toggleTopic', id: t.id })}
                >
                  <span aria-hidden="true">{on ? '✓' : '+'}</span>
                  <span className={styles.topicTitle}>{t.title}</span>
                  <span className={styles.topicAbout}>{t.about}</span>
                </button>
                {words.total > 0 && (
                  <Link to={`/vocabulary?group=${t.id}`} className={styles.topicWords}>
                    <ProgressBar
                      done={words.filled}
                      total={words.total}
                      label={`${t.title}: vocabulary answered right both ways`}
                      text={`Vocabulary: ${words.filled} of ${words.total}`}
                    />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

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
    </div>
  );
}

/** The learner's mistakes, by unit, and when each comes back in The Squeeze. */
function ReviewSection() {
  const { state } = useLearner();
  const [params] = useSearchParams();
  const due = dueMistakes(state);
  const waiting = waitingMistakes(state);
  const all = [...due, ...waiting];
  const fermented = limoncelloMistakes(state).length;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (params.get('section') === 'review') ref.current?.scrollIntoView({ block: 'start' });
  }, [params]);

  const groups = new Map<string, { title: string; unit?: Unit; items: Mistake[] }>();
  for (const m of all) {
    const unit = m.units[0];
    const key = unit?.id ?? 'words';
    const g = groups.get(key) ?? { title: unit ? `${unit.title} (${unit.level})` : 'Words', unit, items: [] };
    g.items.push(m);
    groups.set(key, g);
  }

  return (
    <section id="review" ref={ref} aria-labelledby="review-title" className={`${styles.card} ${styles.review}`}>
      <h2 id="review-title" className={styles.h2}>
        The Squeeze
      </h2>
      <p className={styles.squeezeLead}>
        A mixed round of exercises. Your mistakes come back three days after you make them, even the ones you fixed on
        a second try, so you can check they’ve stuck, the most recent first. Get one right twice in a row and it’s done.
        The rest of the round is practice, more of it from the units where you make the most mistakes, plus a look
        ahead.
      </p>
      <div className={styles.squeezeStart}>
        <Link to="/exercises/squeeze" className="btn btn-primary">
          Start a round
        </Link>
        <RoundLength />
        <span className={styles.squeezeStatus}>
          {due.length
            ? `${due.length} ${due.length === 1 ? 'mistake' : 'mistakes'} due now`
            : waiting.length
              ? `No mistakes due; the next is back ${whenLabel(waiting[0].dueAt)}`
              : 'No mistakes yet'}
          {due.length > 0 && waiting.length > 0 ? ` · ${waiting.length} more coming back later` : ''}
        </span>
        <p className={styles.squeezeMore}>
          Don’t want to wait? <Link to="/exercises/sour-sip">Try a mistake now in The Sour Sip</Link>.
          {fermented > 0 && (
            <>
              {' '}
              {fermented} older {fermented === 1 ? 'mistake has' : 'mistakes have'} fermented into{' '}
              <Link to="/exercises/limoncello">Limoncello Shots</Link>.
            </>
          )}
        </p>
      </div>
      {all.length > 0 && <h3 className={styles.comingBack}>Your mistakes, and when they come back</h3>}
      {all.length ? (
        <div className={styles.reviewGroups}>
          {[...groups.values()].map((g) => (
            <div key={g.title}>
              <div className={styles.groupHead}>
                <h3 className={styles.listTitle}>
                  <Mixed text={g.title} />
                </h3>
                <ReviewLink unit={g.unit} title={g.title} />
              </div>
              <ul className={styles.mistakes}>
                {g.items.map((m) => {
                  const isDue = m.dueAt <= Date.now();
                  return (
                    <li key={m.exercise.id} className={styles.mistake}>
                      <span className={styles.mistakeLabel}>
                        <Mixed text={m.label} />
                      </span>
                      <span className={styles.mistakeFrom}>
                        From {m.from}
                        {m.fixed ? ' · fixed on the second try' : ''}
                        {m.attempts.length
                          ? m.attempts[m.attempts.length - 1].correct
                            ? ' · right once in review, one more to go'
                            : ' · missed again in review'
                          : ''}
                      </span>
                      <span className={isDue ? styles.dueNow : styles.dueLater}>
                        {isDue ? 'Due now' : `Back ${whenLabel(m.dueAt)}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.pick}>No mistakes yet. When you get something wrong in a reading or an exercise, it shows up here.</p>
      )}
    </section>
  );
}

/** Why a unit is showing when the recommended order would otherwise hide it. */
function VisibilityTag({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  if (isReached(unit, state)) return null;
  const v = orderVisibility(unit, state);
  const label =
    v === 'claimed'
      ? 'you’ve touched on it'
      : v === 'earned'
        ? 'you scored 70%+'
        : v === 'unlocked'
          ? 'you passed its unlock assessment'
        : v === 'hidden'
          ? '🔒 locked'
          : null;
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
      <Switch
        checked={recommendedOrder}
        onChange={(on) => dispatch({ type: 'changeSettings', settings: { recommendedOrder: on } })}
        icon={recommendedOrder ? '🔒' : '🔓'}
        label="Recommended order"
        state={`${recommendedOrder ? 'On' : 'Off'}${recommendedOrder && hidden > 0 ? ` · ${hidden} hidden` : ''}`}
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

/** "Review now": a reading on the unit, one not done yet if there is one; words go to the word bank. */
function ReviewLink({ unit, title }: { unit?: Unit; title: string }) {
  const { state } = useLearner();
  if (!unit) {
    return (
      <Link to="/words" className={`btn ${styles.reviewBtn}`}>
        Review in your word bank
      </Link>
    );
  }
  const lesson = reviewLesson(unit, state);
  if (!lesson) return null;
  const what = lesson.text ? `${lesson.done ? 'read again' : 'read'} «${lesson.label}»` : plain(lesson.label);
  return (
    <span className={styles.reviewWrap}>
      <Link to={lesson.to} className={`btn ${styles.reviewBtn}`} aria-label={`Review ${plain(title)}: ${what}`}>
        Review now
      </Link>
      <span className={styles.reviewWhat}>
        {lesson.text ? (
          <>
            {lesson.done ? 'Read again: ' : 'Reading: '}
            <span lang={language.code}>{lesson.label}</span>
          </>
        ) : (
          <Mixed text={lesson.label} />
        )}
      </span>
    </span>
  );
}

function StatusIcon({ unit }: { unit: Unit }) {
  const { state } = useLearner();
  const reached = isReached(unit, state);
  const current = currentUnit(state) === unit;
  return (
    <span className={`${styles.icon} ${reached ? styles.iconDone : ''} ${current ? styles.iconCurrent : ''}`}>
      <span aria-hidden="true">{reached ? '✓' : ''}</span>
      <span className="sr-only">{reached ? 'Checkpoint reached: ' : current ? 'Current unit: ' : ''}</span>
    </span>
  );
}

/** The current unit: how far along it is, and its next lesson. */
function CurrentCard({ unit, onOpen }: { unit: Unit; onOpen: () => void }) {
  const { state } = useLearner();
  const lesson = nextLesson(unit, state);
  const { done, total } = unitProgress(unit, state);
  return (
    <article className={styles.current}>
      <span className={styles.eyebrow}>Current unit · {unit.level}</span>
      <h3 className={styles.currentTitle}>
        <Mixed text={unit.title} />
      </h3>
      <p className={styles.currentAbout}>
        <Mixed text={unit.about} />
      </p>
      <UnitProgressBar done={done} total={total} label={`Lessons done in ${plain(unit.title)}`} />
      {lesson && (
        <div className={styles.nextLesson}>
          <span className={styles.eyebrow}>Next lesson</span>
          <LessonLine item={lesson} />
        </div>
      )}
      <div className={styles.currentActions}>
        {lesson && (
          <Link to={lesson.to} className="btn btn-primary">
            {done ? 'Continue' : 'Start'}
          </Link>
        )}
        <button type="button" className="btn" onClick={onOpen}>
          See all lessons
        </button>
      </div>
    </article>
  );
}

function LessonLine({ item }: { item: PracticeItem }) {
  return (
    <span className={styles.lessonLine}>
      <span lang={item.text ? language.code : undefined} className={styles.lessonName}>
        {item.text ? item.label : <Mixed text={item.label} />}
      </span>
      <span className={styles.lessonKind}>
        {item.text ? `Reading at ${item.text.level}` : item.kind}
      </span>
    </span>
  );
}

function UnitDetail({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  const items = unitPractice(unit, state);
  const readings = items.filter((i) => i.text);
  const exercises = items.filter((i) => !i.text);
  const { done, total } = unitProgress(unit, state);
  const reached = isReached(unit, state);
  const isCurrent = currentUnit(state) === unit;
  const requires = unit.requires.map((id) => curriculum.units.find((u) => u.id === id)?.title).filter((t): t is string => !!t);

  return (
    <article id="unit-detail" tabIndex={-1} className={styles.detail} aria-labelledby="detail-title">
      <span className={styles.eyebrow}>
        {unit.level} unit
        {reached ? ' · ✓ Checkpoint reached' : isCurrent ? ' · Current unit' : ''}
      </span>
      <h3 id="detail-title" className={styles.currentTitle}>
        <Mixed text={unit.title} />
      </h3>
      <p className={styles.currentAbout}>
        <Mixed text={unit.about} />
      </p>
      {requires.length > 0 && <p className={styles.hint}>Comes after: <Mixed text={requires.join(', ')} /></p>}
      <UnitProgressBar done={done} total={total} label={`Lessons done in ${plain(unit.title)}`} />
      <details className={styles.why}>
        <summary>Why</summary>
        <p>
          <Cited text={unit.why} />
        </p>
      </details>
      <CheckBlock unit={unit} />
      {readings.length > 0 && <LessonList title="Readings" items={readings} />}
      {exercises.length > 0 && <LessonList title="Exercises" items={exercises} />}
      {!reached && !isCurrent && isVisible(unit, state) && (
        <button type="button" className="btn" onClick={() => dispatch({ type: 'setCurrentUnit', id: unit.id })}>
          Make this my current unit
        </button>
      )}
    </article>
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
        <Link to={`/curriculum/unit/${unit.id}/check`} className={styles.basicLink}>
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

function LessonList({ title, items }: { title: string; items: PracticeItem[] }) {
  return (
    <div>
      <h4 className={styles.listTitle}>{title}</h4>
      <ul className={styles.lessons}>
        {items.map((item) => (
          <li key={item.to + item.label}>
            <Link to={item.to} className={styles.lesson}>
              <LessonLine item={item} />
              <span className={item.done ? styles.lessonDone : styles.lessonTodo}>
                {item.done ? '✓ Done' : 'Not done'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
