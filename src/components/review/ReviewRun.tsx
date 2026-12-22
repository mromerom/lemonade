import { useState, type ReactNode } from 'react';
import type { RoundItem } from '../../lib/review';
import BackLink from '../BackLink';
import ExerciseCard from './ExerciseCard';
import styles from './review.module.css';

/**
 * A run of exercises from the learner's mistakes and practice, one at a
 * time, each checked straight away. The page using it says what an answer
 * does (reschedule a mistake, retire it, or nothing) and what the summary says.
 */
export default function ReviewRun({
  title,
  back,
  items,
  origin,
  onResult,
  summary,
  empty,
  tools,
}: {
  title: string;
  back: { to: string; label: string };
  items: RoundItem[];
  /** Above each exercise: why it's here */
  origin: (item: RoundItem) => ReactNode;
  onResult: (item: RoundItem, correct: boolean) => void;
  /** After the last one. To start another run, the page passes new items. */
  summary: (results: boolean[]) => ReactNode;
  /** When there's nothing to do */
  empty: ReactNode;
  /** Testing tools for this page, under the back link */
  tools?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  // A new run is a new set of items: start from the first.
  const [runItems, setRunItems] = useState(items);
  if (runItems !== items) {
    setRunItems(items);
    setIndex(0);
    setResults([]);
  }

  const item = items[index];
  const last = index + 1 === items.length;

  if (!items.length) {
    return (
      <div className={styles.page}>
        <BackLink to={back.to} label={back.label} />
        {tools}
        <h1 className={styles.h1}>{title}</h1>
        {empty}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <BackLink to={back.to} label={back.label} />
      {tools}
      {item ? (
        <>
          <div className={styles.head}>
            <h1 className={styles.h1}>{title}</h1>
            <span className={styles.progress}>
              {index + 1} of {items.length}
            </span>
          </div>
          <p className={styles.origin}>{origin(item)}</p>
          <ExerciseCard
            key={`${index}:${item.exercise.id}`}
            exercise={item.exercise}
            last={last}
            onResult={(correct) => {
              setResults((r) => [...r, correct]);
              onResult(item, correct);
            }}
            onNext={() => {
              setIndex((i) => i + 1);
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      ) : (
        <section className={styles.summary}>
          {summary(results)}
        </section>
      )}
    </div>
  );
}
