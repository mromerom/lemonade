import { useState } from 'react';
import { Link } from 'react-router-dom';
import { curriculum, levels } from '../../content/curriculum';
import { checkpoints, currentUnit, pathState, placementOf, PLACEMENTS } from '../../lib/path';
import { settingsOf } from '../../lib/settings';
import { topicProgress } from '../../lib/vocabAssessment';
import { language } from '../../languages';
import { useLearner } from '../../store/learnerStore';
import Cited from '../Cited';
import LevelBars from '../LevelBars';
import PathProgress from '../PathProgress';
import Placement from '../Placement';
import ProgressBar from '../ProgressBar';
import TestingBar, { TestButton } from '../TestingBar';
import SqueezeSection from './SqueezeSection';
import styles from './Curriculum.module.css';

/**
 * The curriculum as a whole (/curriculum): what it is, where the learner is
 * on it, The Squeeze, the reading topics, and the references.
 */
export default function Overview() {
  return (
    <div className={styles.overview}>
      <h2 className={styles.unitTitle}>Overview</h2>
      <p className={styles.lead}>
        <Cited text={curriculum.intro} />
      </p>
      <WhereYouAre />
      <SqueezeSection />
      <ReadingTopics />
      <References />
    </div>
  );
}

function WhereYouAre() {
  const { state, dispatch } = useLearner();
  const current = currentUnit(state);
  const reached = [...checkpoints(state)];
  const [placing, setPlacing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  return (
    <section aria-labelledby="where-title" className={styles.card}>
      <h2 id="where-title" className={styles.h2}>
        Where you are
      </h2>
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
          in the blank, Proofread, and writing sentences). The demo learner starts with the A1 checkpoints reached. With
          the recommended order off, each level shows a plain bar of the units you’ve completed instead.
        </p>
      </details>
    </section>
  );
}

function ReadingTopics() {
  const { state, dispatch } = useLearner();
  const chosen = pathState(state).topics;
  return (
    <section aria-labelledby="topics-title">
      <h2 id="topics-title" className={styles.h2}>
        Reading topics
      </h2>
      <p className={styles.hint}>
        Every topic has readings at different levels. The ones you choose are suggested first. Each topic’s bar shows how
        much of its vocabulary you’ve answered right both ways in vocabulary assessments; there’s no requirement to
        finish one before another.
      </p>
      <div className={styles.topics}>
        {curriculum.topics.map((t) => {
          const on = chosen.includes(t.id);
          const words = topicProgress(state, t.id);
          return (
            <div key={t.id} className={styles.topicCell}>
              <button type="button" className={styles.topic} aria-pressed={on} onClick={() => dispatch({ type: 'toggleTopic', id: t.id })}>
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
  );
}

function References() {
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
