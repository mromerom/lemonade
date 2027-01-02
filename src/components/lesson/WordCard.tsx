import { useId, useState } from 'react';
import { lookupTerm, senseOf } from '../../content';
import { wordStatus } from '../../lib/textWords';
import { useLearner } from '../../store/learnerStore';
import { hasFormGrammar } from '../../lib/grammar';
import { savedForms } from '../../lib/wordBank';
import type { LexiconEntry, Sense, WordStatus } from '../../types';
import FormGrammar from './FormGrammar';
import Lang from '../Lang';
import Mixed from '../Mixed';
import styles from './Reader.module.css';

const STATUS_LABEL: Record<Exclude<WordStatus, 'new'>, string> = {
  learning: 'Learning',
  known: 'Known',
};

interface Props {
  termKey: string;
  /** Sense used at this spot in the text; omitted means the default */
  senseId?: string;
  onClose: () => void;
  /** Start picking more words to group with this one (for touch screens, where there's no shift key) */
  onAddWords?: () => void;
}

/**
 * Details for a tapped word or phrase:
 *   1. the meaning in this context
 *   2. for phrases, each word's meaning inside the phrase
 *   3. other meanings this learner has already met (in any reading)
 *   4. every other meaning, behind a reveal
 */
export default function WordCard({ termKey, senseId, onClose, onAddWords }: Props) {
  const { state, dispatch } = useLearner();
  const [showAll, setShowAll] = useState(false);
  const entry = lookupTerm(termKey);
  const sense = senseOf(entry, senseId);
  const status = wordStatus(state, termKey, sense?.id);
  const otherForms = status !== 'known' ? savedForms(state, termKey, sense?.id) : [];

  const others = entry?.senses.filter((s) => s.id !== sense?.id) ?? [];
  const seenIds = new Set(state.words[termKey]?.senses ?? []);
  const seen = others.filter((s) => seenIds.has(s.id));
  const unseen = others.filter((s) => !seenIds.has(s.id));

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <Lang as="p" className={styles.cardWord}>
          {termKey}
        </Lang>
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {sense?.lemma && (
        <p className={styles.lemma}>
          from <Lang>{sense.lemma}</Lang>
        </p>
      )}
      {otherForms.length > 0 && (
        <p className={styles.formNote}>
          You’ve saved this word as <FormList forms={otherForms} />. This form has a status of its own.
        </p>
      )}
      <p className={styles.gloss}>{sense?.gloss ?? 'No translation yet.'}</p>
      {sense && hasFormGrammar(sense) && (
        <p className={styles.noteText}>
          <FormGrammar sense={sense} />
        </p>
      )}
      {sense?.note && (
        <p className={styles.noteText}>
          <Mixed text={sense.note} />
        </p>
      )}

      {entry?.words && <WordByWord words={entry.words} />}

      {seen.length > 0 && (
        <div className={styles.cardSection}>
          <p className={styles.cardLabel}>Other meanings you've seen</p>
          <SenseList senses={seen} />
        </div>
      )}

      {unseen.length > 0 &&
        (showAll ? (
          <div className={styles.cardSection}>
            <p className={styles.cardLabel}>{seen.length ? 'More meanings' : 'Other meanings'}</p>
            <SenseList senses={unseen} />
          </div>
        ) : (
          <button type="button" className={styles.moreBtn} onClick={() => setShowAll(true)}>
            {seen.length ? 'More meanings' : 'Other meanings'} ({unseen.length})
          </button>
        ))}

      {onAddWords && (
        <button type="button" className={styles.moreBtn} onClick={onAddWords}>
          Select more words with this one
        </button>
      )}

      {!entry?.name && (
        <div className={styles.statusRow} role="group" aria-label="Word status">
          {(['learning', 'known'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              className={`${styles.statusBtn} ${status === s ? styles[`pick_${s}`] : ''}`}
              onClick={() => dispatch({ type: 'setWordStatus', key: termKey, status: s, sense: sense?.id })}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SenseList({ senses }: { senses: Sense[] }) {
  return (
    <ul className={styles.senses}>
      {senses.map((s) => (
        <li key={s.id}>
          <span className={styles.senseGloss}>{s.gloss}</span>
          {s.lemma && (
            <span className={styles.senseMeta}>
              {' '}
              from <Lang>{s.lemma}</Lang>
            </span>
          )}
          {s.note && (
            <span className={styles.senseNote}>
              <Mixed text={s.note} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * A phrase's words, each with what it means inside the phrase and which form
 * it is: read down, the meanings give the literal sense ("gives" "(to) him"),
 * and the grammar says why each word has its shape.
 */
function WordByWord({ words }: { words: NonNullable<LexiconEntry['words']> }) {
  const parts = words.map((w) => ({ word: w.word, sense: senseOf(lookupTerm(w.word), w.sense) }));
  const anyGrammar = parts.some(({ sense }) => sense && (hasFormGrammar(sense) || sense.lemma));
  const labelId = useId();
  return (
    <div className={styles.cardSection}>
      <p className={styles.cardLabel} id={labelId}>
        Word by word
      </p>
      <table className={styles.parts} aria-labelledby={labelId}>
        <thead>
          <tr>
            <th scope="col">Word</th>
            <th scope="col">Meaning here</th>
            {anyGrammar && <th scope="col">Grammar</th>}
          </tr>
        </thead>
        <tbody>
          {parts.map(({ word, sense }) => (
            <tr key={word}>
              <th scope="row">
                <Lang>{word}</Lang>
              </th>
              <td>{sense?.gloss ?? '?'}</td>
              {anyGrammar && (
                <td className={styles.partGrammar}>
                  {sense && <FormGrammar sense={sense} />}
                  {sense?.lemma && (
                    <span className={styles.partLemma}>
                      from <Lang>{sense.lemma}</Lang>
                    </span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "моя", "моя and мою", "моя, мою and моє"; past three, "and 2 more". */
function FormList({ forms }: { forms: string[] }) {
  const shown = forms.slice(0, 3);
  const more = forms.length - shown.length;
  return shown.map((form, i) => (
    <span key={form}>
      {i > 0 && (i === shown.length - 1 && !more ? ' and ' : ', ')}
      <Lang className={styles.formNoteWord}>{form}</Lang>
      {i === shown.length - 1 && more > 0 && ` and ${more} more`}
    </span>
  ));
}
