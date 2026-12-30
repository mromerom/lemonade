import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Unit } from '../../content/curriculum';
import { reviewLesson } from '../../lib/path';
import { dueMistakes, limoncelloMistakes, waitingMistakes, whenLabel, type Mistake } from '../../lib/review';
import { plain } from '../../lib/mixed';
import { useLearner } from '../../store/learnerStore';
import Mixed from '../Mixed';
import RoundLength from '../RoundLength';
import styles from './Curriculum.module.css';
import Lang from '../Lang';

/** The learner's mistakes, by unit, and when each comes back in The Squeeze. */
export default function SqueezeSection() {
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
            <Lang>{lesson.label}</Lang>
          </>
        ) : (
          <Mixed text={lesson.label} />
        )}
      </span>
    </span>
  );
}

/** The Squeeze in brief, under the curriculum's list: what's due, and a way to start. Its full section is on Exercises. */
export function SqueezeCompact() {
  const { state } = useLearner();
  const due = dueMistakes(state);
  const waiting = waitingMistakes(state);
  const status = due.length
    ? `${due.length} due now`
    : waiting.length
      ? `Next back ${whenLabel(waiting[0].dueAt)}`
      : 'No mistakes yet';
  return (
    <section aria-labelledby="squeeze-brief" className={styles.squeezeBrief}>
      <div className={styles.squeezeBriefHead}>
        <h2 id="squeeze-brief" className={styles.squeezeBriefTitle}>
          The Squeeze
        </h2>
        <span className={due.length ? styles.dueNow : styles.hint}>{status}</span>
      </div>
      <p className={styles.hint}>Your mistakes come back here to check they’ve stuck, mixed with practice.</p>
      <div className={styles.squeezeBriefActions}>
        <Link to="/exercises/squeeze" className="btn btn-primary">
          Start a round
        </Link>
        <Link to="/exercises?section=review">More</Link>
      </div>
    </section>
  );
}
