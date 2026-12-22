import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReviewRun from '../components/review/ReviewRun';
// Shared by the review pages: badges for why an item is here, and the summary's headings and lists.
import styles from '../components/review/review.module.css';
import TestingBar, { TestButton } from '../components/TestingBar';
import { limoncelloMistakes, limoncelloRound, SHOTS, type RoundItem } from '../lib/review';
import { useLearner } from '../store/learnerStore';

/**
 * Limoncello Shots: mistakes that have fermented, from units the learner
 * hasn't worked on for a month. A queue: the oldest come first, a few at a
 * time. Right, a mistake is done; wrong, it's fresh again and goes back to
 * The Squeeze.
 */
export default function Limoncello() {
  const { state, dispatch } = useLearner();
  const [round, setRound] = useState(() => limoncelloRound(state));
  const [now] = useState(() => Date.now());
  const waiting = limoncelloMistakes(state).length;

  function record(item: RoundItem, correct: boolean) {
    dispatch({ type: 'reviewAttempt', id: item.exercise.id, correct, isMistake: true });
    if (item.mistake?.units.length) {
      dispatch({ type: 'unitAnswers', answers: item.mistake.units.map((u) => ({ unit: u.id, correct })) });
    }
  }

  return (
    <ReviewRun
      tools={
        <TestingBar note="Then start a round.">
          <TestButton onClick={() => dispatch({ type: 'ageHistory', days: 31 })}>Move all history back a month</TestButton>
        </TestingBar>
      }
      title="Limoncello Shots"
      back={{ to: '/exercises', label: 'Exercises' }}
      items={round}
      origin={(item) => {
        const m = item.mistake!;
        const ago = Math.round((now - m.at) / (24 * 60 * 60 * 1000));
        return (
          <>
            <span className={styles.badge}>Fermented</span> from {m.from}, {ago} days ago
          </>
        );
      }}
      onResult={record}
      summary={(results) => {
        const right = results.filter(Boolean).length;
        const wrong = results.length - right;
        const left = limoncelloMistakes(state).length;
        return (
          <>
            <h1 className={styles.h1}>Shots done</h1>
            <p className={styles.lead}>
              {right} of {round.length} right.
            </p>
            <ul className={styles.list}>
              {right > 0 && <li>{right === 1 ? 'That one is' : 'Those are'} done: remembered after all that time.</li>}
              {wrong > 0 && (
                <li>
                  {wrong === 1 ? 'The one you missed goes' : `The ${wrong} you missed go`} back to The Squeeze, to come back in a
                  few days.
                </li>
              )}
              <li>{left ? `${left} more ${left === 1 ? 'is' : 'are'} waiting here.` : 'Nothing else has fermented.'}</li>
            </ul>
            <div className={styles.actions}>
              <Link to="/exercises" className="btn btn-quiet">
                Back to exercises
              </Link>
              {left > 0 && (
                <button type="button" className="btn btn-primary" onClick={() => setRound(limoncelloRound(state))}>
                  Another round
                </button>
              )}
            </div>
          </>
        );
      }}
      empty={
        <>
          <p className={styles.lead}>
            Mistakes come here from units you haven’t worked on for a month, {SHOTS} at a time, the oldest first.{' '}
            {waiting ? `${waiting} ${waiting === 1 ? 'is' : 'are'} waiting.` : 'Nothing has fermented yet.'}
          </p>
          {waiting > 0 && (
            <div className={styles.actions}>
              <button type="button" className="btn btn-primary" onClick={() => setRound(limoncelloRound(state))}>
                Start a round
              </button>
            </div>
          )}
        </>
      }
    />
  );
}
