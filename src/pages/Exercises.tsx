import { Link } from 'react-router-dom';
import { RUN_SIZE } from '../lib/vocabAssessment';
import BackLink from '../components/BackLink';
import { poolSize } from '../lib/proofread';
import { addonById, currentSet, topicById } from '../lib/writing';
import { useLearner } from '../store/learnerStore';
import styles from './Exercises.module.css';
import Mixed from '../components/Mixed';
import { dueMistakes, limoncelloMistakes, mistakes, SHOTS, waitingMistakes, whenLabel } from '../lib/review';
import { language } from '../languages';

/** The exercises: practice that isn't a reading. */
export default function Exercises() {
  const { state } = useLearner();
  const pool = poolSize(state);
  const due = dueMistakes(state);
  const waiting = waitingMistakes(state);
  const fermented = limoncelloMistakes(state);
  const open = mistakes(state).filter((m) => !m.retired);
  const current = currentSet(state);
  const done = (state.writing?.sets ?? []).filter((s) => s.stage === 'done').reverse();

  return (
    <div className={styles.page}>
      <section className={styles.intro}>
        <BackLink />
        <h1>Exercises</h1>
        <p>Practice outside the readings: write about your own life, and proofread sentences, some of them your own.</p>
      </section>

      <ul className={styles.list}>
        <li className={styles.card}>
          <h2 className={styles.title}>Write and translate</h2>
          <p className={styles.about}>
            Write five sentences in English about your own life, one for each prompt. Then translate them into {language.name}.
            Each translation gets feedback right away, and the ones that need work come back for a second try.
          </p>
          {current ? (
            <>
              <p className={styles.status}>
                In progress: <Mixed text={topicById(current.topic)?.title ?? ''} />
                {current.addon && <> + <Mixed text={addonById(current.addon)?.title ?? ''} /></>} ·{' '}
                {current.stage === 'write'
                  ? `${current.items.filter((i) => i.english.trim()).length} of ${current.items.length} written`
                  : `translating, ${Math.min(current.pos + 1, current.queue.length)} of ${current.queue.length}`}
              </p>
              <div className={styles.actions}>
                <Link to="/exercises/write" className="btn btn-primary">
                  Continue
                </Link>
              </div>
            </>
          ) : (
            <div className={styles.actions}>
              <Link to="/exercises/write" className="btn btn-primary">
                Start a set
              </Link>
            </div>
          )}
          {done.length > 0 && (
            <div className={styles.history}>
              <p className={styles.historyLabel}>Earlier sets</p>
              <ul>
                {done.slice(0, 5).map((s) => (
                  <li key={s.id}>
                    <Link to={`/exercises/write/${s.id}`}>
                      <Mixed text={topicById(s.topic)?.title ?? ''} />
                      {s.addon && <> + <Mixed text={addonById(s.addon)?.title ?? ''} /></>}
                    </Link>{' '}
                    <span className={styles.when}>{new Date(s.completedAt ?? s.createdAt).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>

        <li className={styles.card}>
          <h2 className={styles.title}>Proofread</h2>
          <p className={styles.about}>
            Read a sentence and decide whether it has a mistake. If it does, select the wrong words and fix them right
            there. Some sentences are correct, and some are ones you wrote yourself.
          </p>
          <p className={styles.status}>
            {pool.total
              ? `${pool.total} sentences to proofread${pool.own ? `, ${pool.own} of them yours` : ''}`
              : 'All proofread. Your next mistakes in other exercises will show up here.'}
          </p>
          <div className={styles.actions}>
            <Link to="/exercises/proofread" className="btn btn-primary">
              {pool.total ? 'Start proofreading' : 'Go through them again'}
            </Link>
          </div>
        </li>

        <li className={styles.card}>
          <h2 className={styles.title}>Vocabulary assessment</h2>
          <p className={styles.about}>
            {RUN_SIZE} words, each asked once in each direction, English to {language.name} and {language.name} to English
            {language.nouns.marked ? `, with nouns needing their ${language.nouns.markerName}` : ''}. Lemonade picks the words: ones you’re learning first, a few you know from a topic you
            haven’t read in a while, and new ones from your recent readings. To choose the words yourself, use the
            filters in the word lists.
          </p>
          <div className={styles.actions}>
            <Link to="/vocabulary/assessment" className="btn btn-primary">
              Start an assessment
            </Link>
            <Link to="/resources/vocabulary" className="btn btn-quiet">
              Browse the word lists
            </Link>
          </div>
        </li>

        <li className={styles.card}>
          <h2 className={styles.title}>The Squeeze</h2>
          <p className={styles.about}>
            A mixed round. Your mistakes come back three days after you make them, the most recent first, even the ones
            you fixed on a second try, so you can check they’ve stuck. The rest is practice, more of it where you make the
            most mistakes.
          </p>
          <p className={styles.status}>
            {due.length
              ? `${due.length} ${due.length === 1 ? 'mistake' : 'mistakes'} to try again`
              : waiting.length
                ? `No mistakes due yet; the next is back ${whenLabel(waiting[0].dueAt)}. You can still practice.`
                : 'No mistakes to review yet. You can still practice.'}
          </p>
          <div className={styles.actions}>
            <Link to="/exercises/squeeze" className="btn btn-primary">
              Start a round
            </Link>
          </div>
        </li>

        <li className={styles.card}>
          <h2 className={styles.title}>The Sour Sip</h2>
          <p className={styles.about}>
            Try your mistakes again now, without waiting for The Squeeze: pick them by error type, by exercise, or from
            your last exercise. Entirely optional, and it doesn’t change when they come back.
          </p>
          <p className={styles.status}>
            {open.length ? `${open.length} ${open.length === 1 ? 'mistake' : 'mistakes'} you can try again` : 'No mistakes yet.'}
          </p>
          <div className={styles.actions}>
            <Link to="/exercises/sour-sip" className="btn">
              Pick mistakes
            </Link>
          </div>
        </li>

        <li className={styles.card}>
          <h2 className={styles.title}>Limoncello Shots</h2>
          <p className={styles.about}>
            Mistakes that have fermented: from units you haven’t worked on for a month. The oldest come first, {SHOTS} at a
            time. Right, and one is done for good; wrong, and it goes back to The Squeeze.
          </p>
          <p className={styles.status}>
            {fermented.length ? `${fermented.length} waiting` : 'Nothing has fermented yet.'}
          </p>
          <div className={styles.actions}>
            <Link to="/exercises/limoncello" className="btn">
              {fermented.length ? 'Start a round' : 'Have a look'}
            </Link>
          </div>
        </li>
      </ul>
    </div>
  );
}
