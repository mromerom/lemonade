import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { WrongRight } from '../components/Feedback';
import Mixed from '../components/Mixed';
import TestingBar, { TestButton } from '../components/TestingBar';
import { gradeTarget } from '../lib/gradeTarget';
import { FIRST_GAP } from '../lib/review';
import { mainGloss, vocabGroup, vocabRound, vocabTarget, type VocabItem } from '../lib/vocabulary';
import { useLearner } from '../store/learnerStore';
import styles from './Squeeze.module.css';
import own from './VocabPractice.module.css';

/**
 * Vocabulary practice: words only. Mostly typed from memory; new words are
 * first a choice, then typed later in the round to lock in the spelling.
 */
export default function VocabPractice() {
  const { state, dispatch } = useLearner();
  const [params] = useSearchParams();
  const groupId = params.get('group') ?? undefined;
  const group = vocabGroup(groupId);
  const [round, setRound] = useState(() => vocabRound(state, groupId));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const back = `/vocabulary${group ? `?${group.kind === 'function' ? 'by=function&' : ''}group=${group.id}` : ''}`;

  function record(item: VocabItem, correct: boolean) {
    setResults((r) => [...r, correct]);
    // A word met here goes into the word bank as one being learned.
    dispatch({ type: 'addVocabWord', key: item.word.key });
    // A typed word that went wrong comes back in The Squeeze.
    if (item.mode === 'typed' && !correct) {
      dispatch({ type: 'reviewAttempt', id: `v:${item.word.key}`, correct: false, isMistake: false });
    }
  }

  if (!round.length) {
    return (
      <div className={styles.page}>
        <BackLink to={back} label="Vocabulary" />
        <h1 className={styles.h1}>Vocabulary practice</h1>
        <p className={styles.lead}>There are no words to practice in this list yet.</p>
      </div>
    );
  }

  if (index >= round.length) {
    const right = results.filter(Boolean).length;
    const missed = [...new Set(round.filter((r, i) => r.mode === 'typed' && !results[i]).map((r) => r.word))];
    return (
      <div className={styles.page}>
        <BackLink to={back} label="Vocabulary" />
        <h1 className={styles.h1}>Round done</h1>
        <p className={styles.lead}>
          {right} of {round.length} right.
        </p>
        {missed.length > 0 ? (
          <>
            <p className={own.missedLead}>
              You’ll revisit {missed.length === 1 ? 'this word' : 'these words'} in The Squeeze in{' '}
              {Math.round(FIRST_GAP / 86_400_000)} days:
            </p>
            <ul className={own.missed}>
              {missed.map((w) => (
                <li key={w.key}>
                  <span lang="es" className={own.missedEs}>
                    {w.key}
                  </span>{' '}
                  · {mainGloss(w)}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Every word typed right.</p>
        )}
        <div className={styles.actions}>
          <Link to={back} className="btn btn-quiet">
            Back to the list
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setRound(vocabRound(state, groupId));
              setIndex(0);
              setResults([]);
            }}
          >
            Another round
          </button>
        </div>
      </div>
    );
  }

  const item = round[index];
  const last = index + 1 === round.length;
  const next = () => {
    setIndex((i) => i + 1);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className={styles.page}>
      <BackLink to={back} label="Vocabulary" />
      <div className={styles.head}>
        <h1 className={styles.h1}>{group ? group.title : 'Vocabulary'}</h1>
        <span className={styles.progress}>
          {index + 1} of {round.length}
        </span>
      </div>
      <p className={styles.origin}>
        {item.mode === 'choice' ? (
          <span className={`${styles.badge} ${styles.practice}`}>New word</span>
        ) : item.followUp ? (
          <span className={styles.badge}>Again, typed</span>
        ) : (
          <span className={`${styles.badge} ${styles.practice}`}>From memory</span>
        )}
        {item.followUp && ' You picked this one earlier. Now spell it.'}
      </p>
      {item.mode === 'choice' ? (
        <Choice key={index} item={item} onResult={(c) => record(item, c)} onNext={next} last={last} />
      ) : (
        <Typed key={index} item={item} onResult={(c) => record(item, c)} onNext={next} last={last} />
      )}
    </div>
  );
}

function Choice({
  item,
  onResult,
  onNext,
  last,
}: {
  item: VocabItem;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  last: boolean;
}) {
  const [picked, setPicked] = useState<string>();
  const right = picked === item.word.key;
  return (
    <div className={styles.card}>
      <p className={styles.prompt}>
        Which one means “{mainGloss(item.word)}”?
      </p>
      <div className={own.options} role="group" aria-label="Options">
        {item.options?.map((o) => (
          <button
            key={o}
            type="button"
            lang="es"
            className={`${own.option} ${picked && o === item.word.key ? own.optRight : ''} ${picked === o && !right ? own.optWrong : ''}`}
            disabled={!!picked}
            onClick={() => {
              setPicked(o);
              onResult(o === item.word.key);
            }}
          >
            {picked && o === item.word.key && <span aria-hidden="true">✓ </span>}
            {picked === o && !right && <span aria-hidden="true">✗ </span>}
            {o}
          </button>
        ))}
      </div>
      {picked && (
        <div className={styles.feedback} aria-live="polite">
          <p className={`${styles.verdict} ${right ? styles.good : styles.bad}`}>
            <strong>{right ? 'Right.' : `Not quite: it’s «${item.word.key}».`}</strong>
          </p>
          {item.word.note && (
            <p className={styles.note}>
              <Mixed text={item.word.note} />
            </p>
          )}
          <p className={own.later}>It’ll come back later in this round, to type.</p>
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {last ? 'See how it went →' : 'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}

function Typed({
  item,
  onResult,
  onNext,
  last,
}: {
  item: VocabItem;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  last: boolean;
}) {
  const target = vocabTarget(item.word);
  const [typed, setTyped] = useState('');
  const [grade, setGrade] = useState<ReturnType<typeof gradeTarget> | null>(null);
  const right = !!grade && (grade.verdict === 'correct' || grade.verdict === 'accent');
  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        if (!typed.trim() || grade) return;
        const g = gradeTarget(target, typed);
        setGrade(g);
        onResult(g.verdict === 'correct' || g.verdict === 'accent');
      }}
    >
      <p className={styles.prompt}>How do you say “{mainGloss(item.word)}” in Spanish?</p>
      {item.word.pos === 'verb' && <p className={styles.promptEn}>The infinitive.</p>}
      <TestingBar>
        <TestButton disabled={!!grade} onClick={() => setTyped(item.word.key)}>
          Fill the right answer
        </TestButton>
        <TestButton disabled={!!grade} onClick={() => setTyped(item.word.key.slice(0, -1))}>
          Fill a misspelling
        </TestButton>
      </TestingBar>
      <label className={styles.label}>
        Your answer
        <input
          className={styles.input}
          lang="es"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={!!grade}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
        />
      </label>
      {!grade ? (
        <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>
          Check
        </button>
      ) : (
        <div className={styles.feedback} aria-live="polite">
          <p className={`${styles.verdict} ${right ? styles.good : styles.bad}`}>
            <strong>{right ? (grade.verdict === 'accent' ? 'Right, but check the accent.' : 'Right.') : 'Not quite.'}</strong>
          </p>
          {(!right || grade.verdict === 'accent') && <WrongRight wrong={typed} right={item.word.key} />}
          {item.word.note && (
            <p className={styles.note}>
              <Mixed text={item.word.note} />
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
