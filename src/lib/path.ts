import { addonById, topicById } from './writing';
import { curriculum, LEVELS, type Level, type Practice, type Unit } from '../content/curriculum';
export { LEVELS };
import { proofreadSeeds } from '../content/exercises';
import { texts } from '../data/texts';
import type { LearnerState, PathState, Text } from '../types';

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

/** Lessons done in a unit, out of all its lessons. */
export function unitProgress(unit: Unit, state: LearnerState): { done: number; total: number } {
  const items = unitPractice(unit, state);
  return { done: items.filter((i) => i.done).length, total: items.length };
}

/** The unit being worked on: the one the learner chose, or the first without its checkpoint. */
export function currentUnit(state: LearnerState): Unit | undefined {
  const chosen = curriculum.units.find((u) => u.id === pathState(state).current);
  if (chosen && !isReached(chosen, state)) return chosen;
  return curriculum.units.find((u) => !isReached(u, state));
}

function ready(unit: Unit, state: LearnerState): boolean {
  return unit.requires.every((id) => checkpoints(state).has(id));
}

/** Other units that could come next: unreached, with their prerequisites reached, in path order. */
export function alternatives(state: LearnerState, limit = 2): Unit[] {
  const current = currentUnit(state);
  return curriculum.units
    .filter((u) => u !== current && !isReached(u, state) && ready(u, state))
    .slice(0, limit);
}

/** The next lesson to do in a unit. */
export function nextLesson(unit: Unit, state: LearnerState): PracticeItem | undefined {
  const items = unitPractice(unit, state);
  return items.find((i) => !i.done) ?? items[0];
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
