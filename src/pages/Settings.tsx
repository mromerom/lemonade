import { useId, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Switch from '../components/Switch';
import { setDevMode, useDevMode } from '../lib/devMode';
import { settingsOf } from '../lib/settings';
import LanguagePicker from '../components/LanguagePicker';
import RoundLength from '../components/RoundLength';
import { language, OFFERED } from '../languages';
import { createBackup, downloadBackup, readBackup, restoreBackup, type Backup, type ReadBackup } from '../lib/backup';
import { withStress } from '../lib/stress';
import { useLearner } from '../store/learnerStore';
import styles from './Settings.module.css';

/** One setting: the control, then a sentence or two on what it does. */
function Setting({ children, about, note }: { children: (aboutId: string) => ReactNode; about: ReactNode; note?: string }) {
  const aboutId = useId();
  return (
    <li className={styles.setting}>
      {children(aboutId)}
      <p id={aboutId} className={styles.about}>
        {about}
        {note && <span className={styles.note}> {note}</span>}
      </p>
    </li>
  );
}

/** Choosing a progress file, then confirming what it will replace. */
function LoadFromFile({ describedBy }: { describedBy: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState<ReadBackup>();
  const [failed, setFailed] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setFailed(false);
    setRead(readBackup(await file.text()));
    if (input.current) input.current.value = ''; // The same file can be chosen again.
  }

  function load(backup: Backup) {
    try {
      restoreBackup(backup);
      location.reload();
    } catch {
      setFailed(true);
    }
  }

  const pick = (
    <>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => choose(e.target.files?.[0])} />
      <button type="button" className={`btn ${styles.resetBtn}`} aria-describedby={describedBy} onClick={() => input.current?.click()}>
        Load from a file
      </button>
    </>
  );
  if (!read) return pick;
  if ('error' in read) {
    return (
      <div className={styles.confirm}>
        {pick}
        <p role="alert" className={styles.fileError}>
          {read.error}
        </p>
      </div>
    );
  }
  const saved = new Date(read.backup.exportedAt).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className={styles.loadConfirm} role="group" aria-label="Confirm loading the file">
      <p className={styles.label}>Replace your progress with this file’s? Saved {saved}:</p>
      <ul className={styles.fileSummary}>
        {read.languages.map((l) => (
          <li key={l.name}>
            {l.name}: {count(l.lessonsDone, 'lesson')} done, {count(l.words, 'word')} in the word bank
          </li>
        ))}
      </ul>
      <div className={styles.confirm}>
        <button type="button" className={`btn ${styles.danger}`} onClick={() => load(read.backup)}>
          Replace
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setRead(undefined)}>
          Cancel
        </button>
      </div>
      {failed && (
        <p role="alert" className={styles.fileError}>
          This browser won’t let Lemonade save. Nothing was replaced.
        </p>
      )}
    </div>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export default function Settings() {
  const { state, dispatch } = useLearner();
  const settings = settingsOf(state);
  const dev = useDevMode();
  const change = (patch: Partial<typeof settings>) => dispatch({ type: 'changeSettings', settings: patch });
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);

  function reset() {
    dispatch({ type: 'resetAll' });
    navigate('/');
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>Settings</h1>
        <p>How Lemonade works for you. Changes are saved straight away, in this browser.</p>
      </header>

      {OFFERED.length > 1 && (
        <section aria-labelledby="settings-language" className={styles.group}>
          <h2 id="settings-language">Language</h2>
          <ul className={styles.list}>
            <Setting about="The language you’re learning. Each one keeps its own progress, so you can switch back and forth.">
              {(id) => <LanguagePicker describedBy={id} />}
            </Setting>
          </ul>
        </section>
      )}

      <section aria-labelledby="settings-curriculum" className={styles.group}>
        <h2 id="settings-curriculum">Curriculum</h2>
        <ul className={styles.list}>
          <Setting about="Shows each grammar unit once the units it builds on are done. Turn it off to see every unit.">
            {(id) => (
              <Switch
                checked={settings.recommendedOrder}
                onChange={(on) => change({ recommendedOrder: on })}
                label="Recommended order"
                describedBy={id}
              />
            )}
          </Setting>
          <Setting
            about="Scoring 70% or more over at least 10 answers in a unit also opens the units that build on it. When this is off, they open once you complete the unit."
            note={settings.recommendedOrder ? undefined : 'Only applies with the recommended order on.'}
          >
            {(id) => (
              <Switch
                checked={settings.earnedOpensNext}
                onChange={(on) => change({ earnedOpensNext: on })}
                label="70% also opens the next units"
                describedBy={id}
                disabled={!settings.recommendedOrder}
              />
            )}
          </Setting>
        </ul>
      </section>

      {language.stress && (
        <section aria-labelledby="settings-reading" className={styles.group}>
          <h2 id="settings-reading">Reading</h2>
          <ul className={styles.list}>
            <Setting
              about={
                <>
                  {language.name} spelling doesn’t show which syllable is stressed, so Lemonade can mark it, as in{' '}
                  <i lang={language.code}>{withStress(language.phrases.stressExample, language.stress.marks)}</i>. Real texts leave
                  the marks out, and you never type them.
                </>
              }
            >
              {(id) => (
                <Switch
                  checked={settings.stressMarks}
                  onChange={(on) => change({ stressMarks: on })}
                  label="Show stress marks"
                  describedBy={id}
                />
              )}
            </Setting>
          </ul>
        </section>
      )}

      <section aria-labelledby="settings-squeeze" className={styles.group}>
        <h2 id="settings-squeeze">The Squeeze</h2>
        <ul className={styles.list}>
          <Setting about="How many items a round of The Squeeze has. Mistakes that are due always come first.">
            {(id) => <RoundLength describedBy={id} />}
          </Setting>
        </ul>
      </section>

      <section aria-labelledby="settings-progress" className={styles.group}>
        <h2 id="settings-progress">Your progress</h2>
        <ul className={styles.list}>
          <Setting about="Downloads a file with your progress and settings in every language. Keep it to move your progress to another browser or device, or to bring it back later.">
            {(id) => (
              <button type="button" className={`btn ${styles.resetBtn}`} aria-describedby={id} onClick={() => downloadBackup(createBackup({ code: language.code, state }))}>
                Save to a file
              </button>
            )}
          </Setting>
          <Setting about="Loads a file saved here or in another browser. It replaces your progress in each language the file has, so save a file of what’s here first if you want to keep it.">
            {(id) => <LoadFromFile describedBy={id} />}
          </Setting>
          <Setting about={`Clears your readings, exercises, mistakes and word bank in ${language.name}, as on a first visit. Your settings are kept.`}>
            {(id) =>
              confirming ? (
                <div className={styles.confirm} role="group" aria-label="Confirm reset">
                  <span className={styles.label}>Clear all progress?</span>
                  <button type="button" className={`btn ${styles.danger}`} onClick={reset}>
                    Reset
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => setConfirming(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button type="button" className={`btn ${styles.resetBtn}`} aria-describedby={id} onClick={() => setConfirming(true)}>
                  Start over
                </button>
              )
            }
          </Setting>
        </ul>
      </section>

      <section aria-labelledby="settings-testing" className={styles.group}>
        <h2 id="settings-testing">For testing</h2>
        <ul className={styles.list}>
          <Setting about="Buttons for trying features quickly, such as filling in sample answers or skipping ahead. Saved in this browser only, separately from your progress.">
            {(id) => <Switch checked={dev} onChange={setDevMode} label="Testing tools" describedBy={id} />}
          </Setting>
          {dev && (
            <Setting about="Replaces your progress with a learner who already has some: known words, a few days of readings and mistakes, and the A1 checkpoints. For seeing how things build up. Your settings are kept.">
              {(id) => (
                <button type="button" className="btn" aria-describedby={id} onClick={() => dispatch({ type: 'loadExample' })}>
                  Load example learner
                </button>
              )}
            </Setting>
          )}
        </ul>
      </section>
    </div>
  );
}
