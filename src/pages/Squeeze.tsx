import { useState } from 'react';
import { Link } from 'react-router-dom';
import Mixed from '../components/Mixed';
import ReviewRun from '../components/review/ReviewRun';
// Shared by the review pages: badges for why an item is here, and the summary's headings and lists.
import styles from '../components/review/review.module.css';
import { FIRST_GAP, SECOND_GAP, squeezeRound, waitingMistakes, whenLabel, type RoundItem } from '../lib/review';
import { useLearner } from '../store/learnerStore';

const days = (gap: number) => Math.round(gap / (24 * 60 * 60 * 1000));

/**
 * The Squeeze: a mixed round of exercises. Mistakes that are due come first,
 * the most recent first, then practice from the units with the most errors
 * and from units already finished, plus a look ahead.
 */
export default function Squeeze() {
  const { state, dispatch } = useLearner();
  const [round, setRound] = useState(() => squeezeRound(state));
  const [now] = useState(() => Date.now());

  function record(item: RoundItem, correct: boolean) {
    // A look ahead isn't a mistake when it goes wrong: it's how far along the learner already is.
    if (!item.probe) dispatch({ type: 'reviewAttempt', id: item.exercise.id, correct, isMistake: !!item.mistake });
    const units = item.mistake?.units.length ? item.mistake.units : item.unit ? [item.unit] : [];
    if (units.length) dispatch({ type: 'unitAnswers', answers: units.map((u) => ({ unit: u.id, correct })) });
  }

  const waiting = waitingMistakes(state);
  return (
    <ReviewRun
      title="The Squeeze"
      back={{ to: '/exercises', label: 'Exercises' }}
      items={round}
      origin={(item) => <Origin item={item} now={now} />}
      onResult={record}
      summary={(results) => <Summary round={round} results={results} onAgain={() => setRound(squeezeRound(state))} />}
      empty={
        <p className={styles.lead}>
          Nothing to do yet. Your mistakes come back here a few days after you make them
          {waiting.length ? `; the next one is due ${whenLabel(waiting[0].dueAt)}.` : '. Finish a reading or a writing set first.'}
        </p>
      }
    />
  );
}

/** Why this one is here: a mistake coming back, or practice for a unit. */
function Origin({ item, now }: { item: RoundItem; now: number }) {
  const m = item.mistake;
  const ago = m ? Math.max(1, Math.round((now - m.at) / (24 * 60 * 60 * 1000))) : 0;
  if (m) {
    return (
      <>
        <span className={styles.badge}>Your mistake</span> from {m.from}, {ago === 1 ? 'a day' : `${ago} days`} ago
        {m.fixed && ' · you fixed it on the second try'}
        {m.attempts.some((a) => !a.correct) && ' · missed again last time'}
      </>
    );
  }
  if (item.probe) {
    return (
      <>
        <span className={`${styles.badge} ${styles.probe}`}>Looking ahead</span>
        {item.unit && (
          <>
            {' '}
            <Mixed text={item.unit.title} /> ({item.unit.level}). Not graded as a mistake: it shows how much you already know.
          </>
        )}
      </>
    );
  }
  return (
    <>
      <span className={`${styles.badge} ${styles.practice}`}>Practice</span>
      {item.unit && (
        <>
          {' '}
          <Mixed text={item.unit.title} />
        </>
      )}
    </>
  );
}

function Summary({ round, results, onAgain }: { round: RoundItem[]; results: boolean[]; onAgain: () => void }) {
  const right = results.filter(Boolean).length;
  const mistakes = round.filter((r) => r.mistake);
  const back = mistakes.filter((r) => results[round.indexOf(r)]).length;
  const missed = mistakes.length - back;
  const practiceWrong = round.filter((r, i) => !r.mistake && !r.probe && !results[i]).length;
  const probes = round.filter((r) => r.probe);
  const probesRight = probes.filter((r) => results[round.indexOf(r)]).length;
  return (
    <>
      <h1 className={styles.h1}>Round done</h1>
      <p className={styles.lead}>
        {right} of {round.length} right.
      </p>
      <ul className={styles.list}>
        {back > 0 && (
          <li>
            {back === 1 ? 'One mistake' : `${back} mistakes`} came back right. {back === 1 ? 'It returns' : 'They return'} once more
            in {days(SECOND_GAP)} days, to make sure {back === 1 ? 'it’s' : 'they’ve'} stuck; after that, {back === 1 ? 'it’s' : 'they’re'} done.
          </li>
        )}
        {missed > 0 && (
          <li>
            {missed === 1 ? 'The mistake you missed comes' : `The ${missed} mistakes you missed come`} back in {days(FIRST_GAP)} days.
          </li>
        )}
        {practiceWrong > 0 && (
          <li>
            {practiceWrong === 1
              ? `There was a mistake in 1 practice item. You’ll revisit it in ${days(FIRST_GAP)} days.`
              : `There were mistakes in ${practiceWrong} practice items. You’ll revisit them in ${days(FIRST_GAP)} days.`}
          </li>
        )}
        {probes.length > 0 && (
          <li>
            You got {probesRight} of {probes.length} looking-ahead {probes.length === 1 ? 'question' : 'questions'} right.
            They count toward your score for {probes.length === 1 ? 'that unit' : 'those units'}, but they don’t come back as mistakes.
          </li>
        )}
      </ul>
      <div className={styles.actions}>
        <Link to="/curriculum?section=review" className="btn btn-quiet">
          See what’s coming back
        </Link>
        <button type="button" className="btn btn-primary" onClick={onAgain}>
          Another round
        </button>
      </div>
    </>
  );
}
