import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  bestFix,
  fixEdits,
  gradeProofread,
  mistakeSpans,
  resolves,
  tokenize,
  wrongEdits,
  type Edit,
  type ProofreadItem,
  type ProofreadResult,
  type Token,
} from '../../lib/proofread';
import Mixed from '../Mixed';
import TestingBar, { TestButton } from '../TestingBar';
import styles from './ProofreadSentence.module.css';
import { language } from '../../languages';
import Lang from '../Lang';
import { useStressMarks } from '../../lib/useStressMarks';

/**
 * One Proofread sentence: the learner taps or drags over wrong words, which
 * turn into fields to fix them in place, or says there's no mistake.
 * Feedback comes right after. Used by Proofread and the review runs.
 */
/**
 * The sentence, ready to edit: tap or drag over words to turn them into a
 * field and type the fix. Controlled: the parent keeps the edits.
 */
export function ProofreadEditor({
  item,
  edits,
  setEdits,
  submitted = false,
}: {
  item: ProofreadItem;
  edits: Edit[];
  setEdits: (update: (edits: Edit[]) => Edit[]) => void;
  /** After grading: plain text, no fields */
  submitted?: boolean;
}) {
  const tokens = tokenize(item.sentence);
  // Until it's answered, no marks: the mistake isn't in the stress list, so it would be the one word without one.
  const stressed = useStressMarks();
  const mark = submitted ? stressed : (text: string) => text;
  const [drag, setDrag] = useState<{ anchor: number; current: number } | null>(null);
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const [focusStart, setFocusStart] = useState<number | null>(null);

  useEffect(() => {
    if (focusStart !== null) inputs.current.get(focusStart)?.focus();
  }, [focusStart, edits]);

  /** Turn tokens a..b into one field, merging with fields it touches. */
  function select(a: number, b: number) {
    let start = Math.min(a, b);
    let end = Math.max(a, b);
    const kept: Edit[] = [];
    let text = '';
    for (const e of edits) {
      if (e.end >= start - 1 && e.start <= end + 1 && touches(tokens, e, start, end)) {
        start = Math.min(start, e.start);
        end = Math.max(end, e.end);
        text = text || e.text;
      } else kept.push(e);
    }
    setEdits(() => [...kept, { start, end, text }].sort((x, y) => x.start - y.start));
    setFocusStart(start);
  }

  // Drag across words: follow the pointer, select on release. Refs keep the
  // window listeners reading the latest drag and edits.
  const dragRef = useRef(drag);
  const selectRef = useRef(select);
  useEffect(() => {
    dragRef.current = drag;
    selectRef.current = select;
  });
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: globalThis.PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-token]');
      if (el) setDrag((d) => (d ? { ...d, current: Number(el.dataset.token) } : d));
    };
    const up = () => {
      const d = dragRef.current;
      setDrag(null);
      if (d) selectRef.current(d.anchor, d.current);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging]);

  const dragged = (i: number) => drag && i >= Math.min(drag.anchor, drag.current) && i <= Math.max(drag.anchor, drag.current);

  function onWordDown(e: PointerEvent, i: number) {
    if (submitted) return;
    e.preventDefault();
    setDrag({ anchor: i, current: i });
  }

  function onWordKey(e: KeyboardEvent, i: number) {
    if (submitted || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    select(i, i);
  }

  function update(start: number, text: string) {
    setEdits((list) => list.map((e) => (e.start === start ? { ...e, text } : e)));
  }

  function remove(start: number) {
    setEdits((list) => list.filter((e) => e.start !== start));
  }

  // What to draw: each field (a selected run of tokens) or a single token.
  const pieces: ({ edit: Edit } | { token: number })[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const edit = submitted ? undefined : edits.find((e) => e.start === i);
    if (edit) {
      pieces.push({ edit });
      i = edit.end;
    } else pieces.push({ token: i });
  }

  const parts = pieces.map((piece) => {
    if ('edit' in piece) {
      const { edit } = piece;
      const original = tokens
        .slice(edit.start, edit.end + 1)
        .map((x) => x.text)
        .join('');
      return (
        <span key={`e${edit.start}`} className={styles.field}>
          <input
            ref={(el) => {
              if (el) inputs.current.set(edit.start, el);
              else inputs.current.delete(edit.start);
            }}
            className={styles.fieldInput}
            lang={language.code}
            value={edit.text}
            placeholder={original}
            aria-label={`Fix for “${original}”`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            style={{ width: `${Math.max(original.length, edit.text.length, 2) + 1.5}ch` }}
            onChange={(e) => update(edit.start, e.target.value)}
            onBlur={() => {
              // A field left empty goes back to the original words.
              if (!edit.text.trim()) setTimeout(() => remove(edit.start), 0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') remove(edit.start);
            }}
          />
          <button
            type="button"
            className={styles.undo}
            aria-label={`Put back “${original}”`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => remove(edit.start)}
          >
            ×
          </button>
        </span>
      );
    }
    const i = piece.token;
    const t = tokens[i];
    if (t.kind === 'word' && !submitted) {
      return (
        <span
          key={i}
          role="button"
          tabIndex={0}
          data-token={i}
          className={`${styles.word} ${dragged(i) ? styles.dragging : ''}`}
          onPointerDown={(e) => onWordDown(e, i)}
          onKeyDown={(e) => onWordKey(e, i)}
        >
          {mark(t.text)}
        </span>
      );
    }
    return (
      <span key={i} data-token={t.kind === 'word' ? i : undefined}>
        {mark(t.text)}
      </span>
    );
  });

  return (
    <Lang as="p" className={styles.sentence}>
      {parts}
    </Lang>
  );
}

export default function ProofreadSentence({
  item,
  result,
  onResult,
  onNext,
  last,
  nextLabel,
  onSwapCorrect,
}: {
  item: ProofreadItem;
  result?: ProofreadResult;
  onResult: (r: ProofreadResult) => void;
  onNext: () => void;
  last: boolean;
  /** Text for the button after the feedback */
  nextLabel?: string;
  /** Testing tools: swap in a sentence with no mistake */
  onSwapCorrect?: () => void;
}) {
  const tokens = tokenize(item.sentence);
  const [edits, setEdits] = useState<Edit[]>([]);
  const submitted = Boolean(result);
  const hasFix = edits.some((e) => e.text.trim());

  return (
    <div className={styles.card}>
      {item.mine && <p className={styles.mine}>You wrote this: {item.mine.from}</p>}
      {!submitted ? (
        <>
          <ProofreadEditor item={item} edits={edits} setEdits={setEdits} />
          <TestingBar note={item.fixes.length ? undefined : 'No mistake in this one.'}>
            <TestButton disabled={!item.fixes.length} onClick={() => setEdits(fixEdits(item, tokens))}>
              Fill the right fix
            </TestButton>
            <TestButton onClick={() => setEdits(wrongEdits(item, tokens))}>Fill a wrong fix</TestButton>
            {onSwapCorrect && (
              <TestButton disabled={!item.fixes.length} onClick={onSwapCorrect}>
                Swap in one with no mistake
              </TestButton>
            )}
          </TestingBar>
          <div className={styles.actions}>
            <button type="button" className="btn btn-quiet" onClick={() => onResult(gradeProofread(item, tokens, 'no-mistake'))}>
              No mistake
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!hasFix}
              onClick={() => onResult(gradeProofread(item, tokens, edits.filter((e) => e.text.trim())))}
            >
              Submit
            </button>
          </div>
          {!hasFix && edits.length > 0 && <p className={styles.hint}>Type the fix in the field, or × to put the words back.</p>}
        </>
      ) : (
        <Feedback item={item} tokens={tokens} result={result!} onNext={onNext} last={last} nextLabel={nextLabel} />
      )}
    </div>
  );
}

/** Does an existing field sit inside or right next to the new selection (spaces between count as next to)? */
function touches(tokens: Token[], e: Edit, start: number, end: number): boolean {
  if (e.end >= start && e.start <= end) return true;
  const between = (a: number, b: number) => tokens.slice(a + 1, b).every((t) => t.kind === 'space');
  return (e.end < start && between(e.end, start)) || (e.start > end && between(end, e.start));
}

// ---------- Feedback ----------

const VERDICT: Record<ProofreadResult['verdict'], { text: string; tone: 'good' | 'warn' | 'bad' }> = {
  right: { text: 'Right: there’s no mistake here.', tone: 'good' },
  fixed: { text: 'Fixed.', tone: 'good' },
  almost: { text: 'Fixed, apart from the accents.', tone: 'warn' },
  found: { text: 'You found the mistake, but the fix isn’t right yet.', tone: 'warn' },
  partly: { text: 'You found some of the mistakes, not all.', tone: 'warn' },
  missed: { text: 'There was a mistake here.', tone: 'bad' },
  changed: { text: 'This one was already correct.', tone: 'bad' },
};

/** The sentence with its words marked: mistakes in red (found or not). */
function Marked({ text, spans, found }: { text: string; spans: number[][]; found?: boolean[] }) {
  const tokens = tokenize(text);
  const mark = useStressMarks();
  // Each word's position among the words, as mistakeSpans counts them.
  const wordIndex = tokens.map((_, i) => tokens.slice(0, i + 1).filter((t) => t.kind === 'word').length - 1);
  return (
    <span lang={language.code}>
      {tokens.map((t, i) => {
        if (t.kind !== 'word') return <span key={i}>{t.text}</span>;
        const s = spans.findIndex((span) => span.includes(wordIndex[i]));
        if (s < 0) return <span key={i}>{mark(t.text)}</span>;
        return (
          <mark key={i} className={`${styles.mistake} ${found?.[s] ? styles.found : ''}`}>
            {mark(t.text)}
          </mark>
        );
      })}
    </span>
  );
}

function Feedback({
  item,
  result,
  onNext,
  last,
  nextLabel,
}: {
  item: ProofreadItem;
  tokens: Token[];
  result: ProofreadResult;
  onNext: () => void;
  last: boolean;
  nextLabel?: string;
}) {
  const v = VERDICT[result.verdict];
  const spans = mistakeSpans(item);
  const fix = bestFix(item, result.result);
  const edited = result.result !== item.sentence;
  const n = spans.length;
  return (
    <div className={styles.feedback}>
      <p className={`${styles.verdict} ${styles[v.tone]}`}>
        <strong>{v.text}</strong>
        {result.verdict === 'partly' && (
          <span>
            {' '}
            {result.found.filter(Boolean).length} of {n}.
          </span>
        )}
      </p>
      <dl className={styles.lines}>
        <div>
          <dt>The sentence</dt>
          <dd className={styles.sentenceSmall}>
            <Marked text={item.sentence} spans={spans} found={result.found} />
          </dd>
        </div>
        {edited && (
          <div>
            <dt>Your version</dt>
            <dd className={styles.sentenceSmall} lang={language.code}>
              <span className={styles[resolves(result.verdict) ? 'good' : 'bad']} aria-hidden="true">
                {resolves(result.verdict) ? '✓ ' : '✗ '}
              </span>
              {result.result}
            </dd>
          </div>
        )}
        {fix && result.verdict !== 'fixed' && (
          <div>
            <dt>Corrected</dt>
            <Lang as="dd" className={styles.sentenceSmall}>
              <span className={styles.good} aria-hidden="true">
                ✓{' '}
              </span>
              {fix}
            </Lang>
          </div>
        )}
      </dl>
      {n > 0 && result.verdict !== 'fixed' && (
        <p className={styles.legend}>
          <mark className={`${styles.mistake} ${styles.found}`}>Underlined</mark>: mistakes you found.{' '}
          <mark className={styles.mistake}>Highlighted</mark>: mistakes you missed.
        </p>
      )}
      <p className={styles.note}>
        <Mixed text={item.note} />
      </p>
      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" onClick={onNext}>
          {nextLabel ?? (last ? 'See how it went →' : 'Next sentence →')}
        </button>
      </div>
    </div>
  );
}

// ---------- End of the round ----------

