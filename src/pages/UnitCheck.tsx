import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Assessment from '../components/assessment/Assessment';
import CheckQuestionView from '../components/assessment/CheckQuestionView';
import BackLink from '../components/BackLink';
import Mixed from '../components/Mixed';
import TestingBar, { TestButton } from '../components/TestingBar';
import { curriculum, type Unit } from '../content/curriculum';
import { isVisible, reviewLesson, unitPath } from '../lib/path';
import Pointers from '../components/curriculum/Pointers';
import { applyEdits, fixEdits, tokenize, wrongEdits } from '../lib/proofread';
import { FIRST_GAP } from '../lib/review';
import {
  buildCheck,
  buildUnlock,
  CHECK_PARTS,
  checkMisses,
  checkOutcome,
  checkSentences,
  comeBackQuestions,
  fiveAmNextDay,
  gradeQuestions,
  isAnswered,
  PART_LABEL,
  PART_ORDER,
  retryLabel,
  unitMistakes,
  unlockAvailableAt,
  UNLOCK,
  type CheckAnswer,
  type CheckOutcome,
  type CheckQuestion,
  type Graded,
  type SentenceCheck,
} from '../lib/unitCheck';
import { useLearner } from '../store/learnerStore';
import type { CheckKind } from '../types';
import styles from './UnitCheck.module.css';
import { language } from '../languages';

type Stage =
  | { at: 'questions' }
  | { at: 'checking' }
  | { at: 'comeBack'; first: Graded[]; questions: CheckQuestion[] }
  | { at: 'results'; graded: Graded[]; outcome: CheckOutcome };

/**
 * A unit's check (/curriculum/unit/:unitId/check) or unlock assessment
 * (/curriculum/unit/:unitId/unlock). See lib/unitCheck.ts for the rules.
 */
export default function UnitCheck() {
  const { unitId, kind } = useParams();
  const unit = curriculum.units.find((u) => u.id === unitId);
  if (!unit || (kind !== 'check' && kind !== 'unlock')) return <Navigate to="/curriculum" replace />;
  return <Run key={`${unit.id}:${kind}`} unit={unit} kind={kind} />;
}

function Run({ unit, kind }: { unit: Unit; kind: CheckKind }) {
  const { state, dispatch } = useLearner();
  const [questions] = useState(() => (kind === 'check' ? buildCheck(unit, state) : buildUnlock(unit, state)));
  const [stage, setStage] = useState<Stage>({ at: 'questions' });
  const [waitUntil] = useState(() => (kind === 'unlock' ? unlockAvailableAt(state, unit) : undefined));
  const title = kind === 'check' ? 'Unit check' : 'Unlock assessment';
  const back = unitPath(unit.id);

  /** Grade a set of questions, asking the AI about any written sentences. */
  async function grade(qs: CheckQuestion[], answers: Record<string, CheckAnswer>): Promise<Graded[]> {
    let sentences: Record<string, SentenceCheck> = {};
    try {
      sentences = await checkSentences(qs, answers);
    } catch {
      // No AI: written sentences stay unchecked, and the results say so.
    }
    return gradeQuestions(qs, answers, sentences);
  }

  function finish(graded: Graded[]) {
    const outcome = checkOutcome(unit, kind, graded);
    dispatch({
      type: 'recordUnitCheck',
      unit: unit.id,
      attempt: {
        kind,
        at: Date.now(),
        passed: outcome.passed,
        parts: outcome.parts,
        // Unlock assessments are on a unit not studied yet: their mistakes stay out of The Squeeze.
        misses: kind === 'check' ? checkMisses(graded) : [],
      },
    });
    setStage({ at: 'results', graded, outcome });
    window.scrollTo({ top: 0 });
  }

  async function submitFirst(answers: Record<string, CheckAnswer>) {
    setStage({ at: 'checking' });
    const first = await grade(questions, answers);
    if (kind === 'unlock') return finish(first);
    const missed = first.filter((g) => !g.right && g.verdict !== 'unchecked').map((g) => g.question);
    const more = comeBackQuestions(unit, state, questions, missed);
    if (!more.length) return finish(first);
    setStage({ at: 'comeBack', first, questions: more });
    window.scrollTo({ top: 0 });
  }

  async function submitComeBack(first: Graded[], more: CheckQuestion[], answers: Record<string, CheckAnswer>) {
    setStage({ at: 'checking' });
    const again = (await grade(more, answers)).map((g) => ({ ...g, comeBack: true }));
    finish([...first, ...again]);
  }

  const heading = (
    <>
      <BackLink to={back} label="Curriculum" />
      <p className={styles.eyebrow}>
        {title} · {unit.level}
      </p>
      <h1 className={styles.h1}>
        <Mixed text={unit.title} />
      </h1>
    </>
  );

  if (!questions.length) {
    return (
      <div className={styles.page}>
        {heading}
        <p>This unit doesn’t have its questions yet.</p>
      </div>
    );
  }

  if (waitUntil && stage.at === 'questions') {
    return (
      <div className={styles.page}>
        {heading}
        <p>You can try the unlock assessment again {retryLabel(waitUntil)}. In the meantime, the unit’s preview has passages to read.</p>
        <Link to={`/curriculum/unit/${unit.id}/preview`} className="btn">
          Explore the unit
        </Link>
      </div>
    );
  }

  if (stage.at === 'checking') {
    return (
      <div className={styles.page}>
        {heading}
        <p role="status">Checking your answers…</p>
      </div>
    );
  }

  if (stage.at === 'results') return <Results unit={unit} kind={kind} graded={stage.graded} outcome={stage.outcome} heading={heading} />;

  const asking = stage.at === 'comeBack' ? stage.questions : questions;
  return (
    <div className={styles.page}>
      {heading}
      {stage.at === 'comeBack' ? (
        <p className={styles.about}>
          A few more, before you see how it went: new questions on the points you missed. Take your time.
        </p>
      ) : kind === 'check' ? (
        <CheckIntro unit={unit} />
      ) : (
        <p className={styles.about}>
          {UNLOCK.fill + UNLOCK.proofread} questions, fill in the blank and Proofread, mixed together. {UNLOCK.pass} right
          opens the unit for good. You’ll see how it went once you submit.
        </p>
      )}
      <Assessment<CheckQuestion, CheckAnswer>
        key={stage.at}
        questions={asking}
        isAnswered={isAnswered}
        onSubmit={(answers) => (stage.at === 'comeBack' ? submitComeBack(stage.first, stage.questions, answers) : submitFirst(answers))}
        renderQuestion={(q, answer, setAnswer) => (
          <>
            {kind === 'check' && <p className={styles.part}>{PART_LABEL[q.part]}</p>}
            <CheckQuestionView question={q} answer={answer} onAnswer={setAnswer} />
          </>
        )}
        fills={[
          { label: 'Fill all right', answers: () => Object.fromEntries(asking.map((q) => [q.id, rightAnswer(q)])) },
          { label: 'Fill with mistakes', answers: () => Object.fromEntries(asking.map((q, i) => [q.id, i % 2 ? rightAnswer(q) : wrongAnswer(q)])) },
        ]}
      />
    </div>
  );
}

function CheckIntro({ unit }: { unit: Unit }) {
  const parts = CHECK_PARTS[unit.level === 'B1' ? 'B' : 'A'];
  return (
    <div className={styles.about}>
      <p>Three parts, scored separately, in this order. Pass all three and the unit is complete:</p>
      <ul>
        {PART_ORDER.map((p) => (
          <li key={p}>
            {PART_LABEL[p]}: {parts[p].count} questions, {parts[p].pass} right to pass
          </li>
        ))}
      </ul>
      <p>
        You can move between questions and change answers until you submit. Then a few you missed come back as new
        questions on the same points, and after those you’ll see how it went.
      </p>
    </div>
  );
}

/** Testing tools: the right answer to a question (a stand-in sentence for writing). */
function rightAnswer(q: CheckQuestion): CheckAnswer {
  if (q.part === 'fill') return { text: q.item.answers[0] };
  if (q.part === 'proofread') return q.item.fixes.length ? { edits: fixEdits(q.item, tokenize(q.item.sentence)) } : 'no-mistake';
  return { text: language.demo.sentence };
}

/** Testing tools: a wrong answer. */
function wrongAnswer(q: CheckQuestion): CheckAnswer {
  if (q.part === 'fill') return { text: 'xx' };
  if (q.part === 'proofread') return q.item.fixes.length ? 'no-mistake' : { edits: wrongEdits(q.item, tokenize(q.item.sentence)) };
  return { text: 'Yo ser contento.' };
}

const VERDICT_TEXT = {
  right: 'Right',
  slip: 'Right, with a small slip that doesn’t count against you',
  wrong: 'Not quite',
  unchecked: 'Couldn’t be checked',
} as const;

function Results({
  unit,
  kind,
  graded,
  outcome,
  heading,
}: {
  unit: Unit;
  kind: CheckKind;
  graded: Graded[];
  outcome: CheckOutcome;
  heading: React.ReactNode;
}) {
  const { state, dispatch } = useLearner();
  const review = reviewLesson(unit, state);
  const missedCount = graded.filter((g) => !g.right && g.verdict !== 'unchecked').length;
  const parts = kind === 'check' ? PART_ORDER : [];

  return (
    <div className={styles.page}>
      {heading}
      <section className={styles.summary} aria-label="How it went">
        {kind === 'check' ? (
          <h2 className={styles.h2}>{outcome.passed ? 'Unit complete' : outcome.unchecked ? 'Not finished' : 'Not complete yet'}</h2>
        ) : (
          <h2 className={styles.h2}>
            {outcome.right} of {outcome.total} right · {outcome.passed ? 'unit open' : 'not open yet'}
          </h2>
        )}
        {outcome.unchecked && (
          <p>
            The AI check couldn’t be reached, so your written sentences weren’t checked and the unit can’t be completed
            this time. Your other answers are below; try the check again later.
          </p>
        )}
        {kind === 'check' &&
          parts.map((p) => {
            const s = outcome.parts[p]!;
            return (
              <p key={p} className={styles.partScore}>
                <span aria-hidden="true">{s.passed ? '✓ ' : '· '}</span>
                <strong>{PART_LABEL[p]}</strong>: {s.right} right{s.passed ? ', passed' : `, ${CHECK_PARTS[unit.level === 'B1' ? 'B' : 'A'][p].pass} needed`}
              </p>
            );
          })}
        {outcome.passed ? (
          <p>
            {kind === 'check'
              ? 'Well done: you’ve shown you can use this, forwards and backwards. The unit is marked complete on your path.'
              : 'The unit is open for good. Take its check when you’re ready to complete it.'}
          </p>
        ) : (
          <p>
            Not passing isn’t a failure: it shows which points deserve more focus, so your practice can go where it
            helps most.
            {kind === 'unlock' && ` You can try again ${retryLabel(fiveAmNextDay(Date.now()))}.`}
          </p>
        )}
        {kind === 'check' && missedCount > 0 && (
          <p>
            The questions you missed come back in The Squeeze in {Math.round(FIRST_GAP / 86_400_000)} days, as sentences
            to fix. Don’t want to wait? <Link to="/exercises/sour-sip">Try them now in The Sour Sip</Link>.
          </p>
        )}
        {kind === 'check' && !outcome.unchecked && <Conclusion unit={unit} passed={outcome.passed} />}
        <div className={styles.actions}>
          {!outcome.passed && review && (
            <Link to={review.to} className="btn">
              {review.text ? 'Read' : 'Practice'}: {review.label}
            </Link>
          )}
          {kind === 'unlock' && outcome.passed && (
            <Link to={`/curriculum/unit/${unit.id}/check`} className="btn">
              Take the check
            </Link>
          )}
          <Link to={unitPath(unit.id)} className="btn btn-quiet">
            Back to the curriculum
          </Link>
        </div>
        {kind === 'check' && outcome.passed && <Settle unit={unit} />}
        {outcome.unchecked && (
          <TestingBar>
            <TestButton
              onClick={() =>
                dispatch({
                  type: 'recordUnitCheck',
                  unit: unit.id,
                  attempt: { kind, at: Date.now(), passed: true, parts: outcome.parts, misses: [] },
                })
              }
            >
              Count the unchecked sentences as right
            </TestButton>
          </TestingBar>
        )}
      </section>

      <ol className={styles.questions}>
        {graded.map((g, i) => (
          <QuestionResult key={`${i}:${g.question.id}`} g={g} n={i + 1} />
        ))}
      </ol>
    </div>
  );
}

/**
 * How a unit ends: the rules it taught and the exceptions to keep in mind,
 * and, once it's complete, what that opens. Not passed, the rules are the
 * thing to look over before trying again.
 */
function Conclusion({ unit, passed }: { unit: Unit; passed: boolean }) {
  const { state } = useLearner();
  if (!unit.rules.length && !unit.exceptions.length) return null;
  const opened = curriculum.units.filter((u) => u.requires.includes(unit.id) && isVisible(u, state));
  return (
    <div className={styles.conclusion}>
      {unit.rules.length > 0 && (
        <>
          <h3 className={styles.h3}>{passed ? 'What you’ve learned' : 'The rules to look over'}</h3>
          <ul className={styles.rules}>
            {unit.rules.map((r) => (
              <li key={r}>
                <Mixed text={r} />
              </li>
            ))}
          </ul>
        </>
      )}
      {unit.exceptions.length > 0 && (
        <>
          <h3 className={styles.h3}>{passed ? 'Keep in mind' : 'Watch out for'}</h3>
          <Pointers items={unit.exceptions} />
        </>
      )}
      {passed && opened.length > 0 && (
        <>
          <h3 className={styles.h3}>Now open</h3>
          <ul className={styles.rules}>
            {opened.map((u) => (
              <li key={u.id}>
                <Link to={unitPath(u.id)}>
                  <Mixed text={u.title} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {!passed && (
        <p>
          <Link to={unitPath(unit.id, 'how')}>See how it works</Link>, practice a little more, and take the check again
          whenever you’re ready. There’s no limit on tries.
        </p>
      )}
    </div>
  );
}

/** After completing a unit: what to do with its mistakes still waiting. */
function Settle({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  const [done, setDone] = useState<'clear' | 'limoncello'>();
  const waiting = unitMistakes(state, unit);
  if (done) {
    return (
      <p className={styles.settled}>
        {done === 'clear' ? 'Cleared: they won’t come back.' : 'Sent to Limoncello Shots, for one last check later on.'}
      </p>
    );
  }
  if (!waiting.length) return null;
  return (
    <div className={styles.settle}>
      <p>
        You have {waiting.length} {waiting.length === 1 ? 'mistake' : 'mistakes'} from this unit still waiting to come
        back. Now that you’ve completed it, what would you like to do with {waiting.length === 1 ? 'it' : 'them'}?
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className="btn"
          onClick={() => {
            dispatch({ type: 'settleMistakes', ids: waiting.map((m) => m.exercise.id), how: 'clear' });
            setDone('clear');
          }}
        >
          Clear {waiting.length === 1 ? 'it' : 'them'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            dispatch({ type: 'settleMistakes', ids: waiting.map((m) => m.exercise.id), how: 'limoncello' });
            setDone('limoncello');
          }}
        >
          Send {waiting.length === 1 ? 'it' : 'them'} to Limoncello Shots
        </button>
      </div>
    </div>
  );
}

function QuestionResult({ g, n }: { g: Graded; n: number }) {
  const q = g.question;
  const mark = g.verdict ? VERDICT_TEXT[g.verdict] : g.right ? 'Right' : 'Not quite';
  const ok = g.right || g.verdict === 'slip';
  let yours: string;
  if (q.part === 'proofread') {
    yours =
      g.answer === 'no-mistake'
        ? 'No mistake'
        : g.answer && 'edits' in g.answer
          ? applyEdits(tokenize(q.item.sentence), g.answer.edits)
          : '(no answer)';
  } else {
    yours = (g.answer && g.answer !== 'no-mistake' && 'text' in g.answer && g.answer.text.trim()) || '(no answer)';
  }
  return (
    <li className={styles.result}>
      <p className={styles.resultHead}>
        <span className={styles.resultPart}>
          {n}. {PART_LABEL[q.part]}
          {g.comeBack && ' · came back'}
        </span>
        <span className={ok ? styles.good : styles.bad}>
          <span aria-hidden="true">{ok ? '✓ ' : g.verdict === 'unchecked' ? '? ' : '✗ '}</span>
          {mark}
        </span>
      </p>
      {q.part === 'write' && (
        <p className={styles.promptLine} lang={language.code}>
          <Mixed text={q.item.text} />
        </p>
      )}
      {q.part === 'proofread' && (
        <p className={styles.promptLine} lang={language.code}>
          {q.item.sentence}
        </p>
      )}
      <p>
        {q.part === 'proofread' ? 'Your version' : 'You wrote'}: <span lang={language.code}>{yours}</span>
      </p>
      {!g.right && q.part !== 'write' && (
        <p>
          Answer: <span lang={language.code}>{q.part === 'proofread' && !q.item.fixes.length ? 'No mistake' : g.expected}</span>
        </p>
      )}
      {q.part === 'write' && g.sentence?.corrected && (
        <p>
          Corrected: <span lang={language.code}>{g.sentence.corrected}</span>
        </p>
      )}
      {q.part === 'write' &&
        g.sentence?.issues.map((i, k) => (
          <p key={k} className={styles.note}>
            <Mixed text={i.tip} />
          </p>
        ))}
      {g.note && (
        <p className={styles.note}>
          <Mixed text={g.note} />
        </p>
      )}
    </li>
  );
}
