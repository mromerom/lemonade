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
import { groupKeyOf } from './wordBank';
import { DEFAULT_SETTINGS, settingsOf } from './settings';

/**
 * Spaced review: the learner's mistakes come back in The Squeeze a few days
 * after they were made, even the ones fixed on a second try, until they've
 * been right twice in a row there. The Squeeze is a stack: the newest
 * mistakes come first. Mistakes from units the learner hasn't worked on for
 * a month move to Limoncello Shots, a queue: the oldest come first.
 */

const DAY = 24 * 60 * 60 * 1000;
/** First return after the mistake, and after getting it wrong again */
export const FIRST_GAP = 3 * DAY;
/** After getting it right once */
export const SECOND_GAP = 7 * DAY;
/** Right this many times in a row: it has stuck, and stops coming back */
const RETIRE_AFTER = 2;
/** Right after waiting this long past its date: it has stuck already */
const RETIRE_OVERDUE = 14 * DAY;
/** A unit not worked on for this long: its mistakes move to Limoncello Shots */
const FERMENTED = 30 * DAY;
/** The Squeeze leans toward mistakes and readings from this recently */
const RECENT = 14 * DAY;

/** Where a mistake comes back: The Squeeze (newest first) or Limoncello Shots (oldest first). */
export type MistakePlace = 'squeeze' | 'limoncello';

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
  place: MistakePlace;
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
  if (exercise.id.startsWith('c:')) return [unitById(exercise.id.split(':')[1])].filter((u): u is Unit => !!u);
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
 *   c:<unit>:<n>:<m>      a question missed in a unit check (attempt n, miss m), to fix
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
  if (kind === 'c') {
    const [, unit, n, m] = id.split(':');
    const miss = state.unitChecks?.[unit]?.attempts[Number(n)]?.misses[Number(m)];
    if (!miss) return undefined;
    return {
      kind: 'proofread',
      id,
      item: { id, sentence: miss.sentence, fixes: miss.fixes, note: miss.note, area: miss.area, mine: { from: 'your unit check' } },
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
  for (const [unit, checks] of Object.entries(state.unitChecks ?? {})) {
    checks.attempts.forEach((a, n) =>
      a.misses.forEach((_, m) => out.push({ id: `c:${unit}:${n}:${m}`, at: a.at, fixed: false, from: 'a unit check' })),
    );
  }
  for (const [id, at] of Object.entries(state.review?.extra ?? {})) {
    if (!out.some((f) => f.id === id)) out.push({ id, at, fixed: false, from: id.startsWith('v:') ? 'Vocabulary' : 'The Squeeze' });
  }
  return out;
}

/**
 * When a mistake comes back next, from its attempts in review: 3 days after
 * the mistake or a wrong answer, 7 after a right one. Two right in a row
 * retire it, and so does one right answer given 2 weeks or more after it
 * was due: remembered after that long, it has stuck.
 */
function schedule(at: number, attempts: ReviewAttempt[]): { dueAt: number; retired: boolean } {
  let dueAt = at + FIRST_GAP;
  let streak = 0;
  for (const a of attempts) {
    if (!a.correct) {
      streak = 0;
      dueAt = a.at + FIRST_GAP;
      continue;
    }
    streak++;
    if (streak >= RETIRE_AFTER || a.at - dueAt >= RETIRE_OVERDUE) return { dueAt: Infinity, retired: true };
    dueAt = a.at + SECOND_GAP;
  }
  return { dueAt, retired: false };
}

/** When the learner last worked on a unit: an answer tied to it, or a reading with its words or forms. */
function unitLastSeen(unit: Unit, state: LearnerState): number {
  const readings = texts
    .filter((t) => t.targets.some((target) => unitsForTarget(target).includes(unit)))
    .map((t) => state.lessons[t.id]?.completedAt ?? 0);
  return Math.max(state.review?.unitAnswers?.[unit.id]?.lastAt ?? 0, ...readings);
}

/**
 * A mistake ferments once nothing has touched it for a month: none of its
 * units worked on, and (for a mistake without a unit) no review of it.
 */
function placeOf(at: number, attempts: ReviewAttempt[], units: Unit[], state: LearnerState, now: number): MistakePlace {
  const lastTouched = Math.max(at, ...attempts.map((a) => a.at), ...units.map((u) => unitLastSeen(u, state)));
  return now - lastTouched >= FERMENTED ? 'limoncello' : 'squeeze';
}

/**
 * The word a mistake is about, if it's about one ("aeropuerto"): a word
 * missed in a reading and again in a vocabulary assessment is one mistake.
 */
function wordOf(exercise: Exercise): string | undefined {
  if (exercise.kind === 'word') return exercise.word.key;
  if (exercise.kind === 'recall' && exercise.target.kind === 'meaning') return groupKeyOf(exercise.target.word);
  return undefined;
}

function labelFor(exercise: Exercise): string {
  if (exercise.kind === 'recall') {
    const t = exercise.target;
    return t.kind === 'meaning' ? `The word *${t.word}*` : `The form of *${t.verb}* for *${t.person}*`;
  }
  if (exercise.kind === 'word') return `The word *${spanishOf(exercise.word)}*`;
  return exercise.item.mine ? `A sentence of yours: *${exercise.item.sentence}*` : `*${exercise.item.sentence}*`;
}

/** All the learner's mistakes, with when and where each comes back. */
export function mistakes(state: LearnerState, now = Date.now()): Mistake[] {
  const out: Mistake[] = [];
  const words = new Set<string>();
  // Oldest first, so of two mistakes on the same word the first one made is kept.
  for (const f of found(state).sort((a, b) => a.at - b.at)) {
    const exercise = exerciseById(f.id, state);
    if (!exercise) continue;
    const word = wordOf(exercise);
    if (word && words.has(word)) continue;
    if (word) words.add(word);
    const attempts = state.review?.log[f.id] ?? [];
    const units = unitsFor(exercise);
    const timing = schedule(f.at, attempts);
    // Completing a unit settles its mistakes: cleared, or sent to Limoncello
    // Shots (until a wrong answer there makes one fresh again).
    const settled = state.review?.settled?.[f.id];
    const wrongSince = settled && attempts.some((a) => a.at > settled.at && !a.correct);
    out.push({
      exercise,
      at: f.at,
      fixed: f.fixed,
      from: f.from,
      label: labelFor(exercise),
      units,
      attempts,
      ...(settled?.how === 'clear' ? { dueAt: Infinity, retired: true } : timing),
      place: settled?.how === 'limoncello' && !wrongSince ? 'limoncello' : placeOf(f.at, attempts, units, state, now),
    });
  }
  return out;
}

/** Mistakes due in The Squeeze, as a stack: the most recent first. */
export function dueMistakes(state: LearnerState, now = Date.now()): Mistake[] {
  return mistakes(state, now)
    .filter((m) => !m.retired && m.place === 'squeeze' && m.dueAt <= now)
    .sort((a, b) => b.at - a.at);
}

/** Mistakes in The Squeeze waiting for their next turn, soonest first. */
export function waitingMistakes(state: LearnerState, now = Date.now()): Mistake[] {
  return mistakes(state, now)
    .filter((m) => !m.retired && m.place === 'squeeze' && m.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

/**
 * Limoncello Shots, as a queue: the oldest mistakes first. Right there, a
 * mistake retires (remembered long after it was due); wrong, it's fresh
 * again and goes back to The Squeeze.
 */
export function limoncelloMistakes(state: LearnerState, now = Date.now()): Mistake[] {
  return mistakes(state, now)
    .filter((m) => !m.retired && m.place === 'limoncello')
    .sort((a, b) => a.at - b.at);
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

/** Mistakes per run of Limoncello Shots */
export const SHOTS = 3;

/** A run of Limoncello Shots: the oldest mistakes, a few at a time. */
export function limoncelloRound(state: LearnerState, now = Date.now()): RoundItem[] {
  return limoncelloMistakes(state, now)
    .slice(0, SHOTS)
    .map((m) => ({ exercise: m.exercise, mistake: m, unit: m.units[0] }));
}

/** Probe items per round */
const PROBES = 2;

/** Typos aren't something to practice: they don't steer what The Squeeze asks. */
const UNWEIGHTED = new Set(['spelling', 'accent']);

/** Every error category in the learner's own answers (a translation or a reading answer), not just the first. */
export function issueCategories(id: string, state: LearnerState): string[] | undefined {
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

/**
 * Exercises from a unit that aren't mistakes: words and forms from finished
 * readings, the most recently read first (the last two weeks lead), then
 * Proofread sentences.
 */
function practiceFor(unit: Unit, state: LearnerState, now: number): Exercise[] {
  const out: Exercise[] = [];
  const readAt = (t: Text) => state.lessons[t.id]?.completedAt ?? 0;
  const read = texts.filter((t) => state.lessons[t.id]?.stage === 'done').sort((a, b) => readAt(b) - readAt(a));
  const recentFirst = [...read.filter((t) => now - readAt(t) < RECENT), ...read.filter((t) => now - readAt(t) >= RECENT)];
  for (const text of recentFirst) {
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
 * A round of the learner's chosen length (Settings): due mistakes first, the
 * most recent first, then practice from the units the learner has made
 * errors in and units they've reached (Back to Basics), with more turns for
 * the units with more errors. "Everything due" is every due mistake, plus
 * the look ahead, with a normal round's practice if few are due.
 */
export function squeezeRound(state: LearnerState, now = Date.now()): RoundItem[] {
  const chosen = settingsOf(state).squeezeRound;
  const size = chosen === 'all' ? Math.max(DEFAULT_SETTINGS.squeezeRound as number, dueMistakes(state, now).length + PROBES) : chosen;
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
    .map((unit) => ({ unit, weight: 1 + (weights.get(unit) ?? 0), credit: 0, items: practiceFor(unit, state, now).filter((e) => !used.has(e.id)) }))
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
