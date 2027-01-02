import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { FocusList, IssueList } from '../components/Feedback';
import { HintList } from '../components/Hints';
import { EnglishWithLookups } from '../components/WordLookup';
import { firstPass, hasSaved, keywordsForSet } from '../lib/keywords';
import { usePhrases } from '../lib/usePhrases';
import { givesAway } from '../lib/hints';
import TestingBar, { TestButton } from '../components/TestingBar';
import { language } from '../languages';
import {
  addonById,
  checkTranslation,
  currentSet,
  isRightTranslation,
  MIXED,
  mixedTopic,
  newSet,
  nextFromFocus,
  promptsForSet,
  suggestNext,
  topicById,
  writingFocus,
} from '../lib/writing';
import { useLearner } from '../store/learnerStore';
import { writingChoices } from '../lib/path';
import type { LearnerState, TranslationCheck, WritingSet } from '../types';
import styles from './Writing.module.css';
import Mixed from '../components/Mixed';
import { plain } from '../lib/mixed';

/**
 * The writing exercise: pick a topic, write five sentences in English, then
 * translate them one at a time with feedback after each.
 */
export default function Writing() {
  const { state } = useLearner();
  const { setId } = useParams();
  const [params] = useSearchParams();
  const sets = state.writing?.sets ?? [];
  const set = setId ? sets.find((s) => s.id === setId) : currentSet(state);

  if (setId && !set) return <Navigate to="/exercises/write" replace />;

  return (
    <div className={styles.page}>
      <BackLink to="/exercises" label="Exercises" />
      {!set ? (
        <Setup initialTopic={params.get('topic') ?? undefined} initialAddon={params.get('addon') ?? undefined} />
      ) : set.stage === 'write' ? (
        <WriteStage set={set} />
      ) : set.stage === 'translate' ? (
        <TranslateStage set={set} />
      ) : (
        <Summary set={set} />
      )}
    </div>
  );
}

function setLabel(set: WritingSet) {
  return plain(`${topicById(set.topic)?.title ?? set.topic}${set.addon ? ` + ${addonById(set.addon)?.title}` : ''}`);
}

// ---------- Choosing a topic ----------

function TopicPicker({
  topic,
  addon,
  onTopic,
  onAddon,
  recommended,
}: {
  topic: string;
  addon?: string;
  onTopic: (id: string) => void;
  onAddon: (id?: string) => void;
  recommended?: { topic?: string; addon?: string };
}) {
  const { state } = useLearner();
  const { topics, addons } = writingChoices(state);
  const choices = topics.length > 1 ? [mixedTopic(topics), ...topics] : topics;
  return (
    <div className={styles.picker}>
      <fieldset className={styles.fieldset}>
        <legend>Main topic</legend>
        <div className={styles.topics}>
          {choices.map((t) => (
            <label key={t.id} className={`${styles.topic} ${topic === t.id ? styles.topicOn : ''}`}>
              <input type="radio" name="topic" value={t.id} checked={topic === t.id} onChange={() => onTopic(t.id)} />
              <span className={styles.topicTitle}>
                <Mixed text={t.title} />
                {recommended?.topic === t.id && <span className={styles.rec}>suggested</span>}
              </span>
              <span className={styles.topicAbout}><Mixed text={t.about} /></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={styles.fieldset}>
        <legend>
          Something small to add <span className={styles.optional}>(optional)</span>
        </legend>
        <div className={styles.addons}>
          {[undefined, ...addons].map((a) => (
            <label
              key={a?.id ?? 'none'}
              className={`${styles.addon} ${addon === a?.id ? styles.topicOn : ''}`}
              title={a?.about}
            >
              <input type="radio" name="addon" checked={addon === a?.id} onChange={() => onAddon(a?.id)} />
              {a ? <Mixed text={a.title} /> : 'Nothing extra'}
              {a && recommended?.addon === a.id && <span className={styles.rec}>suggested</span>}
            </label>
          ))}
        </div>
        {/* Always there, so choosing "Nothing extra" doesn't move what's below */}
        <p className={styles.addonAbout} aria-live="polite">
          <Mixed text={addon ? (addonById(addon)?.about ?? '') : 'Just the main topic’s prompts.'} />
        </p>
      </fieldset>
    </div>
  );
}

/** The topic to start on: the one asked for if it's offered, else Mixed, or the only topic offered. */
function offeredTopic(state: LearnerState, wanted?: string): string {
  const { topics } = writingChoices(state);
  if (topics.some((t) => t.id === wanted) || (wanted === MIXED && topics.length > 1)) return wanted!;
  return topics.length > 1 ? MIXED : (topics[0]?.id ?? MIXED);
}

/** The add-on asked for, if it's offered. */
const offeredAddon = (state: LearnerState, wanted?: string) => (writingChoices(state).addons.some((a) => a.id === wanted) ? wanted : undefined);

function useStartSet() {
  const { state, dispatch } = useLearner();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function start(topic: string, addon?: string) {
    setBusy(true);
    const prompts = await promptsForSet(state, topic, writingChoices(state).topics);
    dispatch({ type: 'startWritingSet', set: newSet(topic, addon, prompts) });
    setBusy(false);
    navigate('/exercises/write');
    window.scrollTo({ top: 0 });
  }
  return { start, busy };
}

function Setup({ initialTopic, initialAddon }: { initialTopic?: string; initialAddon?: string }) {
  const { state } = useLearner();
  const [topic, setTopic] = useState(() => offeredTopic(state, initialTopic));
  const [addon, setAddon] = useState(() => offeredAddon(state, initialAddon));
  const { start, busy } = useStartSet();
  return (
    <section className={styles.stage}>
      <h1 className={styles.h1}>Write and translate</h1>
      <p className={styles.lead}>
        You’ll get five prompts about your own life. Write a sentence in English for each, then translate them into{' '}
        {language.name} one by one. Each translation gets feedback straight away, and the ones that need work come back once at
        the end.
      </p>
      <TopicPicker topic={topic} addon={addon} onTopic={setTopic} onAddon={setAddon} />
      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start(topic, addon)}>
          {busy ? 'Getting prompts…' : 'Start'}
        </button>
      </div>
    </section>
  );
}

// ---------- Writing in English ----------

function WriteStage({ set }: { set: WritingSet }) {
  const { dispatch } = useLearner();
  const twist = addonById(set.addon)?.twist;
  const filled = set.items.filter((i) => i.english.trim()).length;
  return (
    <section className={styles.stage}>
      <p className={styles.kicker}>{setLabel(set)} · Step 1 of 2</p>
      <h1 className={styles.h1}>Write about your life, in English</h1>
      <p className={styles.lead}>One sentence for each prompt. Keep them short: you’ll translate them next.</p>
      <TestingBar>
        <TestButton
          onClick={() =>
            set.items.forEach((item, i) =>
              dispatch({ type: 'setWritingEnglish', setId: set.id, index: i, english: language.demo.sampleFor(item.prompt).en }),
            )
          }
        >
          Fill sample sentences
        </TestButton>
      </TestingBar>
      <ol className={styles.prompts}>
        {set.items.map((item, i) => (
          <li key={i} className={styles.promptCard}>
            <label htmlFor={`en-${i}`} className={styles.prompt}>
              {item.prompt}
              {twist && <span className={styles.twist}>Also: {twist}</span>}
            </label>
            <input
              id={`en-${i}`}
              className={styles.input}
              lang="en"
              type="text"
              maxLength={200}
              autoComplete="off"
              placeholder="One sentence in English"
              value={item.english}
              onChange={(e) => dispatch({ type: 'setWritingEnglish', setId: set.id, index: i, english: e.target.value })}
            />
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <span className={styles.count}>
          {filled} of {set.items.length} written
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={filled < set.items.length}
          onClick={() => {
            dispatch({ type: 'startTranslating', setId: set.id });
            window.scrollTo({ top: 0 });
          }}
        >
          Translate them →
        </button>
      </div>
    </section>
  );
}

// ---------- Translating ----------

const VERDICT: Record<TranslationCheck['meaning'], string> = {
  correct: 'Right',
  partly: 'Partly there',
  incorrect: 'Not quite',
};

/** The check of one translation: verdict, mistakes, the fixed sentence and another way to say it. */
function TranslationFeedback({ check }: { check: TranslationCheck }) {
  const right = isRightTranslation(check);
  const slip = !right && check.meaning === 'correct';
  return (
    <div className={styles.feedback}>
      <p className={`${styles.verdict} ${right ? styles.good : slip ? styles.warn : styles.bad}`}>
        <strong>{right ? 'Right' : slip ? 'Right meaning, with mistakes' : VERDICT[check.meaning]}</strong>
        {check.comment && (
          <span>
            . <Mixed text={check.comment} />
          </span>
        )}
      </p>
      <IssueList issues={check.issues} />
      {check.corrected && (
        <p className={styles.note}>
          <span className={styles.noteLabel}>Your sentence, fixed</span>
          <span lang={language.code}>{check.corrected}</span>
        </p>
      )}
      {check.alternative && (
        <p className={styles.note}>
          <span className={styles.noteLabel}>Another way to say it</span>
          <span lang={language.code}>{check.alternative}</span>
        </p>
      )}
    </div>
  );
}

/** First try wrong: what's off and what to think about, without the fix. */
function FirstTryHints({ check }: { check: TranslationCheck }) {
  const slip = check.meaning === 'correct';
  // The comment can name the fix; leave it out if it does.
  const comment = check.comment && !givesAway(check.comment, check.issues) ? check.comment : null;
  return (
    <div className={styles.feedback}>
      <p className={`${styles.verdict} ${slip ? styles.warn : styles.bad}`}>
        <strong>{slip ? 'Right meaning, with mistakes' : VERDICT[check.meaning]}</strong>
        {comment && (
          <span>
            . <Mixed text={comment} />
          </span>
        )}
      </p>
      <HintList check={check} />
    </div>
  );
}

function TranslateStage({ set }: { set: WritingSet }) {
  const { state, dispatch } = useLearner();
  const [draft, setDraft] = useState('');
  const [checking, setChecking] = useState(false);
  const index = set.queue[set.pos];
  const item = set.items[index];
  const retry = set.pos >= set.items.length;
  const turn = retry ? item.attempts[1] : item.attempts[0];
  const retries = set.queue.length - set.items.length;
  // Testing tools: translations for the sample English sentences.
  const sample = language.demo.sampleForEnglish(item.english);

  // Key words to look up, found once for the whole set.
  const asked = useRef(false);
  useEffect(() => {
    if (set.keywords || asked.current) return;
    asked.current = true;
    void keywordsForSet(set).then((keywords) => dispatch({ type: 'setKeywords', setId: set.id, keywords }));
  }, [set, dispatch]);

  // The first pass right away; the AI's key words, when it's asked, once they arrive.
  const phrases = usePhrases();
  const keywords = set.keywords?.[index] ?? firstPass(item.english, phrases).keywords;

  async function runCheck(translation: string) {
    setChecking(true);
    try {
      const check = await checkTranslation(set, item.english, translation);
      dispatch({ type: 'setTranslationCheck', setId: set.id, index, check });
    } catch {
      dispatch({ type: 'setTranslationCheck', setId: set.id, index, failed: true });
    }
    setChecking(false);
  }

  function submit() {
    const translation = draft.trim();
    if (!translation) return;
    dispatch({ type: 'addTranslationAttempt', setId: set.id, index, translation });
    setDraft('');
    void runCheck(translation);
  }

  const navigate = useNavigate();
  function next() {
    dispatch({ type: 'nextTranslation', setId: set.id });
    // The last turn finishes the set: show its summary at its own address.
    if (set.pos + 1 >= set.queue.length) navigate(`/exercises/write/${set.id}`);
    window.scrollTo({ top: 0 });
  }

  return (
    <section className={styles.stage}>
      <p className={styles.kicker}>
        {setLabel(set)} · Step 2 of 2 ·{' '}
        {retry ? `Second try, ${set.pos - set.items.length + 1} of ${retries}` : `Sentence ${set.pos + 1} of ${set.items.length}`}
      </p>
      <h1 className={styles.h1}>Translate it into {language.name}</h1>
      <TestingBar note={sample ? undefined : 'Filling works for the sample sentences only.'}>
        <TestButton disabled={!sample || Boolean(turn)} onClick={() => setDraft(sample!.translation)}>
          Fill the right translation
        </TestButton>
        <TestButton disabled={!sample || Boolean(turn)} onClick={() => setDraft(sample!.wrong)}>
          Fill one with a mistake
        </TestButton>
        <TestButton
          disabled={retry || retries === 0 || checking}
          onClick={() => {
            dispatch({ type: 'skipToRetries', setId: set.id });
            setDraft('');
            window.scrollTo({ top: 0 });
          }}
        >
          Skip to the second tries
        </TestButton>
      </TestingBar>

      <div className={styles.translateCard}>
        <p className={styles.promptSmall}>{item.prompt}</p>
        <p className={styles.english}>
          <EnglishWithLookups key={`${set.id}:${index}:${Boolean(set.keywords)}`} sentence={item.english} keywords={keywords} />
        </p>
        {keywords.some((k) => !hasSaved(state, k)) ? (
          <p className={styles.lookupHint}>Highlighted words aren’t in your word bank yet: tap one to look it up.</p>
        ) : null}

        {retry && item.attempts[0]?.check && (
          <div className={styles.lastTime}>
            <p className={styles.noteLabel}>Last time</p>
            <p lang={language.code} className={styles.attempt}>
              {item.attempts[0].translation}
            </p>
            <HintList check={item.attempts[0].check} />
          </div>
        )}

        {!turn ? (
          <form
            className={styles.answerRow}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label htmlFor="es" className="visually-hidden">
              Your translation
            </label>
            <input
              id="es"
              className={styles.input}
              lang={language.code}
              type="text"
              maxLength={300}
              autoComplete="off"
              spellCheck={false}
              autoFocus
              placeholder={language.phrases.inLanguage}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
              Check
            </button>
          </form>
        ) : (
          <>
            <p className={styles.yourAnswer}>
              <span className={styles.noteLabel}>Your translation</span>
              <span lang={language.code}>{turn.translation}</span>
            </p>
            {checking || (!turn.check && !turn.failed) ? (
              <p className={styles.checking}>Checking…</p>
            ) : turn.check && !retry && !isRightTranslation(turn.check) ? (
              // Wrong on the first try: hints only, so the second try is the learner's own work.
              <FirstTryHints check={turn.check} />
            ) : turn.check ? (
              <TranslationFeedback check={turn.check} />
            ) : (
              <div className={styles.feedback}>
                <p className={styles.checking}>The check isn’t available right now.</p>
                <div className={styles.actions}>
                  <button type="button" className="btn btn-quiet" onClick={() => void runCheck(turn.translation)}>
                    Try again
                  </button>
                </div>
              </div>
            )}
            {turn.check && !retry && !isRightTranslation(turn.check) && (
              <p className={styles.comesBack}>This one will come back for a second try at the end.</p>
            )}
            {turn.check && retry && !isRightTranslation(turn.check) && (
              <p className={styles.comesBack}>This sentence will come back in Proofread, so you can fix it there.</p>
            )}
          </>
        )}
      </div>

      {turn && !checking && (turn.check || turn.failed) && (
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary" onClick={next}>
            {set.pos + 1 >= set.queue.length ? 'See the summary →' : 'Next →'}
          </button>
        </div>
      )}
    </section>
  );
}

// ---------- Summary ----------

function Summary({ set }: { set: WritingSet }) {
  const { state } = useLearner();
  const focus = writingFocus(set);
  const suggestions = focus.length ? [] : suggestNext(state, set);
  const recommended = focus.length
    ? nextFromFocus(focus)
    : { topic: suggestions.find((s) => s.topic)?.topic, addon: suggestions.find((s) => s.addon)?.addon };
  const [topic, setTopic] = useState(() => offeredTopic(state, recommended.topic ?? set.topic));
  const [addon, setAddon] = useState(() => offeredAddon(state, recommended.addon));
  const { start, busy } = useStartSet();
  const firstRight = set.items.filter((i) => isRightTranslation(i.attempts[0]?.check)).length;
  const inProgress = currentSet(state);

  return (
    <section className={styles.stage}>
      <p className={styles.kicker}>{setLabel(set)}</p>
      <h1 className={styles.h1}>Your sentences</h1>
      <p className={styles.lead}>
        {firstRight} of {set.items.length} right on the first try.
      </p>

      <ol className={styles.summaryList}>
        {set.items.map((item, i) => (
          <li key={i} className={styles.summaryItem}>
            <p className={styles.english} lang="en">
              {item.english}
            </p>
            {!item.attempts.length && (
              <p className={styles.attemptLine}>
                <span className={styles.mark} aria-hidden="true">·</span>
                <span className={styles.noteLabel}>Skipped</span>
              </p>
            )}
            {item.attempts.map((a, k) => {
              const right = isRightTranslation(a.check);
              return (
                <div key={k} className={styles.summaryAttempt}>
                  <p className={styles.attemptLine}>
                    <span className={`${styles.mark} ${a.check ? (right ? styles.good : styles.bad) : ''}`} aria-hidden="true">
                      {a.check ? (right ? '✓' : '✗') : '·'}
                    </span>
                    <span className={styles.noteLabel}>{k === 0 ? 'First try' : 'Second try'}</span>
                    <span lang={language.code}>{a.translation}</span>
                  </p>
                  {a.check && !right && <TranslationFeedback check={a.check} />}
                  {a.check && right && a.check.alternative && (
                    <p className={styles.note}>
                      <span className={styles.noteLabel}>Another way to say it</span>
                      <span lang={language.code}>{a.check.alternative}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </li>
        ))}
      </ol>

      <div className={styles.focusBox}>
        {focus.length ? (
          <>
            <h2 className={styles.h2}>{focus.length === 1 ? 'One thing to work on' : `${focus.length} things to work on`}</h2>
            <FocusList focus={focus} />
          </>
        ) : (
          <>
            <h2 className={styles.h2}>No mistakes. Something to try next:</h2>
            <ul className={styles.suggestions}>
              {suggestions.map((s) => (
                <li key={s.topic ?? s.addon}>
                  <button
                    type="button"
                    className={styles.suggestion}
                    onClick={() => (s.topic ? setTopic(s.topic) : setAddon(s.addon))}
                  >
                    <strong><Mixed text={s.title} /></strong>
                    <span><Mixed text={s.about} /></span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {inProgress ? (
        <div className={styles.actions}>
          <Link to="/exercises/write" className="btn btn-primary">
            Back to your set in progress
          </Link>
        </div>
      ) : (
        <div className={styles.next}>
          <h2 className={styles.h2}>Next set</h2>
          <TopicPicker topic={topic} addon={addon} onTopic={setTopic} onAddon={setAddon} recommended={recommended} />
          <div className={styles.actions}>
            <Link to="/exercises" className="btn btn-quiet">
              Back to exercises
            </Link>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start(topic, addon)}>
              {busy ? 'Getting prompts…' : 'Start the next set'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
