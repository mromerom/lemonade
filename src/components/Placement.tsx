import { useEffect, useRef, useState } from 'react';
import { curriculum } from '../content/curriculum';
import { ALWAYS_OPEN, PLACEMENTS } from '../lib/path';
import type { Placement as PlacementId } from '../types';
import { useLearner } from '../store/learnerStore';
import Mixed from './Mixed';
import TestingBar, { TestButton } from './TestingBar';
import styles from './Welcome.module.css';
import own from './Placement.module.css';
import { language } from '../languages';

/**
 * First visit to the curriculum: where the learner is starting, in their own
 * words (no test), and what they've touched on. Sets the placeholder
 * checkpoints and the units shown under the recommended order.
 */
export default function Placement({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useLearner();
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<PlacementId | undefined>(state.path?.placement);
  const [claimed, setClaimed] = useState<string[]>(state.path?.claimed ?? []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStep(0);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const placement = PLACEMENTS.find((p) => p.id === choice);
  // Units the rung doesn't open: the ones the learner might have touched on anyway.
  const later = curriculum.units.filter((u) => !placement?.opens(u) && !ALWAYS_OPEN.includes(u.id));

  function save() {
    if (!placement) return;
    dispatch({
      type: 'setPlacement',
      placement: placement.id,
      checkpoints: curriculum.units.filter((u) => placement.reached(u)).map((u) => u.id),
      claimed: claimed.filter((id) => later.some((u) => u.id === id)),
    });
    onClose();
  }

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="placement-title" onClose={onClose}>
      <p className={styles.count}>{later.length || !choice ? `${step + 1} of 2` : '1 of 1'}</p>
      {step === 0 ? (
        <fieldset className={own.fieldset}>
          <legend>
            <h2 id="placement-title" className={styles.title}>
              How much can you say in {language.name}?
            </h2>
          </legend>
          <p className={styles.body}>
            Pick the highest step you can manage, even with mistakes. There’s no test: it only sets where your curriculum
            starts, and you can change it later.
          </p>
          <ol className={own.ladder}>
            {PLACEMENTS.map((p, i) => (
              <li key={p.id}>
                <label className={own.option}>
                  <input type="radio" name="placement" checked={choice === p.id} onChange={() => setChoice(p.id)} />
                  <span className={own.meter} aria-hidden="true">
                    {PLACEMENTS.map((_, j) => (
                      <span key={j} className={`${own.bar} ${j <= i ? own.barOn : ''}`} style={{ height: `${6 + j * 4}px` }} />
                    ))}
                  </span>
                  <span>
                    <span className={own.step}>
                      Step {i + 1} of {PLACEMENTS.length}
                      {i === PLACEMENTS.length - 1 ? ' · most advanced' : ''}
                    </span>
                    <span className={own.label}>{p.label}</span>
                    <span className={own.about}>
                      <Mixed text={p.tenses} />
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
        </fieldset>
      ) : (
        <fieldset className={own.fieldset}>
          <legend>
            <h2 id="placement-title" className={styles.title}>
              Anything you’ve touched on?
            </h2>
          </legend>
          <p className={styles.body}>
            Tick anything you’ve met before, even if it didn’t stick. Those units stay visible, and The Squeeze mixes in a
            question or two from them to see how much you remember.
          </p>
          <div className={own.checks}>
            {later.map((u) => (
              <label key={u.id} className={own.check}>
                <input
                  type="checkbox"
                  checked={claimed.includes(u.id)}
                  onChange={(e) => setClaimed((c) => (e.target.checked ? [...c, u.id] : c.filter((x) => x !== u.id)))}
                />
                <span>
                  <Mixed text={u.title} /> <span className={own.level}>{u.level}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <TestingBar>
        <TestButton
          onClick={() => {
            setChoice('present');
            setClaimed(['b1-subjunctive']);
          }}
        >
          Fill: step 2, touched on the subjunctive
        </TestButton>
      </TestingBar>
      <div className={styles.actions}>
        {step === 0 ? (
          <span />
        ) : (
          <button type="button" className="btn" onClick={() => setStep(0)}>
            Back
          </button>
        )}
        {step === 0 ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!choice}
            onClick={() => (later.length ? setStep(1) : save())}
          >
            {choice && !later.length ? 'Done' : 'Next'}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={save}>
            Done
          </button>
        )}
      </div>
    </dialog>
  );
}
