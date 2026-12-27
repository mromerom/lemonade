import { useEffect, useRef, useState } from 'react';
import { useDevMode } from '../lib/devMode';
import styles from './Welcome.module.css';
import { language } from '../languages';

/** Shown on the first slide only while Testing tools are on (demos and evaluation sessions). */
const DEMO_NOTE = `${
  Object.keys(language.demo.history(Date.now())).length
    ? 'You’re using a demo learner who already has a few days of history, so you can see how things build up.'
    : 'You’re using a demo learner.'
} “Reset demo” in Settings (the gear, top right) starts it over.`;

const STEPS: { title: string; body: string[] }[] = [
  {
    title: 'Welcome to Lemonade',
    body: [
      'Lemonade helps you learn a language through short readings, practice exercises, and making the most of your mistakes.',
    ],
  },
  {
    title: 'Guess first, then read',
    body: [
      'Each reading starts by asking you to guess a few words and verb forms you haven’t learned yet. You won’t be told whether you were right until the end.',
      'Trying before you know makes the answer stick better when you meet it in the story. The score waits until the last slide so you read the explanations first.',
    ],
  },
  {
    title: 'Your mistakes come back',
    body: [
      'What you get wrong turns into exercises: in Proofread you find and fix your own sentences, and in The Squeeze your mistakes return three days later.',
      'They come back even if you fixed them on the second try, because practice spread out over days lasts longer than practice done all at once.',
    ],
  },
  {
    title: 'You choose what’s next',
    body: [
      'The Personalized curriculum shows where you are, suggests what to do next, and says why each unit is there.',
      'Pick the unit you want to work on and the topics you’d like to read about.',
    ],
  },
  {
    title: 'Learn on purpose',
    body: [
      'There are no streaks, points, or leaderboards. The goal isn’t to show up or collect points, but to make the most of your time spent learning.',
      'So come when you can, and make the time count. Pick something you want to get better at, pay attention to what you get wrong, and remember that mistakes are just another part of learning.',
    ],
  },
];

/** A short tour of how Lemonade works, in a dialog. */
export default function Welcome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStep(0);
      d.showModal();
      nextRef.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const dev = useDevMode();
  const s = STEPS[step];
  const body = step === 0 && dev ? [...s.body, DEMO_NOTE] : s.body;
  const last = step === STEPS.length - 1;
  return (
    <dialog ref={ref} className={`${styles.dialog} ${styles.tour}`} aria-labelledby="welcome-title" onClose={onClose}>
      <p className={styles.count}>
        {step + 1} of {STEPS.length}
      </p>
      <h2 id="welcome-title" className={styles.title}>
        {s.title}
      </h2>
      <div className={styles.content}>
        {body.map((p) => (
          <p key={p} className={styles.body}>
            {p}
          </p>
        ))}
      </div>
      <div className={styles.dots} aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} className={`${styles.dot} ${i === step ? styles.dotOn : ''}`} />
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          {last ? 'Close' : 'Skip'}
        </button>
        <div className={styles.nav}>
          {step > 0 && (
            <button type="button" className="btn" onClick={() => setStep((n) => n - 1)}>
              Back
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            ref={nextRef}
            onClick={() => (last ? onClose() : setStep((n) => n + 1))}
          >
            {last ? 'Start' : 'Next'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
