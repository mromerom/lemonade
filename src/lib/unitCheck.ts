import { curriculum, type Unit } from '../content/curriculum';
import { proofreadSeeds, unitCheckItems, type CheckPart, type UnitCheckItem } from '../content/exercises';
import { texts } from '../data/texts';
import type { CheckKind, CheckMiss, CheckPartScore, IssueCategory, LearnerState, Text, UnitCheckState } from '../types';
import { plainText } from './markup';
import { normalize, stripAccents } from './grade';
import { gradeProofread, resolves, tokenize, type Edit, type ProofreadItem } from './proofread';
import { mistakes, unitsForArea, unitsForTarget } from './review';

/**
 * A grammar unit's two assessments.
 *
 * The check completes a unit: three parts, scored separately, in this order:
 * fill in the blank, Proofread, and writing a sentence. Nothing is graded
 * until the learner submits; then a few questions they missed come back as
 * new questions on the same point, and only after those does the learner see
 * how it went. All three parts passing completes the unit.
 *
 * The unlock assessment opens a unit the recommended order keeps closed:
 * fill in the blank and Proofread, mixed, one combined score, nothing coming
 * back. Its mistakes stay out of The Squeeze, since the unit hasn't been
 * studied yet, and after not passing it can be tried again from 5 a.m. the
 * next day.
 */

const DAY = 24 * 60 * 60 * 1000;

type Band = 'A' | 'B';
const bandOf = (unit: Unit): Band => (unit.level === 'B1' ? 'B' : 'A');

/** Questions per part in the check, and the pass mark for each. */
export const CHECK_PARTS: Record<Band, Record<CheckPart, { count: number; pass: number; comeBack: number }>> = {
  A: { fill: { count: 6, pass: 4, comeBack: 2 }, proofread: { count: 3, pass: 2, comeBack: 1 }, write: { count: 3, pass: 2, comeBack: 2 } },
  B: { fill: { count: 4, pass: 3, comeBack: 1 }, proofread: { count: 4, pass: 3, comeBack: 1 }, write: { count: 4, pass: 3, comeBack: 1 } },
};
/** Sentence-writing also passes with every sentence acceptable and minor slips in at most this many */
const MAX_SLIPS = 2;

export const UNLOCK = { fill: 4, proofread: 3, pass: 5 };

export const PART_ORDER: CheckPart[] = ['fill', 'proofread', 'write'];

export const PART_LABEL: Record<CheckPart, string> = {
  fill: 'Fill in the blank',
  proofread: 'Proofread',
  write: 'Write a sentence',
};

// ---------- Questions ----------

export type CheckQuestion =
  | { id: string; part: 'fill'; item: UnitCheckItem }
  | { id: string; part: 'proofread'; item: ProofreadItem; point?: string }
  | { id: string; part: 'write'; item: UnitCheckItem };

/** A Proofread answer: the learner's edits, or "there's no mistake". */
export type ProofreadAnswer = { edits: Edit[] } | 'no-mistake';

/** Text for fill-in-the-blank and writing; a Proofread answer otherwise. */
export type CheckAnswer = { text: string } | ProofreadAnswer;

export function isAnswered(a: CheckAnswer | undefined): boolean {
  if (a === undefined) return false;
  if (a === 'no-mistake') return true;
  if ('text' in a) return !!a.text.trim();
  return a.edits.some((e) => e.text.trim());
}

const textOf = (a: CheckAnswer | undefined) => (a && a !== 'no-mistake' && 'text' in a ? a.text : '');

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Up to n items, spread over as many points as possible. */
function spread<T extends { point?: string }>(items: T[], n: number, random: () => number): T[] {
  const picked: T[] = [];
  const left = shuffle(items, random);
  while (picked.length < n && left.length) {
    const i = left.findIndex((x) => !picked.some((p) => p.point === x.point));
    picked.push(left.splice(i >= 0 ? i : 0, 1)[0]);
  }
  return picked;
}

function itemsOf(unit: Unit, part: CheckPart): UnitCheckItem[] {
  return unitCheckItems.filter((i) => i.unit === unit.id && i.part === part);
}

/** How far along B1 the learner is, for the length of B1 Proofread items: 1, 2 or 3. */
export function proofreadStep(state: LearnerState): 1 | 2 | 3 {
  const done = curriculum.units.filter((u) => u.level === 'B1' && state.unitChecks?.[u.id]?.completedAt).length;
  return done === 0 ? 1 : done <= 2 ? 2 : 3;
}

const asProofread = (i: UnitCheckItem): ProofreadItem => ({
  id: i.id,
  sentence: i.text,
  fixes: i.answers,
  note: i.note ?? '',
  area: i.area,
});

/** Mistakes old enough to check again: a few days old, or through one review already. */
const REVIEW_READY = 3 * DAY;

/**
 * Proofread questions for a unit: the learner's own mistakes in it first
 * (sentences they wrote, and blanks they missed in an earlier check), then
 * the unit's own sentences, at the learner's B1 step if it's a B1 unit, then
 * Proofread sentences in the unit's areas.
 */
function proofreadQuestions(unit: Unit, state: LearnerState, n: number, random: () => number, now: number) {
  const own = mistakes(state, now)
    .filter((m) => !m.retired && m.units.includes(unit) && m.exercise.kind === 'proofread')
    .filter((m) => now - m.at >= REVIEW_READY || m.attempts.length > 0)
    .sort((a, b) => b.at - a.at)
    .map((m) => (m.exercise.kind === 'proofread' ? m.exercise.item : undefined))
    .filter((i): i is ProofreadItem => !!i);
  // Not every Proofread question is the learner's own: at most half.
  const mine = own.slice(0, Math.floor(n / 2));
  const step = proofreadStep(state);
  const unitItems = itemsOf(unit, 'proofread').sort((a, b) => Math.abs((a.step ?? step) - step) - Math.abs((b.step ?? step) - step));
  const atStep = unitItems.filter((i) => (i.step ?? step) === step);
  const rest = unitItems.filter((i) => !atStep.includes(i));
  const fromUnit = [...spread(atStep, n, random), ...shuffle(rest, random)].map((i) => ({ item: asProofread(i), point: i.point }));
  const seeds = shuffle(
    proofreadSeeds.filter((s) => unitsForArea(s.area).includes(unit)),
    random,
  ).map((s) => ({ item: { ...s }, point: undefined }));
  return [...mine.map((item) => ({ item, point: undefined })), ...fromUnit, ...seeds]
    .filter((q, i, list) => list.findIndex((x) => x.item.id === q.item.id) === i)
    .slice(0, n);
}

/** The check: each part's questions, parts in order. */
export function buildCheck(unit: Unit, state: LearnerState, random = Math.random, now = Date.now()): CheckQuestion[] {
  const parts = CHECK_PARTS[bandOf(unit)];
  return [
    ...spread(itemsOf(unit, 'fill'), parts.fill.count, random).map((item) => ({ id: item.id, part: 'fill' as const, item })),
    ...proofreadQuestions(unit, state, parts.proofread.count, random, now).map((q) => ({
      id: q.item.id,
      part: 'proofread' as const,
      ...q,
    })),
    ...spread(itemsOf(unit, 'write'), parts.write.count, random).map((item) => ({ id: item.id, part: 'write' as const, item })),
  ];
}

/** The unlock assessment: fill in the blank and Proofread, mixed together. */
export function buildUnlock(unit: Unit, state: LearnerState, random = Math.random, now = Date.now()): CheckQuestion[] {
  const fills = spread(itemsOf(unit, 'fill'), UNLOCK.fill, random).map((item) => ({ id: item.id, part: 'fill' as const, item }));
  const proofs = proofreadQuestions(unit, state, UNLOCK.proofread, random, now).map((q) => ({ id: q.item.id, part: 'proofread' as const, ...q }));
  return shuffle([...fills, ...proofs], random);
}

/**
 * The questions that come back after the check is submitted: for each part,
 * up to its number of missed questions, each replaced by a new question on
 * the same point (any unused one in the part, if the point has no other).
 */
export function comeBackQuestions(
  unit: Unit,
  state: LearnerState,
  asked: CheckQuestion[],
  missed: CheckQuestion[],
  random = Math.random,
  now = Date.now(),
): CheckQuestion[] {
  const parts = CHECK_PARTS[bandOf(unit)];
  const used = new Set(asked.map((q) => q.id));
  const out: CheckQuestion[] = [];
  for (const part of PART_ORDER) {
    const misses = shuffle(missed.filter((q) => q.part === part), random).slice(0, parts[part].comeBack);
    for (const miss of misses) {
      const point = miss.part === 'proofread' ? miss.point : miss.item.point;
      let next: CheckQuestion | undefined;
      if (part === 'proofread') {
        const pool = proofreadQuestions(unit, state, 99, random, now).filter((q) => !used.has(q.item.id));
        const q = pool.find((p) => p.point && p.point === point) ?? pool[0];
        if (q) next = { id: q.item.id, part, ...q };
      } else {
        const pool = shuffle(itemsOf(unit, part).filter((i) => !used.has(i.id)), random);
        const item = pool.find((i) => i.point === point) ?? pool[0];
        if (item) next = { id: item.id, part, item } as CheckQuestion;
      }
      if (next) {
        used.add(next.id);
        out.push(next);
      }
    }
  }
  return shuffle(out, random);
}

// ---------- Grading ----------

/** How a written sentence did: right; right but for a slip on a word the unit doesn't test; or not. */
export type SentenceVerdict = 'right' | 'slip' | 'wrong' | 'unchecked';

export interface SentenceCheck {
  /** The sentence answers the prompt */
  onPrompt: boolean;
  /** It uses the form the unit tests, correctly */
  usesForm: boolean;
  issues: { category: IssueCategory; wrong: string; right: string; tip: string; onFocus: boolean }[];
  corrected: string;
  comment: string;
}

const SLIP_CATEGORIES: IssueCategory[] = ['spelling', 'accent'];

export function sentenceVerdict(check: SentenceCheck | undefined): SentenceVerdict {
  if (!check) return 'unchecked';
  if (!check.onPrompt || !check.usesForm) return 'wrong';
  if (!check.issues.length) return 'right';
  // A misspelled word that is what the unit tests (the verb in a conjugation unit) counts as wrong.
  return check.issues.every((i) => SLIP_CATEGORIES.includes(i.category) && !i.onFocus) ? 'slip' : 'wrong';
}

export interface Graded {
  question: CheckQuestion;
  answer?: CheckAnswer;
  right: boolean;
  /** Write questions: right, a slip, wrong, or not checked (no AI) */
  verdict?: SentenceVerdict;
  /** What would have been right, to show */
  expected?: string;
  note?: string;
  /** Write questions: the AI's corrected sentence and comment */
  sentence?: SentenceCheck;
  /** Came back after the first submission */
  comeBack?: boolean;
}

/** A blank is right only spelled exactly, accents included: the check is about the exact form. */
function gradeFill(item: UnitCheckItem, answer: string): { right: boolean; note?: string } {
  const typed = normalize(answer);
  if (item.answers.some((a) => normalize(a) === typed)) return { right: true };
  const nearly = item.answers.some((a) => stripAccents(normalize(a)) === stripAccents(typed));
  return { right: false, note: nearly ? 'Nearly: check the accent.' : undefined };
}

/** Grade the fill-in-the-blank and Proofread questions; write questions take the AI's checks. */
export function gradeQuestions(
  questions: CheckQuestion[],
  answers: Record<string, CheckAnswer>,
  sentenceChecks: Record<string, SentenceCheck | undefined> = {},
): Graded[] {
  return questions.map((question) => {
    const answer = answers[question.id];
    if (question.part === 'fill') {
      const { right, note } = gradeFill(question.item, textOf(answer));
      return {
        question,
        answer,
        right,
        expected: question.item.text.replace('___', question.item.answers[0]),
        note: [note, question.item.note].filter(Boolean).join(' ') || undefined,
      };
    }
    if (question.part === 'proofread') {
      const tokens = tokenize(question.item.sentence);
      const edits: Edit[] | 'no-mistake' = answer === 'no-mistake' ? answer : answer && 'edits' in answer ? answer.edits : [];
      const result = gradeProofread(question.item, tokens, edits);
      return { question, answer, right: resolves(result.verdict), expected: question.item.fixes[0] ?? question.item.sentence, note: question.item.note };
    }
    const sentence = sentenceChecks[question.id];
    // A blank answer is simply wrong; only a sentence the AI couldn't check is "unchecked".
    const verdict = textOf(answer).trim() ? sentenceVerdict(sentence) : 'wrong';
    return { question, answer, right: verdict === 'right', verdict, sentence, note: sentence?.comment };
  });
}

/** One part's score, the questions that came back included. */
function partScore(unit: Unit, part: CheckPart, graded: Graded[]): CheckPartScore {
  const { count, pass } = CHECK_PARTS[bandOf(unit)][part];
  const mine = graded.filter((g) => g.question.part === part);
  const right = mine.filter((g) => g.right).length;
  if (part !== 'write') return { right, total: count, passed: right >= pass };
  // Writing also passes when every sentence is acceptable, with slips in at most two.
  const acceptable = mine.filter((g) => g.verdict === 'right' || g.verdict === 'slip').length;
  const slips = mine.filter((g) => g.verdict === 'slip').length;
  return { right, total: count, passed: right >= pass || (acceptable >= count && slips <= MAX_SLIPS) };
}

export interface CheckOutcome {
  kind: CheckKind;
  passed: boolean;
  parts: Partial<Record<CheckPart, CheckPartScore>>;
  /** Some sentences couldn't be checked (no AI): the unit can't be completed this time */
  unchecked: boolean;
  /** For the unlock assessment: the combined score */
  right: number;
  total: number;
}

export function checkOutcome(unit: Unit, kind: CheckKind, graded: Graded[]): CheckOutcome {
  if (kind === 'unlock') {
    const right = graded.filter((g) => g.right).length;
    return { kind, passed: right >= UNLOCK.pass, parts: {}, unchecked: false, right, total: graded.length };
  }
  const parts = Object.fromEntries(PART_ORDER.map((p) => [p, partScore(unit, p, graded)])) as Record<CheckPart, CheckPartScore>;
  const unchecked = graded.some((g) => g.verdict === 'unchecked');
  return {
    kind,
    passed: !unchecked && PART_ORDER.every((p) => parts[p].passed),
    parts,
    unchecked,
    right: graded.filter((g) => g.right).length,
    total: graded.length,
  };
}

/** The check's misses, as sentences to proofread in The Squeeze. */
export function checkMisses(graded: Graded[]): CheckMiss[] {
  const out: CheckMiss[] = [];
  for (const g of graded) {
    if (g.right || g.verdict === 'unchecked') continue;
    const q = g.question;
    const typed = textOf(g.answer).trim();
    if (q.part === 'fill' && typed) {
      out.push({
        itemId: q.id,
        sentence: q.item.text.replace('___', typed),
        fixes: q.item.answers.map((a) => q.item.text.replace('___', a)),
        note: q.item.note ?? '',
        area: q.item.area,
      });
    } else if (q.part === 'proofread' && !q.item.mine) {
      out.push({ itemId: q.id, sentence: q.item.sentence, fixes: q.item.fixes, note: q.item.note, area: q.item.area });
    } else if (q.part === 'write' && typed && g.sentence?.corrected) {
      out.push({
        itemId: q.id,
        sentence: typed,
        fixes: [g.sentence.corrected],
        note: g.sentence.issues.map((i) => i.tip).join(' '),
        area: g.sentence.issues[0]?.category,
      });
    }
  }
  return out;
}

// ---------- Where a unit stands ----------

export function unitCheckState(state: LearnerState, unit: Unit): UnitCheckState {
  return state.unitChecks?.[unit.id] ?? { attempts: [] };
}

export function isCompleted(state: LearnerState, unit: Unit): boolean {
  return !!unitCheckState(state, unit).completedAt;
}

/** Passed the unlock assessment: open for good. */
export function isOpenedByAssessment(state: LearnerState, unit: Unit): boolean {
  return !!unitCheckState(state, unit).openedAt;
}

/** 5 a.m. on the day after `at`, in the learner's own time. */
export function fiveAmNextDay(at: number): number {
  const d = new Date(at);
  d.setDate(d.getDate() + 1);
  d.setHours(5, 0, 0, 0);
  return d.getTime();
}

/** When the unlock assessment can be taken again, if it can't now. */
export function unlockAvailableAt(state: LearnerState, unit: Unit, now = Date.now()): number | undefined {
  const last = [...unitCheckState(state, unit).attempts].reverse().find((a) => a.kind === 'unlock');
  if (!last || last.passed) return undefined;
  const at = fiveAmNextDay(last.at);
  return at > now ? at : undefined;
}

/** "tomorrow at 5:00", for when the unlock assessment opens again. */
export function retryLabel(at: number): string {
  return `${new Date(at).toLocaleDateString('en-US', { weekday: 'long' })} at ${new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

/** The learner's mistakes in a unit that completing it would settle. */
export function unitMistakes(state: LearnerState, unit: Unit) {
  return mistakes(state).filter((m) => !m.retired && m.units.includes(unit));
}

// ---------- The AI check for written sentences ----------

/** Check the written sentences (server/check.ts, mode "sentences"). Throws if the AI can't be reached. */
export async function checkSentences(
  questions: CheckQuestion[],
  answers: Record<string, CheckAnswer>,
): Promise<Record<string, SentenceCheck>> {
  const items = questions.filter((q) => q.part === 'write').map((q) => ({ id: q.id, sentence: textOf(answers[q.id]) }));
  if (!items.some((i) => i.sentence.trim())) return {};
  const res = await fetch('/api/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'sentences', items: items.filter((i) => i.sentence.trim()) }),
  });
  if (!res.ok) throw new Error(`Sentence check failed: ${res.status}`);
  const { checks } = (await res.json()) as { checks: (SentenceCheck & { id: string })[] };
  return Object.fromEntries(checks.map(({ id, ...c }) => [id, c]));
}

// ---------- Exploring a locked unit ----------

export interface PreviewPassage {
  text: Text;
  /** The paragraph, plain, split so the unit's words can be marked */
  pieces: { text: string; mark: boolean }[];
  en: string;
}

/** Paragraphs from the readings that use the unit's words and forms, marked. */
export function unitPassages(unit: Unit, limit = 6): PreviewPassage[] {
  const out: PreviewPassage[] = [];
  for (const text of texts) {
    const words = text.targets.filter((t) => unitsForTarget(t).includes(unit)).flatMap((t) => t.match);
    if (!words.length) continue;
    const pattern = new RegExp(`(?<![\\p{L}])(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'giu');
    for (const p of text.story) {
      const plain = plainText(p.es);
      if (!plain.match(pattern)) continue;
      const pieces = plain.split(pattern).map((t, i) => ({ text: t, mark: i % 2 === 1 }));
      out.push({ text, pieces, en: p.en });
      break;
    }
    if (out.length >= limit) break;
  }
  return out;
}
