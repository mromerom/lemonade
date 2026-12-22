import { addonById, topicById } from './writing';
import { curriculum, LEVELS, type Level, type Practice, type Unit } from '../content/curriculum';
export { LEVELS };
import { proofreadSeeds } from '../content/exercises';
import { texts } from '../data/texts';
import type { LearnerState, PathState, Placement, Text } from '../types';
import { settingsOf } from './settings';

export interface PracticeItem {
  practice: Practice;
  label: string;
  /** "Reading · A2", "Writing", "Proofread" */
  kind: string;
  to: string;
  done: boolean;
  /** Readings: the text */
  text?: Text;
}

/**
 * The demo learner's checkpoints: the A1 units, so the path shows progress in
 * the demo. Placeholder until the mastery assessment exists.
 */
export const DEMO_CHECKPOINTS = curriculum.units.filter((u) => u.level === 'A1').map((u) => u.id);

export function pathState(state: LearnerState): PathState {
  return state.path ?? { topics: [] };
}

export function checkpoints(state: LearnerState): Set<string> {
  return new Set(pathState(state).checkpoints ?? DEMO_CHECKPOINTS);
}

export function isReached(unit: Unit, state: LearnerState): boolean {
  return checkpoints(state).has(unit.id);
}

const AREA_LABEL: Record<string, string> = {
  gender: 'gender',
  agreement: 'agreement',
  number: 'singular and plural',
  person: 'the right person',
  tense: 'tenses',
  'ser-estar': '*ser* and *estar*',
  accent: 'accents',
  spelling: 'spelling',
  'missing-word': 'missing words',
  preposition: 'prepositions',
};

function practiceItem(p: Practice, state: LearnerState): PracticeItem | null {
  if (p.kind === 'reading') {
    const text = texts.find((t) => t.id === p.textId);
    if (!text) return null;
    return {
      practice: p,
      label: text.title,
      kind: `Reading · ${text.level}`,
      to: `/read/${text.id}`,
      done: state.lessons[text.id]?.stage === 'done',
      text,
    };
  }
  if (p.kind === 'writing') {
    const sets = (state.writing?.sets ?? []).filter((s) => s.stage === 'done');
    const q = new URLSearchParams();
    if (p.topic) q.set('topic', p.topic);
    if (p.addon) q.set('addon', p.addon);
    const title = p.topic ? topicById(p.topic)?.title : addonById(p.addon ?? '')?.title;
    return {
      practice: p,
      label: title ?? 'Write and translate',
      kind: p.addon ? 'Writing add-on' : 'Writing',
      to: `/exercises/write?${q}`,
      done: sets.some((s) => (p.topic ? s.topic === p.topic : s.addon === p.addon)),
    };
  }
  const resolved = new Set(state.proofread?.resolved ?? []);
  const seeds = proofreadSeeds.filter((s) => s.area === p.area);
  return {
    practice: p,
    label: `Proofread: ${AREA_LABEL[p.area] ?? p.area}`,
    kind: 'Proofread',
    to: '/exercises/proofread',
    done: seeds.length > 0 && seeds.some((s) => resolved.has(s.id)),
  };
}

/**
 * A unit's practice, in the order to suggest it: readings in the learner's
 * topics first, then readings closest to the unit's level, then exercises.
 */
export function unitPractice(unit: Unit, state: LearnerState): PracticeItem[] {
  const { topics } = pathState(state);
  const items = unit.practice.map((p) => practiceItem(p, state)).filter((x): x is PracticeItem => !!x);
  const rank = (i: PracticeItem) => {
    if (!i.text) return 100;
    const chosen = topics.includes(i.text.topic) ? 0 : 10;
    const gap = Math.abs(LEVELS.indexOf(i.text.level as Level) - LEVELS.indexOf(unit.level));
    return chosen + gap;
  };
  return items.map((item, i) => ({ item, i })).sort((a, b) => rank(a.item) - rank(b.item) || a.i - b.i).map((x) => x.item);
}

// ---------- Starting point and the recommended order ----------

/**
 * The tense ladder: where the learner says they are, in terms of what they can
 * talk about. Tenses are the hardest part of Spanish for English speakers, so
 * they make a recognisable yardstick. Each rung opens a range of units under
 * the recommended order, and counts the units below it as reached (a
 * placeholder until the mastery assessment exists).
 */
export const PLACEMENTS: {
  id: Placement;
  label: string;
  /** The tenses behind the rung, with *Spanish* marked */
  tenses: string;
  reached: (u: Unit) => boolean;
  opens: (u: Unit) => boolean;
}[] = [
  {
    id: 'none',
    label: 'I can’t say much',
    tenses: 'Start from the beginning.',
    reached: () => false,
    opens: (u) => u.level === 'A1',
  },
  {
    id: 'present',
    label: 'I can talk about what I do in the moment',
    tenses: 'The present tense.',
    reached: (u) => u.level === 'A1',
    opens: (u) => u.level === 'A1' || u.level === 'A2',
  },
  {
    id: 'past',
    label: 'I can talk about what I did and what I’m going to do',
    tenses: 'The *indefinido* and *ir a* + infinitive.',
    reached: (u) => u.level === 'A1' || ['a2-future-ir', 'a2-preterite'].includes(u.id),
    opens: (u) => u.level !== 'B1' || EARLY_B1.includes(u.id),
  },
  {
    id: 'story',
    label: 'I can talk about what I used to do, what I did, and what I’ve done',
    tenses: 'The *imperfecto*, the *indefinido* and the *pretérito perfecto*, and when to use each.',
    reached: (u) => u.level === 'A1' || u.level === 'A2',
    opens: () => true,
  },
];

/**
 * The first part of B1. The Plan Curricular doesn't order units within a
 * level, so this split is ours: connectors and the future come before the
 * subjunctive, which needs complex sentences (Collentine, 1995).
 */
const EARLY_B1 = ['b1-connectors', 'b1-future-conditional'];

export function placementOf(state: LearnerState) {
  return PLACEMENTS.find((p) => p.id === pathState(state).placement);
}

/** Shown whatever the order says: a sticking point at every level. */
export const ALWAYS_OPEN = ['a1-serestar'];
/** Answers needed, all tied to the unit, before a score can keep it open */
export const EARN_MIN_ANSWERS = 10;
export const EARN_SHARE = 0.7;

export function unitScore(unit: Unit, state: LearnerState): { correct: number; total: number } {
  return state.review?.unitAnswers?.[unit.id] ?? { correct: 0, total: 0 };
}

/** Scored 70% or more over at least 10 answers tied to the unit: it stays open when the order is back on. */
export function isEarned(unit: Unit, state: LearnerState): boolean {
  const { correct, total } = unitScore(unit, state);
  return total >= EARN_MIN_ANSWERS && correct / total >= EARN_SHARE;
}

export type Visibility = 'open' | 'claimed' | 'earned' | 'unlocked' | 'always' | 'hidden';

/** Passed the unit's unlock assessment: open for good, like a 70% score. */
const passedUnlock = (unit: Unit, state: LearnerState) => !!state.unitChecks?.[unit.id]?.openedAt;

/** Why a unit is shown (or not) under the recommended order. */
export function orderVisibility(unit: Unit, state: LearnerState): Visibility {
  const path = pathState(state);
  if (isReached(unit, state)) return 'open';
  if (ALWAYS_OPEN.includes(unit.id)) return 'always';
  if (path.claimed?.includes(unit.id)) return 'claimed';
  if (isEarned(unit, state)) return 'earned';
  if (passedUnlock(unit, state)) return 'unlocked';
  if (placementOf(state)?.opens(unit)) return 'open';
  // A unit opens once the units it builds on are done: completed (or claimed), or,
  // if the learner chose it in Settings, opened by a 70% score or the unlock assessment.
  const { earnedOpensNext } = settingsOf(state);
  const done = (id: string) => {
    const u = curriculum.units.find((x) => x.id === id);
    return (
      !u ||
      isReached(u, state) ||
      !!path.claimed?.includes(id) ||
      (earnedOpensNext && (isEarned(u, state) || passedUnlock(u, state)))
    );
  };
  return unit.requires.every(done) ? 'open' : 'hidden';
}

/** Shown on the page: everything when unlocked, otherwise what the recommended order allows. */
export function isVisible(unit: Unit, state: LearnerState): boolean {
  return !settingsOf(state).recommendedOrder || orderVisibility(unit, state) !== 'hidden';
}

/** Lessons done in a unit, out of all its lessons. */
export function unitProgress(unit: Unit, state: LearnerState): { done: number; total: number } {
  const items = unitPractice(unit, state);
  return { done: items.filter((i) => i.done).length, total: items.length };
}

/** The unit being worked on: the one the learner chose, or the first without its checkpoint. */
export function currentUnit(state: LearnerState): Unit | undefined {
  const chosen = curriculum.units.find((u) => u.id === pathState(state).current);
  if (chosen && !isReached(chosen, state) && isVisible(chosen, state)) return chosen;
  return curriculum.units.find((u) => !isReached(u, state) && isVisible(u, state));
}

function ready(unit: Unit, state: LearnerState): boolean {
  return unit.requires.every((id) => checkpoints(state).has(id));
}

/** Other units that could come next: unreached, with their prerequisites reached, in path order. */
export function alternatives(state: LearnerState, limit = 2): Unit[] {
  const current = currentUnit(state);
  return curriculum.units
    .filter((u) => u !== current && !isReached(u, state) && isVisible(u, state) && ready(u, state))
    .slice(0, limit);
}

/** The next lesson to do in a unit. */
export function nextLesson(unit: Unit, state: LearnerState): PracticeItem | undefined {
  const items = unitPractice(unit, state);
  return items.find((i) => !i.done) ?? items[0];
}

/**
 * Where to go to review a unit: a reading on it you haven't done yet (your
 * topics first), else one to read again, else one of its exercises.
 */
export function reviewLesson(unit: Unit, state: LearnerState): PracticeItem | undefined {
  const items = unitPractice(unit, state);
  const readings = items.filter((i) => i.text);
  const fresh = readings.find((i) => !i.done);
  if (fresh) return fresh;
  if (readings[0]) return { ...readings[0], to: `${readings[0].to}?view=text` };
  return items[0];
}

/** Units with their checkpoint reached, for Back to Basics. */
export function reachedUnits(state: LearnerState): Unit[] {
  return curriculum.units.filter((u) => isReached(u, state));
}

/** Readings grouped by topic, the learner's topics first; versions by level. */
export function readingsByTopic(state: LearnerState) {
  const { topics } = pathState(state);
  return curriculum.topics
    .map((topic) => ({
      topic,
      chosen: topics.includes(topic.id),
      texts: texts
        .filter((t) => t.topic === topic.id)
        .sort((a, b) => LEVELS.indexOf(a.level as Level) - LEVELS.indexOf(b.level as Level)),
    }))
    .filter((g) => g.texts.length)
    .sort((a, b) => Number(b.chosen) - Number(a.chosen));
}

/** The units a reading is practice for. */
export function unitsForText(textId: string): Unit[] {
  return curriculum.units.filter((u) => u.practice.some((p) => p.kind === 'reading' && p.textId === textId));
}
