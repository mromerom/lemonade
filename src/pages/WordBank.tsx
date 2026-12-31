import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { formLabel } from '../lib/grammar';
import { useLearner } from '../store/learnerStore';
import {
  bankGroups,
  meaningContexts,
  groupKeyOf,
  inflectionLabel,
  highlightSegments,
  LEVEL_BAND_LABEL,
  levelBand,
  type BankGroup,
  type BankMeaning,
  type FormContext,
  type LevelBand,
} from '../lib/wordBank';
import { useDismiss } from '../lib/useDismiss';
import type { PartOfSpeech, WordSource, WordStatus } from '../types';
import styles from './WordBank.module.css';
import { language } from '../languages';
import Lang from '../components/Lang';
import { useStressMarks } from '../lib/useStressMarks';

/** Which side of a card shows first: the language being learned, or English */
type Direction = 'toEnglish' | 'fromEnglish';
type Sort = 'newest' | 'oldest' | 'az';
const TYPE_FILTERS: { pos: PartOfSpeech; label: string }[] = [
  { pos: 'noun', label: 'Nouns' },
  { pos: 'verb', label: 'Verbs' },
  { pos: 'adjective', label: 'Adjectives' },
  { pos: 'adverb', label: 'Adverbs' },
  { pos: 'phrase', label: 'Phrases' },
];
const BANDS: LevelBand[] = ['beginner', 'intermediate', 'advanced'];
const PREFS_KEY = 'lemonade:wordbank:prefs';

function loadPrefs(): { direction: Direction; sort: Sort } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // Saved before directions were named for any language
      if (saved.direction === 'es-en') saved.direction = 'toEnglish';
      if (saved.direction === 'en-es') saved.direction = 'fromEnglish';
      return { direction: 'toEnglish', sort: 'newest', ...saved };
    }
  } catch {
    // Storage blocked: defaults.
  }
  return { direction: 'toEnglish', sort: 'newest' };
}

export default function WordBank() {
  const { state, dispatch } = useLearner();
  const [params, setParams] = useSearchParams();
  const [{ direction, sort }, setPrefs] = useState(loadPrefs);
  const [band, setBand] = useState<LevelBand | 'all'>('all');
  const [missedOnly, setMissedOnly] = useState(false);
  const [unknownOnly, setUnknownOnly] = useState(false);
  const [source, setSource] = useState<WordSource | 'all'>('all');
  const [types, setTypes] = useState<Set<PartOfSpeech>>(new Set());
  const [query, setQuery] = useState('');
  // Old links may name a form ("voy"); open its dictionary form ("ir").
  const selectedParam = params.get('w');

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ direction, sort }));
    } catch {
      // Ignore.
    }
  }, [direction, sort]);

  const all = useMemo(() => bankGroups(state), [state]);
  const front = (e: BankGroup) => (direction === 'toEnglish' ? e.text : e.en);
  const back = (e: BankGroup) => (direction === 'toEnglish' ? e.en : e.text);

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = all.filter(
      (e) =>
        (band === 'all' || e.bands.includes(band)) &&
        (!missedOnly || e.missed) &&
        (!unknownOnly || e.status !== 'known') &&
        (source === 'all' || e.sources.includes(source)) &&
        (types.size === 0 || e.pos.some((p) => types.has(p))) &&
        (!q ||
          [e.text, e.en, ...e.forms].some((t) => t.toLocaleLowerCase().includes(q))),
    );
    if (sort === 'az') {
      const lang = direction === 'toEnglish' ? language.code : 'en';
      return list.sort((a, b) => front(a).localeCompare(front(b), lang, { sensitivity: 'base' }));
    }
    return list.sort((a, b) => (sort === 'newest' ? b.addedAt - a.addedAt : a.addedAt - b.addedAt));
    // front depends on direction, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, band, missedOnly, unknownOnly, source, types, query, sort, direction]);

  const filtered =
    band !== 'all' || missedOnly || unknownOnly || source !== 'all' || types.size > 0 || query.trim() !== '';
  const selected =
    all.find((e) => e.key === selectedParam) ??
    (selectedParam ? all.find((e) => e.key === groupKeyOf(selectedParam)) : undefined) ??
    null;

  function select(key: string | null) {
    setParams(key ? { w: key } : {}, { replace: true });
  }

  // Clicking outside the detail card closes it; clicking another row opens that one.
  const panelRef = useRef<HTMLElement>(null);
  const closeDetail = useCallback(() => setParams({}, { replace: true }), [setParams]);
  useDismiss(panelRef, Boolean(selected), closeDetail, '[data-bank-row]');

  function clearFilters() {
    setBand('all');
    setMissedOnly(false);
    setUnknownOnly(false);
    setSource('all');
    setTypes(new Set());
    setQuery('');
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setParams({}, { replace: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setParams]);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <BackLink />
        <h1 className={styles.title}>Word bank</h1>
        <p className={styles.subtitle}>
          {all.length} words and phrases · {all.filter((e) => e.status !== 'known').length} still learning ·{' '}
          <Link to="/resources/vocabulary">Browse all vocabulary</Link>
        </p>
      </header>

      <div className={styles.controls}>
        <div className={styles.controlRow}>
          <button
            type="button"
            className={styles.direction}
            onClick={() => setPrefs((p) => ({ ...p, direction: p.direction === 'toEnglish' ? 'fromEnglish' : 'toEnglish' }))}
            aria-label={`Showing ${direction === 'toEnglish' ? `${language.name} to English` : `English to ${language.name}`}. Switch direction.`}
          >
            <span>{direction === 'toEnglish' ? language.name : 'English'}</span>
            <span className={styles.swap} aria-hidden="true">
              ⇄
            </span>
            <span>{direction === 'toEnglish' ? 'English' : language.name}</span>
          </button>

          <label className={styles.sortLabel}>
            Sort
            <select
              className={styles.select}
              value={sort}
              onChange={(e) => setPrefs((p) => ({ ...p, sort: e.target.value as Sort }))}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="az">A–Z</option>
            </select>
          </label>

          <input
            className={styles.search}
            type="search"
            placeholder="Search"
            aria-label="Search the word bank"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className={styles.filters}>
          <div className={styles.filterGroup} role="group" aria-label="Level">
            <span className={styles.filterLabel}>Level</span>
            {(['all', ...BANDS] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={styles.chip}
                aria-pressed={band === b}
                onClick={() => setBand(b)}
              >
                {b === 'all' ? 'All' : LEVEL_BAND_LABEL[b]}
              </button>
            ))}
          </div>
          <div className={styles.filterGroup} role="group" aria-label="Added in">
            <span className={styles.filterLabel}>Added in</span>
            {(
              [
                ['all', 'All'],
                ['reading', 'Readings'],
                ['exercise', 'Exercises'],
                ['vocabulary', 'Vocabulary'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={styles.chip}
                aria-pressed={source === value}
                onClick={() => setSource(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.filterGroup} role="group" aria-label="Show">
            <span className={styles.filterLabel}>Show</span>
            <button type="button" className={styles.chip} aria-pressed={unknownOnly} onClick={() => setUnknownOnly((v) => !v)}>
              Not known yet
            </button>
            <button type="button" className={styles.chip} aria-pressed={missedOnly} onClick={() => setMissedOnly((v) => !v)}>
              Missed in exercises
            </button>
          </div>
          <div className={styles.filterGroup} role="group" aria-label="Type">
            <span className={styles.filterLabel}>Type</span>
            {TYPE_FILTERS.map(({ pos, label }) => (
              <button
                key={pos}
                type="button"
                className={styles.chip}
                aria-pressed={types.has(pos)}
                onClick={() =>
                  setTypes((prev) => {
                    const next = new Set(prev);
                    if (next.has(pos)) next.delete(pos);
                    else next.add(pos);
                    return next;
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className={styles.resultCount} aria-live="polite">
          {filtered ? `${shown.length} of ${all.length} match` : `${shown.length} words`}
          {filtered && (
            <button type="button" className={styles.clear} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </p>
      </div>

      <div className={styles.layout}>
        {shown.length ? (
          <ul className={styles.list}>
            {shown.map((e) => (
              <li key={e.key}>
                <button
                  type="button"
                  className={`${styles.row} ${selected?.key === e.key ? styles.rowSelected : ''}`}
                  onClick={() => select(e.key)}
                  aria-current={selected?.key === e.key}
                  data-bank-row
                >
                  <span className={styles.rowMain}>
                    <span className={styles.front} lang={direction === 'toEnglish' ? language.code : 'en'}>
                      {front(e)}
                    </span>
                    <span className={styles.backText} lang={direction === 'toEnglish' ? 'en' : language.code}>
                      {back(e)}
                    </span>
                  </span>
                  <span className={styles.rowMeta}>
                    {e.missed && <span className={styles.missed}>missed</span>}
                    <span className={`${styles.status} ${styles[e.status]}`}>{e.status}</span>
                    <span className={styles.metaText}>
                      {[
                        rowProgress(e),
                        e.pos.join(', '),
                        e.levels.join(', '),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p>No words match these filters.</p>
            {filtered && (
              <button type="button" className="btn" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        )}

        <aside
          ref={panelRef}
          className={`${styles.panel} ${selected ? styles.panelOpen : ''}`}
          aria-live="polite"
          aria-label="Word details"
        >
          {selected ? (
            <Detail
              key={selected.key}
              entry={selected}
              onClose={() => select(null)}
              onStatus={(key, sense, status) => dispatch({ type: 'setWordStatus', key, sense, status })}
            />
          ) : (
            <p className={styles.panelEmpty}>Pick a word to see the sentences you met it in.</p>
          )}
        </aside>
      </div>
    </div>
  );
}

/** "2 of 4 forms known" for a verb, "1 of 2 meanings known" for a word with several meanings. */
function rowProgress(e: BankGroup): string {
  const saved = e.meanings.filter((m) => m.status !== 'new');
  if (saved.length > 1) return `${saved.filter((m) => m.status === 'known').length} of ${saved.length} meanings known`;
  const m = e.meanings[0];
  if (e.verb && m && m.forms.length > 1) return `${m.known} of ${m.forms.length} forms known`;
  return '';
}

function StatusButtons({
  status,
  label,
  onStatus,
  small,
}: {
  status: WordStatus;
  label: string;
  onStatus: (s: 'learning' | 'known') => void;
  small?: boolean;
}) {
  return (
    <div className={small ? styles.formStatus : styles.statusRow} role="group" aria-label={label}>
      {(['learning', 'known'] as const).map((s) => (
        <button key={s} type="button" className={styles.statusBtn} aria-pressed={status === s} onClick={() => onStatus(s)}>
          {s === 'learning' ? 'Learning' : 'Known'}
        </button>
      ))}
    </div>
  );
}

type OnStatus = (key: string, sense: string, s: 'learning' | 'known') => void;

/** What one meaning holds: its status (or each verb form's), then its example sentences. */
function MeaningBody({
  entry,
  meaning,
  onStatus,
  showNote,
}: {
  entry: BankGroup;
  meaning: BankMeaning;
  onStatus: OnStatus;
  showNote: boolean;
}) {
  const { state } = useLearner();
  const mark = useStressMarks();
  const contexts = meaningContexts(meaning);
  const single = meaning.forms.length === 1 && meaning.forms[0].key === entry.key;
  const listForms = entry.verb && !single;
  const label = (c: FormContext) => (single ? '' : [c.formKey, c.form ? formLabel(c.form) : ''].filter(Boolean).join(', '));

  return (
    <>
      {showNote && meaning.note && <p className={styles.senseNote}>{meaning.note}</p>}
      {meaning.status === 'new' && <p className={styles.formNew}>Seen in a reading, not saved yet.</p>}

      {listForms ? (
        <div className={styles.subSection}>
          <p className={styles.cardLabel}>Forms you’ve seen</p>
          <ul className={styles.forms}>
            {meaning.forms.map((f) => (
              <li key={f.key} className={styles.form}>
                <div className={styles.formText}>
                  <Lang className={styles.formEs}>
                    {f.key}
                  </Lang>
                  <span className={styles.formEn}>{f.en}</span>
                  {f.form && <span className={styles.formTag}>{formLabel(f.form)}</span>}
                  {f.status === 'new' && <span className={styles.formNew}>not saved yet</span>}
                  {f.missed && <span className={styles.missed}>missed</span>}
                </div>
                <StatusButtons
                  small
                  status={f.status}
                  label={`Status of ${f.key}`}
                  onStatus={(s) => onStatus(f.key, meaning.id, s)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <StatusButtons
          status={meaning.status}
          label={`Status of “${meaning.gloss}”`}
          onStatus={(s) => meaning.forms.forEach((f) => onStatus(f.key, meaning.id, s))}
        />
      )}

      <div className={styles.subSection}>
        <p className={styles.cardLabel}>Where you saw it</p>
        {contexts.length ? (
          <ul className={styles.contexts}>
            {contexts.map((c, i) => (
              <li key={i}>
                <Lang as="p" className={styles.sentence}>
                  {highlightSegments(c.sentence, c.formKey).map(({ seg, hit }, j) =>
                    hit ? <mark key={j}>{mark(seg.text)}</mark> : <span key={j}>{mark(seg.text)}</span>,
                  )}
                </Lang>
                <p className={styles.source}>
                  {label(c) && <>{label(c)} · </>}
                  <Link to={`/read/${c.textId}${state.lessons[c.textId]?.stage === 'done' ? '?view=text' : ''}`}>
                    {c.textTitle}
                  </Link>{' '}
                  · {c.level} {LEVEL_BAND_LABEL[levelBand(c.level)].toLowerCase()}
                </p>
              </li>
            ))}
          </ul>
        ) : entry.userWord ? (
          <p className={styles.sentence} lang="en">
            In your writing: “{entry.userWord.sentence}”
          </p>
        ) : (
          <p className={styles.noContext}>Not in a reading yet.</p>
        )}
      </div>
    </>
  );
}

function Detail({ entry, onClose, onStatus }: { entry: BankGroup; onClose: () => void; onStatus: OnStatus }) {
  const { meanings } = entry;
  // Open the first meaning not known yet; the first one if all are known.
  const [open, setOpen] = useState<string | undefined>(() => (meanings.find((m) => m.status !== 'known') ?? meanings[0])?.id);
  const others = entry.forms.filter((f) => f !== entry.key);
  const one = meanings.length === 1 ? meanings[0] : null;

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <div>
          <Lang as="p" className={styles.cardTerm}>
            {entry.text}
          </Lang>
          {entry.verb
            ? one &&
              one.forms.length > 1 && (
                <p className={styles.cardLemma}>
                  {one.known} of {one.forms.length} forms known
                </p>
              )
            : others.length > 0 && (
                <p className={styles.cardLemma}>
                  {others.map((f, i) => (
                    <span key={f}>
                      {i > 0 && ' · '}
                      {inflectionLabel(entry.key, f)}: <Lang>{f}</Lang>
                    </span>
                  ))}
                </p>
              )}
        </div>
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>

      {entry.missed && <p className={styles.missedNote}>You missed this in a reading’s questions. It will come back for review.</p>}

      <div className={styles.cardSection}>
        <p className={styles.cardLabel}>{meanings.length > 1 ? 'Meanings' : 'Meaning'}</p>
        {one ? (
          <>
            <p className={styles.senseLine}>
              <span className={styles.senseGloss}>{one.gloss || 'No meaning saved yet.'}</span>
              {one.pos && <span className={styles.pos}>{one.pos}</span>}
            </p>
            <MeaningBody entry={entry} meaning={one} onStatus={onStatus} showNote />
          </>
        ) : (
          <ul className={styles.accordion}>
            {meanings.map((m) => {
              const expanded = open === m.id;
              const panelId = `meaning-${entry.key}-${m.id}`;
              return (
                <li key={m.id} className={styles.meaning}>
                  <button
                    type="button"
                    className={styles.meaningHead}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? undefined : m.id)}
                  >
                    <span className={styles.meaningText}>
                      <span className={styles.senseGloss}>{m.gloss}</span>
                      {m.pos && <span className={styles.pos}>{m.pos}</span>}
                    </span>
                    <span className={`${styles.status} ${styles[m.status]}`}>
                      {m.status === 'new' ? 'not saved' : m.status}
                    </span>
                    <span className={styles.chevron} aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={panelId} className={styles.meaningBody}>
                      <MeaningBody entry={entry} meaning={m} onStatus={onStatus} showNote />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
