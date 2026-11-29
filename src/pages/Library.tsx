import { Link } from 'react-router-dom';
import Collapsible from '../components/Collapsible';
import RecentWords from '../components/RecentWords';
import { texts } from '../data/texts';
import { poolSize } from '../lib/proofread';
import { statusCounts } from '../lib/textWords';
import { currentSet } from '../lib/writing';
import { bankGroups } from '../lib/wordBank';
import { useLearner } from '../store/learnerStore';
import type { LessonStage, Text } from '../types';
import { curriculum } from '../content/curriculum';
import { pathState, readingsByTopic, suggestions, unitStatus } from '../lib/path';
import styles from './Library.module.css';

const STAGE_LABEL: Record<LessonStage, string> = {
  pre: 'Guess',
  read: 'Read',
  post: 'Recall',
  compare: 'Compare',
  done: 'Finished',
};

export default function Library() {
  const { state } = useLearner();
  const bank = bankGroups(state);
  const learning = bank.filter((e) => e.status !== 'known').length;
  const proofread = poolSize(state).total;
  const writing = currentSet(state);
  const path = pathState(state);
  const next = suggestions(state);
  const practised = curriculum.units.filter((u) => unitStatus(u, state) === 'practised').length;
  const groups = readingsByTopic(state);

  return (
    <>
      <section className={styles.intro}>
        <h1>Welcome back</h1>
        <p>
          Each reading teaches a handful of new words and verb forms in four steps:{' '}
          <strong>guess</strong> them before you read, <strong>read</strong> the story with
          tap-to-translate, <strong>recall</strong> them from memory, then <strong>compare</strong>{' '}
          what changed.
        </p>
      </section>

      <div className={styles.sections}>
        <Collapsible
          id="path"
          title="Your path"
          summary={`${practised} of ${curriculum.units.length} units practised${path.start ? ` · starting at ${path.start}` : ''}`}
          actions={
            <Link to="/path" className="btn">
              Open path
            </Link>
          }
        >
          {!path.topics.length && !path.start && (
            <p className={styles.pathNote}>
              <Link to="/path">Choose where to start and what to read about</Link>, or pick one of these.
            </p>
          )}
          <ul className={styles.exerciseLinks}>
            {next.map((s, i) => (
              <li key={s.unit.id}>
                <Link to={s.next?.to ?? '/path'} className={styles.exerciseCard}>
                  <span className={styles.nextLabel}>
                    {s.pinned ? 'Pinned' : i === 0 ? 'Recommended' : 'Or'} · {s.unit.level} · {s.unit.title}
                  </span>
                  <span className={styles.exerciseTitle}>
                    {s.next?.kind}: <span lang={s.next?.text ? 'es' : undefined}>{s.next?.label}</span>
                  </span>
                  <span className={styles.exerciseAbout}>{s.unit.about}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Collapsible>

        <Collapsible id="library" title="Library" summary={`${texts.length} readings · ${groups.length} topics`}>
          <div className={styles.topics}>
            {groups.map(({ topic, chosen, texts: versions }) => (
              <section key={topic.id} aria-labelledby={`topic-${topic.id}`}>
                <h2 id={`topic-${topic.id}`} className={styles.topicTitle}>
                  {topic.title}
                  {chosen && <span className={styles.chosen}>Your topic</span>}
                </h2>
                <p className={styles.topicAbout}>{topic.about}</p>
                <ul className={styles.list}>
                  {versions.map((text) => (
                    <ReadingCard key={text.id} text={text} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Collapsible>

        <Collapsible
          id="exercises"
          title="Exercises"
          summary={`Write and translate${writing ? ' (in progress)' : ''} · Proofread (${proofread} sentences)`}
          actions={
            <Link to="/exercises" className="btn">
              Open exercises
            </Link>
          }
        >
          <ul className={styles.exerciseLinks}>
            <li>
              <Link to="/exercises/write" className={styles.exerciseCard}>
                <span className={styles.exerciseTitle}>
                  {writing ? 'Continue your writing set' : 'Write and translate'}
                </span>
                <span className={styles.exerciseAbout}>Five sentences about your life, in English and then in Spanish.</span>
              </Link>
            </li>
            <li>
              <Link to="/exercises/proofread" className={styles.exerciseCard}>
                <span className={styles.exerciseTitle}>Proofread</span>
                <span className={styles.exerciseAbout}>Find and fix the mistakes, some of them your own.</span>
              </Link>
            </li>
          </ul>
        </Collapsible>

        <Collapsible
          id="word-bank"
          title="Word Bank"
          summary={`${bank.length} words and phrases · ${learning} still learning`}
          actions={
            <Link to="/words" className="btn">
              Open word bank
            </Link>
          }
        >
          <p className={styles.sectionNote}>Recently added</p>
          <RecentWords />
        </Collapsible>
      </div>
    </>
  );
}

function ReadingCard({ text }: { text: Text }) {
  const { state } = useLearner();
  const lesson = state.lessons[text.id];
  const counts = statusCounts(text, state);
  return (
    <li className={styles.card}>
      <div className={styles.meta}>
        <span className={styles.level}>{text.level}</span>
        {lesson && <span className={styles.stage}>{STAGE_LABEL[lesson.stage]}</span>}
      </div>
      <h3 lang="es" className={styles.title}>
        {text.title}
      </h3>
      <p className={styles.summary}>{text.summaryEn}</p>
      <div className={styles.counts} aria-label="Words in this text">
        <span className={styles.countNew}>{counts.new} new</span>
        <span className={styles.countLearning}>{counts.learning} learning</span>
        <span className={styles.countKnown}>{counts.known} known</span>
      </div>
      <div className={styles.actions}>
        {lesson?.stage === 'done' ? (
          <>
            <Link to={`/read/${text.id}?view=text`} className="btn btn-primary">
              Read again
            </Link>
            <Link to={`/read/${text.id}`} className="btn btn-quiet">
              See results
            </Link>
          </>
        ) : (
          <Link to={`/read/${text.id}`} className="btn btn-primary">
            {lesson ? 'Continue' : 'Start'}
          </Link>
        )}
      </div>
    </li>
  );
}
