import { useState } from 'react';
import { Link } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Mixed from '../components/Mixed';
import ReviewRun from '../components/review/ReviewRun';
// Shared by the review pages: badges for why an item is here, and the summary's headings and lists.
import review from '../components/review/review.module.css';
import { whenLabel, type RoundItem } from '../lib/review';
import { CATEGORY_LABEL, EXERCISE_LABEL, sipOptions, sipRound, type SipChoice } from '../lib/sourSip';
import { useLearner } from '../store/learnerStore';
import styles from './SourSip.module.css';

/**
 * The Sour Sip: retry mistakes now, rather than wait for The Squeeze to
 * bring them back. The learner picks which. Optional, and it never changes
 * a mistake's date: The Squeeze still checks later that it has stuck.
 */
export default function SourSip() {
  const { state } = useLearner();
  const [choice, setChoice] = useState<SipChoice>();
  const [round, setRound] = useState<RoundItem[]>();
  const options = sipOptions(state);
  const nothing = !options.exercises.length;

  function start(c: SipChoice) {
    setChoice(c);
    setRound(sipRound(state, c));
  }

  if (choice && round) {
    return (
      <ReviewRun
        title="The Sour Sip"
        back={{ to: '/exercises', label: 'Exercises' }}
        items={round}
        origin={(item) => {
          const m = item.mistake!;
          return (
            <>
              <span className={review.badge}>Your mistake</span> from {m.from}
              {m.place === 'limoncello' ? ' · waiting in Limoncello Shots' : ` · back in The Squeeze ${whenLabel(m.dueAt)}`}
            </>
          );
        }}
        // Retrying is for the learner's own peace of mind: nothing is recorded.
        onResult={() => {}}
        summary={(results) => {
          const right = results.filter(Boolean).length;
          return (
            <>
              <h1 className={review.h1}>Sip done</h1>
              <p className={review.lead}>
                {right} of {round.length} right.
              </p>
              <ul className={review.list}>
                <li>
                  Trying again here doesn’t change when {round.length === 1 ? 'it comes' : 'they come'} back: The Squeeze
                  still checks, a few days on, that {round.length === 1 ? 'it’s' : 'they’ve'} stuck.
                </li>
              </ul>
              <div className={review.actions}>
                <button type="button" className="btn btn-quiet" onClick={() => setChoice(undefined)}>
                  Pick other mistakes
                </button>
                <button type="button" className="btn btn-primary" onClick={() => start(choice)}>
                  Try these again
                </button>
              </div>
            </>
          );
        }}
        empty={<p className={review.lead}>No mistakes match that any more.</p>}
      />
    );
  }

  return (
    <div className={styles.page}>
      <BackLink to="/exercises" label="Exercises" />
      <header>
        <h1 className={styles.h1}>The Sour Sip</h1>
        <p className={styles.lead}>
          Want another go at something you got wrong, without waiting? Pick which mistakes to try again. It’s up to you:
          they come back in The Squeeze on their dates either way, and trying them here doesn’t change that.
        </p>
      </header>

      {nothing ? (
        <p>No mistakes to try again. When you get something wrong, it shows up here too.</p>
      ) : (
        <>
          {options.recent && (
            <section aria-labelledby="sip-recent" className={styles.group}>
              <h2 id="sip-recent" className={styles.h2}>
                Your last exercise
              </h2>
              <div className={styles.choices}>
                <button type="button" className={styles.choice} onClick={() => start({ by: 'recent' })}>
                  {options.recent.from} <span className={styles.count}>{options.recent.count}</span>
                </button>
              </div>
            </section>
          )}
          <section aria-labelledby="sip-category" className={styles.group}>
            <h2 id="sip-category" className={styles.h2}>
              By error type
            </h2>
            <div className={styles.choices}>
              {options.categories.map(({ category, count }) => (
                <button key={category} type="button" className={styles.choice} onClick={() => start({ by: 'category', category })}>
                  <Mixed text={CATEGORY_LABEL[category]} /> <span className={styles.count}>{count}</span>
                </button>
              ))}
            </div>
          </section>
          <section aria-labelledby="sip-exercise" className={styles.group}>
            <h2 id="sip-exercise" className={styles.h2}>
              By exercise
            </h2>
            <div className={styles.choices}>
              {options.exercises.map(({ type, count }) => (
                <button key={type} type="button" className={styles.choice} onClick={() => start({ by: 'exercise', type })}>
                  {EXERCISE_LABEL[type]} <span className={styles.count}>{count}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      <p className={styles.more}>
        <Link to="/curriculum?section=review">See when each mistake comes back</Link>
      </p>
    </div>
  );
}
