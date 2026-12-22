import { useState, type ReactNode } from 'react';
import TestingBar, { TestButton } from '../TestingBar';
import styles from './Assessment.module.css';

/**
 * The shell every assessment shares: questions one at a time, free to move
 * back and forth and change an answer, and nothing graded until the learner
 * submits. Feedback comes all at once afterwards, from the page that uses it.
 */
export interface AssessmentProps<Q extends { id: string }, A> {
  questions: Q[];
  /** The question itself, with its answer control */
  renderQuestion: (question: Q, answer: A | undefined, setAnswer: (a: A) => void) => ReactNode;
  /** Whether an answer counts as given (an empty text box doesn't) */
  isAnswered: (answer: A | undefined) => boolean;
  onSubmit: (answers: Record<string, A>) => void;
  /** Testing tools: ways to fill every answer at once */
  fills?: { label: string; answers: () => Record<string, A> }[];
}

export default function Assessment<Q extends { id: string }, A>({
  questions,
  renderQuestion,
  isAnswered,
  onSubmit,
  fills = [],
}: AssessmentProps<Q, A>) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, A>>({});
  const [confirming, setConfirming] = useState(false);
  const question = questions[index];
  const unanswered = questions.filter((q) => !isAnswered(answers[q.id])).length;

  function go(i: number) {
    setIndex(i);
    setConfirming(false);
  }

  function submit() {
    if (unanswered && !confirming) setConfirming(true);
    else onSubmit(answers);
  }

  return (
    <div className={styles.shell}>
      {fills.length > 0 && (
        <TestingBar>
          {fills.map((f) => (
            <TestButton key={f.label} onClick={() => setAnswers(f.answers())}>
              {f.label}
            </TestButton>
          ))}
        </TestingBar>
      )}

      <nav aria-label="Questions" className={styles.nav}>
        <ol className={styles.numbers}>
          {questions.map((q, i) => {
            const done = isAnswered(answers[q.id]);
            return (
              <li key={q.id}>
                <button
                  type="button"
                  className={`${styles.number} ${done ? styles.answered : ''}`}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  {i + 1}
                  <span className="sr-only">{done ? ', answered' : ', no answer yet'}</span>
                  {done && (
                    <span className={styles.tick} aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section className={styles.card} aria-label={`Question ${index + 1} of ${questions.length}`}>
        <p className={styles.count}>
          Question {index + 1} of {questions.length}
        </p>
        {/* Keyed so each question starts with its own fresh controls. */}
        <div key={question.id} className={styles.question}>
          {renderQuestion(question, answers[question.id], (a) => setAnswers((all) => ({ ...all, [question.id]: a })))}
        </div>
        <div className={styles.moves}>
          <button type="button" className="btn btn-quiet" disabled={index === 0} onClick={() => go(index - 1)}>
            ← Previous
          </button>
          {index + 1 < questions.length && (
            <button type="button" className="btn" onClick={() => go(index + 1)}>
              Next →
            </button>
          )}
        </div>
      </section>

      <div className={styles.submit}>
        {confirming && (
          <p className={styles.confirm} role="alert">
            {unanswered === 1 ? '1 question has' : `${unanswered} questions have`} no answer yet. Submit anyway?
          </p>
        )}
        <button type="button" className="btn btn-primary" onClick={submit}>
          {confirming ? 'Submit anyway' : 'Submit answers'}
        </button>
        <span className={styles.hint}>You can go back and change any answer until you submit.</span>
      </div>
    </div>
  );
}
