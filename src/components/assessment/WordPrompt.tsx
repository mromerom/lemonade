import { mainGloss } from '../../lib/vocabulary';
import { spanishOf, type WordQuestion } from '../../lib/vocabAssessment';
import styles from './WordPrompt.module.css';

/** What a word question asks, in either direction, with the box to answer in. */
export default function WordPrompt({
  question,
  answer,
  onChange,
  readOnly,
}: {
  question: WordQuestion;
  answer: string;
  onChange: (answer: string) => void;
  readOnly?: boolean;
}) {
  const { word, direction } = question;
  const toSpanish = direction === 'toSpanish';
  return (
    <>
      {toSpanish ? (
        <p className={styles.prompt}>How do you say “{mainGloss(word)}” in Spanish?</p>
      ) : (
        <p className={styles.prompt}>
          What does{' '}
          <span lang="es" className={styles.spanish}>
            {spanishOf(word)}
          </span>{' '}
          mean?
        </p>
      )}
      {toSpanish && word.pos === 'noun' && <p className={styles.hint}>With its article.</p>}
      {toSpanish && word.pos === 'verb' && <p className={styles.hint}>The infinitive.</p>}
      <label className={styles.label}>
        {toSpanish ? 'In Spanish' : 'In English'}
        <input
          className={styles.input}
          lang={toSpanish ? 'es' : 'en'}
          value={answer}
          onChange={(e) => onChange(e.target.value)}
          readOnly={readOnly}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
        />
      </label>
    </>
  );
}
