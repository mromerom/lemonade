import { useState } from 'react';
import Switch from '../components/Switch';
import { Link, useSearchParams } from 'react-router-dom';
import Cited from '../components/Cited';
import Mixed from '../components/Mixed';
import {
  mainGloss,
  vocabGroup,
  allGroups,
  vocabGroups,
  vocabIntro,
  vocabStatus,
  WORD_TYPES,
  wordType,
  type VocabWord,
  type WordType,
} from '../lib/vocabulary';
import ProgressBar from '../components/ProgressBar';
import { isFilled, displayForm, statusFilterOf, topicProgress, type StatusFilter } from '../lib/vocabAssessment';
import { useLearner } from '../store/learnerStore';
import styles from './Vocabulary.module.css';
import Lang from '../components/Lang';

const STATUS_LABEL = { new: 'Not in your word bank', learning: 'Learning', known: 'Known', mixed: 'Partly known' } as const;

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'learning', label: 'Learning' },
  { id: 'known', label: 'Known' },
];

/**
 * Vocabulary, a tab of Resources (/resources/vocabulary): browse the words
 * Lemonade teaches, by topic or by function, filtered by word type and status,
 * with the English hidden or shown. The assessment takes the same filters.
 */
export default function Vocabulary() {
  const { state } = useLearner();
  const [params, setParams] = useSearchParams();
  const kind = params.get('by') === 'function' ? 'function' : 'topic';
  // All first, as with the readings' topics, and chosen until another is.
  const groups = [...allGroups, ...vocabGroups].filter((g) => g.kind === kind && g.words.length);
  const group = vocabGroup(params.get('group')) ?? groups[0];
  const [type, setType] = useState<WordType | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter | 'all'>('all');
  const [showEnglish, setShowEnglish] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const counts = new Map<WordType, number>();
  for (const w of group?.words ?? []) counts.set(wordType(w), (counts.get(wordType(w)) ?? 0) + 1);
  const shown = (group?.words ?? []).filter(
    (w) => (type === 'all' || wordType(w) === type) && (status === 'all' || statusFilterOf(state, w) === status),
  );
  const go = (next: Record<string, string>) => {
    setParams(next, { replace: true });
    setType('all');
    setStatus('all');
    setRevealed(new Set());
  };
  const bar = group?.kind === 'topic' ? topicProgress(state, group.id) : undefined;
  const assessment = new URLSearchParams({
    ...(group ? { group: group.id } : {}),
    ...(type !== 'all' ? { types: type } : {}),
    ...(status !== 'all' ? { status } : {}),
  });

  return (
    <div className={styles.page}>
      <p className={styles.intro}>
        <Cited text={vocabIntro} />
      </p>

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
            <Link to={`/vocabulary/assessment?${assessment}`} className="btn btn-primary">
              Assess these words
            </Link>
          </div>
          {bar && (
            <ProgressBar
              done={bar.filled}
              total={bar.total}
              label={`${group.title === 'All' ? 'All words' : group.title}: words answered right both ways`}
              text={`${bar.filled} of ${bar.total} words right both ways`}
            />
          )}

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
            <div className={styles.types} role="group" aria-label="Status">
              <button type="button" className={styles.type} aria-pressed={status === 'all'} onClick={() => setStatus('all')}>
                Any status
              </button>
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={styles.type}
                  aria-pressed={status === f.id}
                  onClick={() => setStatus(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Switch
              checked={showEnglish}
              label="Show English"
              onChange={(on) => {
                setShowEnglish(on);
                setRevealed(new Set());
              }}
            />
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
        <Lang className={styles.term}>
          {displayForm(word)}
        </Lang>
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
        {isFilled(state, word.key) && (
          <span className={styles.both}>
            <span aria-hidden="true">✓ </span>Both ways
          </span>
        )}
      </span>
    </li>
  );
}
