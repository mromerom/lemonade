import { useState } from 'react';
import { correctNote, gradeTarget, targetAnswer } from '../../lib/gradeTarget';
import { resolves, type ProofreadResult } from '../../lib/proofread';
import { asksForForm, blankWordEn } from '../../lib/targetWord';
import type { Exercise } from '../../lib/review';
import { gradeWordQuestion, displayForm, type WordGrade } from '../../lib/vocabAssessment';
import type { VocabWord } from '../../lib/vocabulary';
import ProofreadSentence from '../proofread/ProofreadSentence';
import type { Target } from '../../types';
import WordPrompt from '../assessment/WordPrompt';
import { WrongRight } from '../Feedback';
import Mixed from '../Mixed';
import TestingBar, { TestButton } from '../TestingBar';
import styles from './ExerciseCard.module.css';
import { language } from '../../languages';
import Lang from '../Lang';

interface CardProps {
  onResult: (correct: boolean) => void;
  onNext: () => void;
  /** The last one in the run: the button says so */
  last: boolean;
}

/**
 * One exercise from the learner's mistakes or practice, checked straight
 * away: a word or verb form to type, a vocabulary word, or a Proofread
 * sentence. Shared by The Squeeze, Limoncello Shots and The Sour Sip.
 */
export default function ExerciseCard({ exercise, ...props }: CardProps & { exercise: Exercise }) {
  if (exercise.kind === 'recall') return <Recall target={exercise.target} {...props} />;
  if (exercise.kind === 'word') return <WordRecall word={exercise.word} {...props} />;
  return <ProofreadCard exercise={exercise} {...props} />;
}

const nextLabel = (last: boolean) => (last ? 'See how it went →' : 'Next →');

/** Testing tools: a plausible wrong answer (another person's form, or a misspelling). */
function wrongAnswer(target: Target): string {
  const right = targetAnswer(target);
  if (target.kind === 'form') {
    const other = Object.values(target.forms).find((f) => f && f !== right);
    if (other) return other;
  }
  return right.length > 3 ? right.slice(0, -1) : `${right}s`;
}

/** A word or verb form from a reading, typed from memory. */
function Recall({ target, onResult, onNext, last }: CardProps & { target: Target }) {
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
      <Lang as="p" className={styles.prompt}>
        {target.post.prompt}
      </Lang>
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
          lang={language.code}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={!!checked}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={asksForForm(target) ? blankWordEn(target) : undefined}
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
            {nextLabel(last)}
          </button>
        </div>
      )}
    </form>
  );
}

/** A word from a vocabulary assessment, practiced from English, with its marker (an article in Spanish) for nouns. */
function WordRecall({ word, onResult, onNext, last }: CardProps & { word: VocabWord }) {
  const question = { id: word.key, word, direction: 'toLanguage' as const };
  const [typed, setTyped] = useState('');
  const [grade, setGrade] = useState<WordGrade | null>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim() || grade) return;
    const g = gradeWordQuestion(question, typed);
    setGrade(g);
    onResult(g.correct);
  }

  const note = grade?.note ?? word.note;
  return (
    <form className={styles.card} onSubmit={check}>
      <TestingBar>
        <TestButton disabled={!!grade} onClick={() => setTyped(displayForm(word))}>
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
          {note && (
            <p className={styles.note}>
              <Mixed text={note} />
            </p>
          )}
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {nextLabel(last)}
          </button>
        </div>
      )}
    </form>
  );
}

/** A Proofread sentence: one of the learner's own, or from the written set. */
function ProofreadCard({ exercise, onResult, onNext, last }: CardProps & { exercise: Extract<Exercise, { kind: 'proofread' }> }) {
  const [result, setResult] = useState<ProofreadResult>();
  return (
    <>
      <p className={styles.instructions}>Is there a mistake? Tap a wrong word, or drag across several, and type the fix in its place.</p>
      <ProofreadSentence
        item={exercise.item}
        result={result}
        onResult={(r: ProofreadResult) => {
          setResult(r);
          onResult(resolves(r.verdict));
        }}
        onNext={onNext}
        last={last}
        nextLabel={nextLabel(last)}
      />
    </>
  );
}
