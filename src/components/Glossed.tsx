import { useId, useState } from 'react';
import { curriculum, termParts } from '../content/curriculum';
import Mixed from './Mixed';
import styles from './Glossed.module.css';

/**
 * A paragraph of English with the language *marked* and [[term]] links to the
 * curriculum's glossary. Tapping a term opens what it means just below the
 * paragraph, where it can't cover the text or run off a narrow screen.
 */
export default function Glossed({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState<string>();
  const id = useId();
  return (
    <>
      <p className={className}>
        {termParts(text).map((part, i) =>
          part.term ? (
            <button
              key={i}
              type="button"
              className={styles.term}
              aria-expanded={open === part.term}
              aria-controls={open === part.term ? id : undefined}
              onClick={() => setOpen(open === part.term ? undefined : part.term)}
            >
              {part.text}
            </button>
          ) : (
            <Mixed key={i} text={part.text} />
          ),
        )}
      </p>
      {open && (
        <div id={id} role="note" className={styles.meaning} onKeyDown={(e) => e.key === 'Escape' && setOpen(undefined)}>
          <p>
            <strong>{open[0].toUpperCase() + open.slice(1)}:</strong> <Mixed text={curriculum.terms[open] ?? ''} />
          </p>
          <button type="button" className={styles.close} onClick={() => setOpen(undefined)} aria-label={`Close: ${open}`}>
            ×
          </button>
        </div>
      )}
    </>
  );
}
