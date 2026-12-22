import { useState } from 'react';
import { Link } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { FocusList } from '../components/Feedback';
import { areaFor, focusCollector } from '../lib/focus';
import { bestFix, buildRound, resolves, type ProofreadItem, type ProofreadResult } from '../lib/proofread';
import { unitsForArea } from '../lib/review';
import { proofreadSeeds } from '../content/exercises';
import { useLearner } from '../store/learnerStore';
import ProofreadSentence from '../components/proofread/ProofreadSentence';
import styles from './Proofread.module.css';

/**
 * Proofread: a round of sentences, one at a time. The learner taps or drags
 * over wrong words, which turn into fields to fix them in place, or says
 * there's no mistake. Feedback comes right after each sentence.
 */
export default function Proofread() {
  const { state, dispatch } = useLearner();
  const [round, setRound] = useState(() => {
    const r = buildRound(state);
    return r.length ? r : buildRound(state, 6, true);
  });
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ProofreadResult[]>([]);
  const finished = index >= round.length;

  function record(result: ProofreadResult) {
    setResults((r) => [...r, result]);
    if (resolves(result.verdict)) dispatch({ type: 'resolveProofread', id: round[index].id });
    // A written sentence missed here comes back in The Squeeze. (The learner's own sentences already do.)
    else if (proofreadSeeds.some((s) => s.id === round[index].id)) dispatch({ type: 'missProofread', id: round[index].id });
    const units = unitsForArea(round[index].area);
    if (units.length) dispatch({ type: 'unitAnswers', answers: units.map((u) => ({ unit: u.id, correct: resolves(result.verdict) })) });
  }

  /** Testing tools: put a sentence with no mistake here, from later in the round or the written set. */
  function swapInCorrect() {
    const later = round.findIndex((r, i) => i > index && !r.fixes.length);
    const next = [...round];
    if (later >= 0) [next[index], next[later]] = [next[later], next[index]];
    else {
      const resolved = new Set(state.proofread?.resolved ?? []);
      const pool = proofreadSeeds.filter((s) => !s.fixes.length && !round.some((r) => r.id === s.id));
      const seed = pool.find((s) => !resolved.has(s.id)) ?? pool[0];
      if (!seed) return;
      next[index] = seed;
    }
    setRound(next);
  }

  function again() {
    const r = buildRound(state);
    setRound(r.length ? r : buildRound(state, 6, true));
    setIndex(0);
    setResults([]);
  }

  return (
    <div className={styles.page}>
      <BackLink to="/exercises" label="Exercises" />
      {!finished ? (
        <>
          <div className={styles.head}>
            <h1 className={styles.h1}>Proofread</h1>
            <span className={styles.progress}>
              {index + 1} of {round.length}
            </span>
          </div>
          <p className={styles.lead}>
            Is there a mistake? Tap a wrong word, or drag across several, and type the fix in its place. There can be more
            than one mistake, or none.
          </p>
          <ProofreadSentence
            key={round[index].id + index}
            item={round[index]}
            result={results[index]}
            onResult={record}
            onNext={() => {
              setIndex((i) => i + 1);
              window.scrollTo({ top: 0 });
            }}
            last={index + 1 === round.length}
            onSwapCorrect={swapInCorrect}
          />
        </>
      ) : (
        <RoundSummary round={round} results={results} onAgain={again} />
      )}
    </div>
  );
}

// ---------- One sentence ----------

/** One sentence to proofread, with its feedback. Also used by The Squeeze. */
function RoundSummary({ round, results, onAgain }: { round: ProofreadItem[]; results: ProofreadResult[]; onAgain: () => void }) {
  const right = results.filter((r) => resolves(r.verdict)).length;
  const focus = focusCollector();
  round.forEach((item, i) => {
    const r = results[i];
    if (!r || resolves(r.verdict)) return;
    const area = item.fixes.length ? areaFor(item.area) : undefined;
    if (area) focus.add(area, { wrong: item.sentence, right: bestFix(item, r.result) ?? item.sentence });
  });
  const top = focus.top();
  return (
    <section className={styles.summary}>
      <h1 className={styles.h1}>Round done</h1>
      <p className={styles.lead}>
        {right} of {round.length} right. The ones you got right won’t come back; the others will, so you can try them again.
      </p>
      {top.length > 0 && (
        <div className={styles.focusBox}>
          <h2 className={styles.h2}>{top.length === 1 ? 'One thing to work on' : `${top.length} things to work on`}</h2>
          <FocusList focus={top} />
        </div>
      )}
      <div className={styles.actions}>
        <Link to="/exercises" className="btn btn-quiet">
          Back to exercises
        </Link>
        <button type="button" className="btn btn-primary" onClick={onAgain}>
          Another round
        </button>
      </div>
    </section>
  );
}
