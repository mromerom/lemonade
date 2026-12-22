import { curriculum, type Unit } from '../content/curriculum';
import { proofreadSeeds } from '../content/exercises';
import { texts } from '../data/texts';
import type { LearnerState, ReviewAttempt, Target, Text } from '../types';
import { gradeTarget, isCorrectOption, targetLabel } from './gradeTarget';
import { alternatives, currentUnit, isReached, pathState } from './path';
import type { ProofreadItem } from './proofread';
import { isCorrectCheck } from './readingCheck';
import { readingQuestions } from './textWords';
import { isRightTranslation } from './writing';
import { vocabWord, type VocabWord } from './vocabulary';
import { spanishOf } from './vocabAssessment';

/**
 * Spaced review: the learner's mistakes come back in The Squeeze a few days
 * after they were made, even the ones fixed on a second try, until they've
 * been right twice in a row there.
 */

const DAY = 24 * 60 * 60 * 1000;
/** First return after the mistake, and after getting it wrong again */
export const FIRST_GAP = 3 * DAY;
/** After getting it right once */
export const SECOND_GAP = 7 * DAY;
/** Right this many times in a row: it has stuck, and stops coming back */
const RETIRE_AFTER = 2;

/** One thing to do in The Squeeze. */
export type Exercise =
  | { kind: 'recall'; id: string; text?: Text; target: Target }
  | { kind: 'proofread'; id: string; item: ProofreadItem }
  /** A word from a vocabulary assessment, asked English → Spanish */
  | { kind: 'word'; id: string; word: VocabWord };

export interface Mistake {
  exercise: Exercise;
  /** When the mistake was made */
  at: number;
  /** Wrong at first, right on the second try (or later) */
  fixed: boolean;
  /** Where it happened */
  from: string;
  /** Short English label, with *Spanish* marked */
  label: string;
  units: Unit[];
  attempts: ReviewAttempt[];
  dueAt: number;
  retired: boolean;
}

// ---------- Which unit a mistake belongs to ----------

const TENSE_UNIT: Record<string, string> = {
  present: 'a1-present',
  'pretérito indefinido': 'a2-preterite',
  'pretérito imperfecto': 'a2-imperfect',
  'pretérito perfecto': 'a2-perfect',
  'present subjunctive': 'b1-subjunctive',
  'imperfect subjunctive': 'b1-hypotheticals',
  pluperfect: 'a2-perfect',
  future: 'b1-future-conditional',
  conditional: 'b1-future-conditional',
};

/** Writing and reading check categories, as Proofread areas. */
const CATEGORY_AREA: Record<string, string> = {
  'ser/estar': 'ser-estar',
  'missing word': 'missing-word',
};

const unitById = (id?: string) => curriculum.units.find((u) => u.id === id);

export function unitsForTarget(target: Target): Unit[] {
  const id = target.unit ?? (target.kind === 'form' ? TENSE_UNIT[target.tense] : undefined);
  const unit = unitById(id);
  return unit ? [unit] : [];
}

/** Units that list this Proofread area as practice, e.g. gender → Gender and agreement. */
/** Areas no unit lists as Proofread practice, but that belong to one. */
const AREA_UNIT: Record<string, string> = { person: 'a1-present', preposition: 'a2-prepositions' };

export function unitsForArea(area?: string): Unit[] {
  if (!area) return [];
  if (AREA_UNIT[area]) return [unitById(AREA_UNIT[area])!].filter(Boolean);
  const a = CATEGORY_AREA[area] ?? area;
  return curriculum.units.filter((u) => u.practice.some((p) => p.kind === 'proofread' && p.area === a));
}

function unitsFor(exercise: Exercise): Unit[] {
  if (exercise.kind === 'recall') return unitsForTarget(exercise.target);
  if (exercise.kind === 'proofread') return unitsForArea(exercise.item.area);
  // Vocabulary belongs to a topic, not a grammar unit.
  return [];
}

// ---------- Finding exercises by id ----------

/**
 * Every exercise The Squeeze can give, by id:
 *   t:<text>:<target>     a word or verb form from a reading, typed from memory
 *   p:<seed>              a sentence from proofread.txt
 *   w:<set>:<item>        the learner's first try at a translation, to fix
 *   r:<text>:<question>   the learner's reading answer, to fix
 *   v:<word>              a word from the Vocabulary section, typed from memory
 */
export function exerciseById(id: string, state: LearnerState): Exercise | undefined {
  const [kind, a, b] = id.split(':');
  if (kind === 't') {
    const text = texts.find((t) => t.id === a);
    const target = text?.targets.find((t) => t.id === b);
    return text && target ? { kind: 'recall', id, text, target } : undefined;
  }
  if (kind === 'v') {
    const word = vocabWord(a);
    return word ? { kind: 'word', id, word } : undefined;
  }
  if (kind === 'p') {
    const seed = proofreadSeeds.find((s) => s.id === a);
    return seed ? { kind: 'proofread', id, item: { ...seed, id } } : undefined;
  }
  if (kind === 'w') {
    const set = state.writing?.sets.find((s) => s.id === a);
    const item = set?.items[Number(b)];
    const first = item?.attempts[0];
    const c = first?.check;
    if (!item || !first || !c?.corrected) return undefined;
    return {
      kind: 'proofread',
      id,
      item: {
        id,
        sentence: first.spanish,
        fixes: [c.corrected],
        note: c.issues.map((x) => x.tip).join(' '),
        area: c.issues[0]?.category,
        mine: { from: `your translation of “${item.english}”` },
      },
    };
  }
  if (kind === 'r') {
    const text = texts.find((t) => t.id === a);
    const c = state.lessons[a]?.readingChecks?.[b];
    if (!text || !c?.corrected) return undefined;
    return {
      kind: 'proofread',
      id,
      item: {
        id,
        sentence: c.answer,
        fixes: [c.corrected],
        note: c.issues.map((x) => x.tip).join(' '),
        area: c.issues[0]?.category,
        mine: { from: `your answer in «${text.title}»` },
      },
    };
  }
  return undefined;
}

// ---------- The learner's mistakes ----------

interface Found {
  id: string;
  at: number;
  fixed: boolean;
  from: string;
}

function found(state: LearnerState): Found[] {
  const out: Found[] = [];
  for (const text of texts) {
    const lesson = state.lessons[text.id];
    if (lesson?.stage !== 'done') continue;
    const at = lesson.completedAt ?? lesson.startedAt;
    for (const t of text.targets) {
      const guessedRight = isCorrectOption(t, lesson.preAnswers[t.id]);
      const recalledRight = gradeTarget(t, lesson.postAnswers[t.id] ?? '').verdict === 'correct';
      if (guessedRight && recalledRight) continue;
      out.push({ id: `t:${text.id}:${t.id}`, at, fixed: recalledRight, from: `«${text.title}»` });
    }
    for (const q of readingQuestions(text)) {
      const c = lesson.readingChecks?.[q.id];
      if (!c || c.source !== 'ai' || isCorrectCheck(c) || !c.corrected || !c.issues.length) continue;
      out.push({ id: `r:${text.id}:${q.id}`, at, fixed: false, from: `your answer in «${text.title}»` });
    }
  }
  for (const set of state.writing?.sets ?? []) {
    if (set.stage !== 'done') continue;
    set.items.forEach((item, i) => {
      const first = item.attempts[0];
      if (!first?.check || isRightTranslation(first.check) || !first.check.corrected) return;
      const last = item.attempts[item.attempts.length - 1];
      out.push({
        id: `w:${set.id}:${i}`,
        at: first.at,
        fixed: item.attempts.length > 1 && isRightTranslation(last.check),
        from: 'Write and translate',
      });
    });
  }
  for (const [seedId, at] of Object.entries(state.proofread?.missed ?? {})) {
    out.push({ id: `p:${seedId}`, at, fixed: false, from: 'Proofread' });
  }
  for (const [id, at] of Object.entries(state.review?.extra ?? {})) {
    if (!out.some((f) => f.id === id)) out.push({ id, at, fixed: false, from: id.startsWith('v:') ? 'Vocabulary' : 'The Squeeze' });
  }
  return out;
}

function schedule(at: number, attempts: ReviewAttempt[]): { dueAt: number; retired: boolean } {
  let streak = 0;
  for (let i = attempts.length - 1; i >= 0 && attempts[i].correct; i--) streak++;
  const last = attempts[attempts.length - 1];
  if (!last) return { dueAt: at + FIRST_GAP, retired: false };
  if (streak >= RETIRE_AFTER) return { dueAt: Infinity, retired: true };
  return { dueAt: last.at + (last.correct ? SECOND_GAP : FIRST_GAP), retired: false };
}

function labelFor(exercise: Exercise): string {
  if (exercise.kind === 'recall') {
    const t = exercise.target;
    return t.kind === 'meaning' ? `The word *${t.word}*` : `The form of *${t.verb}* for *${t.person}*`;
  }
  if (exercise.kind === 'word') return `The word *${spanishOf(exercise.word)}*`;
  return exercise.item.mine ? `A sentence of yours: *${exercise.item.sentence}*` : `*${exercise.item.sentence}*`;
}

/** All the learner's mistakes, with when each comes back. */
export function mistakes(state: LearnerState): Mistake[] {
  const out: Mistake[] = [];
  for (const f of found(state)) {
    const exercise = exerciseById(f.id, state);
    if (!exercise) continue;
    const attempts = state.review?.log[f.id] ?? [];
    out.push({
      exercise,
      at: f.at,
      fixed: f.fixed,
      from: f.from,
      label: labelFor(exercise),
      units: unitsFor(exercise),
      attempts,
      ...schedule(f.at, attempts),
    });
  }
  return out;
}

/** Mistakes due now, most in need first: the ones missed again in review, then the oldest. */
export function dueMistakes(state: LearnerState, now = Date.now()): Mistake[] {
  return mistakes(state)
    .filter((m) => !m.retired && m.dueAt <= now)
    .sort(
      (a, b) =>
        b.attempts.filter((x) => !x.correct).length - a.attempts.filter((x) => !x.correct).length || a.at - b.at,
    );
}

/** Mistakes waiting for their next turn, soonest first. */
export function waitingMistakes(state: LearnerState, now = Date.now()): Mistake[] {
  return mistakes(state)
    .filter((m) => !m.retired && m.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

// ---------- A round of The Squeeze ----------

export interface RoundItem {
  exercise: Exercise;
  /** A mistake coming back (logged), or practice from the same units */
  mistake?: Mistake;
  unit?: Unit;
  /** A look ahead: a unit the learner said they've touched on, or one coming up. Not logged as a mistake. */
  probe?: boolean;
}

/** Probe items per round */
const PROBES = 2;

/** Typos aren't something to practice: they don't steer what The Squeeze asks. */
const UNWEIGHTED = new Set(['spelling', 'accent']);

/** Every error category in the learner's own answers (a translation or a reading answer), not just the first. */
function issueCategories(id: string, state: LearnerState): string[] | undefined {
  const [kind, a, b] = id.split(':');
  if (kind === 'w') return state.writing?.sets.find((s) => s.id === a)?.items[Number(b)]?.attempts[0]?.check?.issues.map((i) => i.category);
  if (kind === 'r') return state.lessons[a]?.readingChecks?.[b]?.issues.map((i) => i.category);
  return undefined;
}

/**
 * How many errors the learner has made in each unit, over all their history
 * (mistakes since put right included), leaving out spelling and accents. An
 * answer with errors in two areas counts for both units.
 */
export function errorWeights(state: LearnerState): Map<Unit, number> {
  const weights = new Map<Unit, number>();
  const add = (units: Unit[]) => units.forEach((u) => weights.set(u, (weights.get(u) ?? 0) + 1));
  for (const m of mistakes(state)) {
    const categories = issueCategories(m.exercise.id, state);
    if (categories) {
      const units = categories.filter((c) => !UNWEIGHTED.has(c)).flatMap((c) => unitsForArea(c));
      add(units.filter((u, i) => units.indexOf(u) === i));
    } else if (!(m.exercise.kind === 'proofread' && UNWEIGHTED.has(m.exercise.item.area ?? ''))) add(m.units);
  }
  return weights;
}

/** Units to probe: ones the learner says they've touched on but hasn't reached, then the ones coming up next. */
function probeUnits(state: LearnerState): Unit[] {
  const claimed = (pathState(state).claimed ?? []).map((id) => unitById(id)).filter((u): u is Unit => !!u);
  const current = currentUnit(state);
  return [...claimed, ...(current ? [current] : []), ...alternatives(state)].filter(
    (u, i, list) => !isReached(u, state) && list.indexOf(u) === i,
  );
}

/** Exercises from a unit, from any reading (read or not) and from Proofread. */
function probeFor(unit: Unit): Exercise[] {
  const out: Exercise[] = [];
  for (const text of texts) {
    for (const target of text.targets) {
      if (unitsForTarget(target).includes(unit)) out.push({ kind: 'recall', id: `t:${text.id}:${target.id}`, text, target });
    }
  }
  for (const seed of proofreadSeeds) {
    const id = `p:${seed.id}`;
    if (unitsForArea(seed.area).includes(unit)) out.push({ kind: 'proofread', id, item: { ...seed, id } });
  }
  return out;
}

/** Exercises from a unit that aren't mistakes: words and forms from finished readings, and Proofread sentences. */
function practiceFor(unit: Unit, state: LearnerState): Exercise[] {
  const out: Exercise[] = [];
  for (const text of texts) {
    if (state.lessons[text.id]?.stage !== 'done') continue;
    for (const target of text.targets) {
      if (unitsForTarget(target).includes(unit)) out.push({ kind: 'recall', id: `t:${text.id}:${target.id}`, text, target });
    }
  }
  for (const seed of proofreadSeeds) {
    const id = `p:${seed.id}`;
    if (unitsForArea(seed.area).includes(unit)) out.push({ kind: 'proofread', id, item: { ...seed, id } });
  }
  return out;
}

/**
 * Up to `size` exercises: every due mistake first (most in need first), then
 * practice from the units the learner has made errors in and units they've
 * reached (Back to Basics), with more turns for the units with more errors.
 */
export function squeezeRound(state: LearnerState, size = 8, now = Date.now()): RoundItem[] {
  // Room for a look ahead, unless there are more mistakes due than that leaves.
  const probes: RoundItem[] = [];
  const probeUsed = new Set<string>();
  for (const unit of probeUnits(state)) {
    if (probes.length >= PROBES) break;
    const next = probeFor(unit).find((e) => !probeUsed.has(e.id));
    if (next) {
      probeUsed.add(next.id);
      probes.push({ exercise: next, unit, probe: true });
    }
  }
  const due = dueMistakes(state, now);
  const keep = Math.max(0, Math.min(probes.length, size - due.length));
  const main = size - keep;
  const round: RoundItem[] = due
    .slice(0, main)
    .map((m) => ({ exercise: m.exercise, mistake: m, unit: m.units[0] }));
  const used = new Set(round.map((r) => r.exercise.id));
  const all = mistakes(state);
  // Waiting mistakes aren't due yet: keep them out of practice too.
  for (const m of all) if (!m.retired) used.add(m.exercise.id);

  // Practice leans toward the units with the most errors so far: a learner
  // whose errors are half gender gets about half gender practice.
  const weights = errorWeights(state);
  const units = [
    ...round.flatMap((r) => r.mistake?.units ?? []),
    ...[...weights.keys()].sort((a, b) => weights.get(b)! - weights.get(a)!),
    ...curriculum.units.filter((u) => isReached(u, state)),
  ].filter((u, i, list) => list.indexOf(u) === i);

  for (const id of probeUsed) used.add(id);
  const pools = units
    .map((unit) => ({ unit, weight: 1 + (weights.get(unit) ?? 0), credit: 0, items: practiceFor(unit, state).filter((e) => !used.has(e.id)) }))
    .filter((p) => p.items.length);
  // Smooth weighted turns: each unit gets turns in proportion to its weight,
  // spread through the round rather than bunched together.
  while (round.length < main && pools.some((p) => p.items.length)) {
    const open = pools.filter((p) => p.items.length);
    const total = open.reduce((sum, p) => sum + p.weight, 0);
    for (const p of open) p.credit += p.weight;
    const pick = open.reduce((best, p) => (p.credit > best.credit ? p : best));
    pick.credit -= total;
    const next = pick.items.shift()!;
    if (used.has(next.id)) continue;
    used.add(next.id);
    round.push({ exercise: next, unit: pick.unit });
  }
  // The look ahead goes in the middle and at the end, not first.
  const extra = probes.slice(0, size - round.length);
  if (extra[0]) round.splice(Math.ceil(round.length / 2), 0, extra[0]);
  if (extra[1]) round.push(extra[1]);
  return round;
}

/** "today", "tomorrow", "in 3 days", "on 4 Dec" */
export function whenLabel(at: number, now = Date.now()): string {
  const days = Math.ceil((at - now) / DAY);
  if (days <= 0) return 'now';
  if (days === 1) return 'tomorrow';
  if (days <= 7) return `in ${days} days`;
  return `on ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

export { targetLabel };
