import { Link } from 'react-router-dom';
import Collapsible from '../components/Collapsible';
import RecentWords from '../components/RecentWords';
import { texts } from '../content/texts';
import { poolSize } from '../lib/proofread';
import { statusCounts } from '../lib/textWords';
import { currentSet } from '../lib/writing';
import { bankGroups } from '../lib/wordBank';
import { useLearner } from '../store/learnerStore';
import type { LessonStage, Text } from '../types';
import { curriculum } from '../content/curriculum';
import { currentUnit, isReached, nextLesson, readingsByTopic, unitProgress } from '../lib/path';
import { dueMistakes } from '../lib/review';
import { vocabGroups } from '../lib/vocabulary';
import PathProgress, { UnitProgressBar } from '../components/PathProgress';
import styles from './Library.module.css';
import Mixed from '../components/Mixed';
import { plain } from '../lib/mixed';
import { language } from '../languages';
import Lang from '../components/Lang';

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
  const current = currentUnit(state);
  const lesson = current && nextLesson(current, state);
  const reached = curriculum.units.filter((u) => isReached(u, state)).length;
  const groups = readingsByTopic(state);
  const due = dueMistakes(state).length;
  const vocabCount = new Set(vocabGroups.flatMap((g) => g.words.map((w) => w.key))).size;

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
          title="Personalized curriculum"
          summary={
            <>
              {reached} of {curriculum.units.length} checkpoints
              {current && (
                <>
                  {' '}
                  · Now: <Mixed text={current.title} />
                </>
              )}
            </>
          }
          actions={
            <Link to="/curriculum" className="btn">
              Open curriculum
            </Link>
          }
        >
          <div className={styles.pathBox}>
            <PathProgress compact />
            {current && (
              <div className={styles.pathCurrent}>
                <div className={styles.pathUnit}>
                  <span className={styles.nextLabel}>Current unit · {current.level}</span>
                  <span className={styles.pathTitle}><Mixed text={current.title} /></span>
                  <UnitProgressBar {...unitProgress(current, state)} label={`Lessons done in ${plain(current.title)}`} />
                </div>
                {lesson && (
                  <Link to={lesson.to} className={`btn btn-primary ${styles.pathGo}`}>
                    Next: {lesson.text ? <Lang>{lesson.label}</Lang> : <Mixed text={lesson.label} />}
                  </Link>
                )}
              </div>
            )}
          </div>
        </Collapsible>

        <Collapsible id="library" title="Library" summary={`${texts.length} readings · ${groups.length} topics`}>
          <div className={styles.topics}>
            {groups.map(({ topic, chosen, texts: versions }) => (
              <details key={topic.id} className={styles.topic}>
                <summary className={styles.topicSummary}>
                  <span className={styles.topicChevron} aria-hidden="true">
                    <svg viewBox="0 0 16 16" width="12" height="12">
                      <path
                        d="M6 3l5 5-5 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className={styles.topicText}>
                    <span className={styles.topicTitle}>
                      {topic.title}
                      {chosen && <span className={styles.chosen}>Your topic</span>}
                    </span>
                    <span className={styles.topicAbout}>{topic.about}</span>
                  </span>
                  <span className={styles.topicLevels}>
                    {versions.length} {versions.length === 1 ? 'reading' : 'readings'} ·{' '}
                    {[...new Set(versions.map((v) => v.level))].join(', ')}
                  </span>
                </summary>
                <ul className={styles.list}>
                  {versions.map((text) => (
                    <ReadingCard key={text.id} text={text} />
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </Collapsible>

        <Collapsible
          id="vocabulary"
          title="Vocabulary"
          summary={`${vocabCount} words · by topic and by function`}
          actions={
            <Link to="/resources/vocabulary" className="btn">
              Open vocabulary
            </Link>
          }
        >
          <ul className={styles.exerciseLinks}>
            {vocabGroups
              .filter((g) => g.words.length)
              .map((g) => (
                <li key={g.id}>
                  <Link
                    to={`/resources/vocabulary?${g.kind === 'function' ? 'by=function&' : ''}group=${g.id}`}
                    className={styles.exerciseCard}
                  >
                    <span className={styles.nextLabel}>{g.kind === 'topic' ? 'Topic' : 'Function'}</span>
                    <span className={styles.vocabTitle}>{g.title}</span>
                    <span className={styles.exerciseAbout}>{g.words.length} words</span>
                  </Link>
                </li>
              ))}
          </ul>
        </Collapsible>

        <Collapsible
          id="exercises"
          title="Exercises"
          summary={`Write and translate${writing ? ' (in progress)' : ''} · Proofread (${proofread} sentences) · The Squeeze${due ? ` (${due} due)` : ''}`}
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
                <span className={styles.exerciseAbout}>Five sentences about your life, in English and then in {language.name}.</span>
              </Link>
            </li>
            <li>
              <Link to="/exercises/proofread" className={styles.exerciseCard}>
                <span className={styles.exerciseTitle}>Proofread</span>
                <span className={styles.exerciseAbout}>Find and fix the mistakes, some of them your own.</span>
              </Link>
            </li>
            <li>
              <Link to="/exercises/squeeze" className={styles.exerciseCard}>
                <span className={styles.exerciseTitle}>The Squeeze</span>
                <span className={styles.exerciseAbout}>
                  {due ? `${due} of your mistakes are back to try again, plus practice.` : 'Your mistakes, back a few days later, plus practice.'}
                </span>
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
      <Lang as="h3" className={styles.title}>
        {text.title}
      </Lang>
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
