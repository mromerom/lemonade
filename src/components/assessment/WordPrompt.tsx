import { mainGloss } from '../../lib/vocabulary';
import { displayForm, type WordQuestion } from '../../lib/vocabAssessment';
import styles from './WordPrompt.module.css';
import { language } from '../../languages';
import Lang from '../Lang';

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
  const toLanguage = direction === 'toLanguage';
  return (
    <>
      {toLanguage ? (
        <p className={styles.prompt}>How do you say “{mainGloss(word)}” in {language.name}?</p>
      ) : (
        <p className={styles.prompt}>
          What does{' '}
          <Lang className={styles.spanish}>
            {displayForm(word)}
          </Lang>{' '}
          mean?
        </p>
      )}
      {toLanguage && word.pos === 'noun' && language.nouns.marked && <p className={styles.hint}>With its {language.nouns.markerName}.</p>}
      {toLanguage && word.pos === 'verb' && <p className={styles.hint}>The infinitive.</p>}
      <label className={styles.label}>
        {toLanguage ? `In ${language.name}` : 'In English'}
        <input
          className={styles.input}
          lang={toLanguage ? language.code : 'en'}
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
