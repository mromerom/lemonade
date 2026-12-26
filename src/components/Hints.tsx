import { useEffect, useRef, useState } from 'react';
import { hintFor } from '../lib/hints';
import { language } from '../languages';
import type { AnswerIssue, TranslationCheck } from '../types';
import { Tag } from './Feedback';
import styles from './Hints.module.css';
import Mixed from './Mixed';

/**
 * Guidance for a second try: what to look at, never the fix itself. The tense
 * a sentence needs is a button that opens its conjugation table.
 */

export function HintList({ check }: { check: TranslationCheck }) {
  return (
    <div className={styles.hints}>
      <ul className={styles.list}>
        {check.issues.map((issue, i) => (
          <li key={i}>
            <Tag text={issue.category} bad={issue.category !== 'accent'} />
            <span>
              <Mixed text={hintFor(issue)} />
            </span>
            {issue.tense && (
              <span className={styles.need}>
                Tense you need: <TenseButton issue={issue} tense={issue.tense} />
              </span>
            )}
          </li>
        ))}
      </ul>
      {check.pattern && (
        <p className={styles.pattern}>
          <span className={styles.label}>Pattern to follow</span>
          <Mixed text={check.pattern} />
        </p>
      )}
    </div>
  );
}

/** The tense's name, underlined; it opens the conjugation table. */
function TenseButton({ issue, tense }: { issue: AnswerIssue; tense: string }) {
  const [open, setOpen] = useState(false);
  const info = language.grammar.hintTenses[tense];
  return (
    <>
      <button type="button" className={styles.tense} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span lang={language.code}>{info.native}</span> ({info.en})
      </button>
      {open && <ConjugationDialog issue={issue} tense={tense} onClose={() => setOpen(false)} />}
    </>
  );
}

function ConjugationDialog({ issue, tense, onClose }: { issue: AnswerIssue; tense: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const info = language.grammar.hintTenses[tense];
  const c = issue.conjugation;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="conj-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop (the dialog itself, outside its content) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.dialogBody}>
        <div className={styles.dialogHead}>
          <h2 id="conj-title" className={styles.dialogTitle}>
            {c && (
              <>
                <span lang={language.code}>{c.verb}</span> ·{' '}
              </>
            )}
            <span lang={language.code}>{info.native}</span>
          </h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <p className={styles.roughly}>
          The {info.en}: roughly “{info.roughly}”. English and {language.name} tenses don’t match one to one, so think about
          what your sentence means.
        </p>
        {c ? (
          <table className={styles.table}>
            <tbody>
              {language.grammar.persons.map((p) => (
                <tr key={p}>
                  <th scope="row" lang={language.code}>
                    {p}
                  </th>
                  <td lang={language.code}>{c.forms[p]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.roughly}>There’s no table for this one.</p>
        )}
        <p className={styles.which}>Which person is doing the action in your sentence?</p>
      </div>
    </dialog>
  );
}
