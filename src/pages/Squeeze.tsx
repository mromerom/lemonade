import { useState } from 'react';
import { Link } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { WrongRight } from '../components/Feedback';
import Mixed from '../components/Mixed';
import { correctNote, gradeTarget, targetAnswer } from '../lib/gradeTarget';
import { resolves, type ProofreadResult } from '../lib/proofread';
import { FIRST_GAP, SECOND_GAP, squeezeRound, waitingMistakes, whenLabel, type RoundItem } from '../lib/review';
import type { Target } from '../types';
import TestingBar, { TestButton } from '../components/TestingBar';
import { useLearner } from '../store/learnerStore';
import WordPrompt from '../components/assessment/WordPrompt';
import { gradeWordQuestion, spanishOf, type WordGrade } from '../lib/vocabAssessment';
import type { VocabWord } from '../lib/vocabulary';
import { Sentence } from './Proofread';
import styles from './Squeeze.module.css';

/** Testing tools: a plausible wrong answer (another person's form, or a misspelling). */
function wrongAnswer(target: Target): string {
  const right = targetAnswer(target);
  if (target.kind === 'form') {
    const other = Object.values(target.forms).find((f) => f && f !== right);
    if (other) return other;
  }
  return right.length > 3 ? right.slice(0, -1) : `${right}s`;
}

/**
 * The Squeeze: a mixed round of exercises. Mistakes that are due come first,
 * then practice from the same units and from units already finished.
 */
export default function Squeeze() {
  const { state, dispatch } = useLearner();
  const [round, setRound] = useState(() => squeezeRound(state));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [now] = useState(() => Date.now());
  const [proofResult, setProofResult] = useState<ProofreadResult>();
  const finished = index >= round.length;
  const exercise = round[index]?.exercise;

  function record(correct: boolean) {
    const item = round[index];
    setResults((r) => [...r, correct]);
    // A look ahead isn't a mistake when it goes wrong: it's how far along the learner already is.
    if (!item.probe) dispatch({ type: 'reviewAttempt', id: item.exercise.id, correct, isMistake: !!item.mistake });
    const units = item.mistake?.units.length ? item.mistake.units : item.unit ? [item.unit] : [];
    if (units.length) dispatch({ type: 'unitAnswers', answers: units.map((u) => ({ unit: u.id, correct })) });
  }

  function next() {
    setProofResult(undefined);
    setIndex((i) => i + 1);
    window.scrollTo({ top: 0 });
  }

  if (!round.length) {
    const waiting = waitingMistakes(state);
    return (
      <div className={styles.page}>
        <BackLink to="/exercises" label="Exercises" />
        <h1 className={styles.h1}>The Squeeze</h1>
        <p className={styles.lead}>
          Nothing to do yet. Your mistakes come back here a few days after you make them
          {waiting.length ? `; the next one is due ${whenLabel(waiting[0].dueAt)}.` : '. Finish a reading or a writing set first.'}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <BackLink to="/exercises" label="Exercises" />
      {!finished ? (
        <>
          <div className={styles.head}>
            <h1 className={styles.h1}>The Squeeze</h1>
            <span className={styles.progress}>
              {index + 1} of {round.length}
            </span>
          </div>
          <Origin item={round[index]} now={now} />
          {exercise.kind === 'recall' ? (
            <Recall
              key={exercise.id}
              target={exercise.target}
              onResult={record}
              onNext={next}
              last={index + 1 === round.length}
            />
          ) : exercise.kind === 'word' ? (
            <WordRecall key={exercise.id} word={exercise.word} onResult={record} onNext={next} last={index + 1 === round.length} />
          ) : (
            <>
              <p className={styles.lead}>
                Is there a mistake? Tap a wrong word, or drag across several, and type the fix in its place.
              </p>
              <Sentence
                key={exercise.id}
                item={exercise.item}
                result={proofResult}
                onResult={(r: ProofreadResult) => {
                  setProofResult(r);
                  record(resolves(r.verdict));
                }}
                onNext={next}
                last={index + 1 === round.length}
                nextLabel={index + 1 === round.length ? 'See how it went →' : 'Next →'}
              />
            </>
          )}
        </>
      ) : (
        <Summary
          round={round}
          results={results}
          onAgain={() => {
            setRound(squeezeRound(state));
            setIndex(0);
            setResults([]);
          }}
        />
      )}
    </div>
  );
}

/** Why this one is here: a mistake coming back, or practice for a unit. */
function Origin({ item, now }: { item: RoundItem; now: number }) {
  const m = item.mistake;
  const days = m ? Math.max(1, Math.round((now - m.at) / (24 * 60 * 60 * 1000))) : 0;
  return (
    <p className={styles.origin}>
      {m ? (
        <>
          <span className={styles.badge}>Your mistake</span> from {m.from}, {days === 1 ? 'a day' : `${days} days`} ago
          {m.fixed && ' · you fixed it on the second try'}
          {m.attempts.some((a) => !a.correct) && ' · missed again last time'}
        </>
      ) : item.probe ? (
        <>
          <span className={`${styles.badge} ${styles.probe}`}>Looking ahead</span>
          {item.unit && (
            <>
              {' '}
              <Mixed text={item.unit.title} /> ({item.unit.level}). Not graded as a mistake: it shows how much you already know.
            </>
          )}
        </>
      ) : (
        <>
          <span className={`${styles.badge} ${styles.practice}`}>Practice</span>
          {item.unit && (
            <>
              {' '}
              <Mixed text={item.unit.title} />
            </>
          )}
        </>
      )}
    </p>
  );
}

/** A word or verb form from a reading, typed from memory. */
function Recall({
  target,
  onResult,
  onNext,
  last,
}: {
  target: Target;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  last: boolean;
}) {
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<ReturnType<typeof gradeTarget> | null>(null);
  const right = checked && (checked.verdict === 'correct' || checked.verdict === 'accent');

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim() || checked) return;
    const g = gradeTarget(target, typed);
    setChecked(g);
    onResult(g.verdict === 'correct' || g.verdict === 'accent');
  }

  const why = checked?.trapNote ?? checked?.variantNote ?? correctNote(target)?.note;
  return (
    <form className={styles.card} onSubmit={check}>
      <p className={styles.prompt} lang="es">
        {target.post.prompt}
      </p>
      {target.post.promptEn && (
        <details className={styles.promptEn}>
          <summary>In English</summary>
          {target.post.promptEn}
        </details>
      )}
      <TestingBar>
        <TestButton disabled={!!checked} onClick={() => setTyped(targetAnswer(target))}>
          Fill the right answer
        </TestButton>
        <TestButton disabled={!!checked} onClick={() => setTyped(wrongAnswer(target))}>
          Fill a wrong answer
        </TestButton>
      </TestingBar>
      <label className={styles.label}>
        Your answer
        <input
          className={styles.input}
          lang="es"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={!!checked}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
        />
      </label>
      {!checked ? (
        <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>
          Check
        </button>
      ) : (
        <div className={styles.feedback} aria-live="polite">
          <p className={`${styles.verdict} ${right ? styles.good : styles.bad}`}>
            <strong>{right ? (checked.verdict === 'accent' ? 'Right, but check the accent.' : 'Right.') : 'Not quite.'}</strong>
          </p>
          {!right || checked.verdict === 'accent' ? <WrongRight wrong={typed} right={targetAnswer(target)} /> : null}
          {why && (
            <p className={styles.note}>
              <Mixed text={why} />
            </p>
          )}
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {last ? 'See how it went →' : 'Next →'}
          </button>
        </div>
      )}
    </form>
  );
}

/** A word from a vocabulary assessment, practiced English → Spanish, with its article for nouns. */
function WordRecall({
  word,
  onResult,
  onNext,
  last,
}: {
  word: VocabWord;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  last: boolean;
}) {
  const question = { id: word.key, word, direction: 'toSpanish' as const };
  const [typed, setTyped] = useState('');
  const [grade, setGrade] = useState<WordGrade | null>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim() || grade) return;
    const g = gradeWordQuestion(question, typed);
    setGrade(g);
    onResult(g.correct);
  }

  return (
    <form className={styles.card} onSubmit={check}>
      <TestingBar>
        <TestButton disabled={!!grade} onClick={() => setTyped(spanishOf(word))}>
          Fill the right answer
        </TestButton>
        <TestButton disabled={!!grade} onClick={() => setTyped(word.key)}>
          Fill a wrong answer
        </TestButton>
      </TestingBar>
      <WordPrompt question={question} answer={typed} onChange={setTyped} readOnly={!!grade} />
      {!grade ? (
        <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>
          Check
        </button>
      ) : (
        <div className={styles.feedback} aria-live="polite">
          <p className={`${styles.verdict} ${grade.correct ? styles.good : styles.bad}`}>
            <strong>{grade.correct ? (grade.verdict === 'accent' ? 'Right, but check the accent.' : 'Right.') : 'Not quite.'}</strong>
          </p>
          {(!grade.correct || grade.verdict === 'accent') && <WrongRight wrong={typed} right={grade.expected} />}
          {(grade.note ?? word.note) && (
            <p className={styles.note}>
              <Mixed text={grade.note ?? word.note!} />
            </p>
          )}
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {last ? 'See how it went →' : 'Next →'}
          </button>
        </div>
      )}
    </form>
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
  const days = (gap: number) => Math.round(gap / (24 * 60 * 60 * 1000));
  return (
    <section className={styles.summary}>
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
    </section>
  );
}
