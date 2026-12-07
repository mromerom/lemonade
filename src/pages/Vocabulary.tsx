import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Cited from '../components/Cited';
import Mixed from '../components/Mixed';
import {
  mainGloss,
  vocabGroup,
  vocabGroups,
  vocabIntro,
  vocabStatus,
  WORD_TYPES,
  wordType,
  type VocabWord,
  type WordType,
} from '../lib/vocabulary';
import { useLearner } from '../store/learnerStore';
import styles from './Vocabulary.module.css';

const STATUS_LABEL = { new: 'Not in your word bank', learning: 'Learning', known: 'Known', mixed: 'Partly known' } as const;

/**
 * Browse the words Lemonade teaches, by topic or by function, filtered by
 * word type, with the English hidden or shown. No test: just look.
 */
export default function Vocabulary() {
  const [params, setParams] = useSearchParams();
  const kind = params.get('by') === 'function' ? 'function' : 'topic';
  const groups = vocabGroups.filter((g) => g.kind === kind && g.words.length);
  const group = vocabGroup(params.get('group')) ?? groups[0];
  const [type, setType] = useState<WordType | 'all'>('all');
  const [showEnglish, setShowEnglish] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const counts = new Map<WordType, number>();
  for (const w of group?.words ?? []) counts.set(wordType(w), (counts.get(wordType(w)) ?? 0) + 1);
  const shown = (group?.words ?? []).filter((w) => type === 'all' || wordType(w) === type);
  const go = (next: Record<string, string>) => {
    setParams(next, { replace: true });
    setType('all');
    setRevealed(new Set());
  };

  return (
    <div className={styles.page}>
      <section className={styles.intro}>
        <BackLink />
        <h1>Vocabulary</h1>
        <p>
          <Cited text={vocabIntro} />
        </p>
      </section>

      <div className={styles.controls}>
        <div className={styles.tabs} role="group" aria-label="Group words">
          {(['topic', 'function'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={styles.tab}
              aria-pressed={kind === k}
              onClick={() => go(k === 'function' ? { by: 'function' } : {})}
            >
              {k === 'topic' ? 'By topic' : 'By function'}
            </button>
          ))}
        </div>
        <div className={styles.groups} role="group" aria-label={kind === 'topic' ? 'Topics' : 'Functions'}>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              className={styles.groupBtn}
              aria-pressed={g === group}
              onClick={() => go({ ...(kind === 'function' ? { by: 'function' } : {}), group: g.id })}
            >
              {g.title} <span className={styles.count}>{g.words.length}</span>
            </button>
          ))}
        </div>
      </div>

      {group && (
        <section className={styles.card} aria-labelledby="group-title">
          <div className={styles.groupHead}>
            <div>
              <h2 id="group-title" className={styles.h2}>
                {group.title}
              </h2>
              <p className={styles.about}>
                <Mixed text={group.about} />
              </p>
            </div>
            <Link to={`/vocabulary/practice?group=${group.id}`} className="btn btn-primary">
              Practice these words
            </Link>
          </div>

          <div className={styles.toolbar}>
            <div className={styles.types} role="group" aria-label="Word type">
              <button type="button" className={styles.type} aria-pressed={type === 'all'} onClick={() => setType('all')}>
                All <span className={styles.count}>{group.words.length}</span>
              </button>
              {WORD_TYPES.filter((t) => counts.get(t.id)).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={styles.type}
                  aria-pressed={type === t.id}
                  onClick={() => setType(t.id)}
                >
                  {t.label} <span className={styles.count}>{counts.get(t.id)}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showEnglish}
              className={styles.switchRow}
              onClick={() => {
                setShowEnglish((s) => !s);
                setRevealed(new Set());
              }}
            >
              <span className={styles.switchLabel}>Show English</span>
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchThumb} />
              </span>
            </button>
          </div>
          {!showEnglish && <p className={styles.hint}>Try to recall each meaning, then tap a word to check it.</p>}

          <ul className={styles.words}>
            {shown.map((w) => (
              <WordRow
                key={w.key}
                word={w}
                open={showEnglish || revealed.has(w.key)}
                onToggle={() =>
                  setRevealed((r) => {
                    const next = new Set(r);
                    if (next.has(w.key)) next.delete(w.key);
                    else next.add(w.key);
                    return next;
                  })
                }
                canHide={!showEnglish}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function WordRow({
  word,
  open,
  onToggle,
  canHide,
}: {
  word: VocabWord;
  open: boolean;
  onToggle: () => void;
  canHide: boolean;
}) {
  const { state, dispatch } = useLearner();
  const status = vocabStatus(state, word.key);
  return (
    <li className={styles.word}>
      <button
        type="button"
        className={styles.wordMain}
        aria-expanded={canHide ? open : undefined}
        onClick={canHide ? onToggle : undefined}
        disabled={!canHide}
      >
        <span className={styles.es} lang="es">
          {word.key}
        </span>
        <span className={styles.pos}>{word.pos}</span>
        <span className={styles.en}>
          {open ? mainGloss(word) : <span className={styles.hidden}>Tap to show</span>}
        </span>
      </button>
      <span className={styles.side}>
        {status === 'new' ? (
          <button type="button" className={styles.add} onClick={() => dispatch({ type: 'addVocabWord', key: word.key })}>
            + Word bank
          </button>
        ) : (
          <span className={`${styles.status} ${styles[status]}`}>{STATUS_LABEL[status]}</span>
        )}
      </span>
    </li>
  );
}
