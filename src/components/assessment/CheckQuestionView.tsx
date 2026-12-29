import Mixed from '../Mixed';
import { ProofreadEditor } from '../proofread/ProofreadSentence';
import type { CheckAnswer, CheckQuestion } from '../../lib/unitCheck';
import type { Edit } from '../../lib/proofread';
import styles from './CheckQuestionView.module.css';
import { language } from '../../languages';
import Lang from '../Lang';

/** One question of a unit check or unlock assessment, with its answer control; nothing is graded here. */
export default function CheckQuestionView({
  question,
  answer,
  onAnswer,
}: {
  question: CheckQuestion;
  answer: CheckAnswer | undefined;
  onAnswer: (a: CheckAnswer) => void;
}) {
  const text = answer && answer !== 'no-mistake' && 'text' in answer ? answer.text : '';

  if (question.part === 'fill') {
    const [before, after] = question.item.text.split('___');
    return (
      <>
        <p className={styles.instructions}>Fill in the blank.</p>
        <Lang as="p" className={styles.sentence}>
          {before}
          <input
            className={styles.blank}
            lang={language.code}
            value={text}
            aria-label="The missing words"
            onChange={(e) => onAnswer({ text: e.target.value })}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            style={{ width: `${Math.max(6, text.length + 2)}ch` }}
            autoFocus
          />
          {after}
        </Lang>
        {question.item.en && (
          <details className={styles.english}>
            <summary>In English</summary>
            {question.item.en}
          </details>
        )}
      </>
    );
  }

  if (question.part === 'proofread') {
    const noMistake = answer === 'no-mistake';
    const edits = answer && answer !== 'no-mistake' && 'edits' in answer ? answer.edits : [];
    return (
      <>
        <p className={styles.instructions}>
          Is there a mistake? Tap a wrong word, or drag across several, and type the fix in its place. Or say there’s no
          mistake.
        </p>
        {question.item.mine && <p className={styles.mine}>You wrote this: {question.item.mine.from}</p>}
        {noMistake ? (
          <Lang as="p" className={styles.sentence}>
            {question.item.sentence}
          </Lang>
        ) : (
          <ProofreadEditor
            item={question.item}
            edits={edits}
            setEdits={(update: (e: Edit[]) => Edit[]) => onAnswer({ edits: update(edits) })}
          />
        )}
        <button
          type="button"
          className={`btn btn-quiet ${styles.noMistake}`}
          aria-pressed={noMistake}
          onClick={() => onAnswer(noMistake ? { edits: [] } : 'no-mistake')}
        >
          <span aria-hidden="true">{noMistake ? '✓ ' : ''}</span>
          No mistake
        </button>
      </>
    );
  }

  return (
    <>
      <p className={styles.instructions}>Write one sentence in {language.name}.</p>
      <Lang as="p" className={styles.prompt}>
        <Mixed text={question.item.text} />
      </Lang>
      <label className={styles.label}>
        Your sentence
        <textarea
          className={styles.textarea}
          lang={language.code}
          rows={3}
          value={text}
          onChange={(e) => onAnswer({ text: e.target.value })}
          spellCheck={false}
          autoFocus
        />
      </label>
    </>
  );
}
