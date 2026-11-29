import { addonById, topicById } from './writing';
import { curriculum, LEVELS, type Level, type Practice, type Unit } from '../content/curriculum';
import { proofreadSeeds } from '../content/exercises';
import { texts } from '../data/texts';
import type { LearnerState, PathState, Text } from '../types';

export type UnitStatus = 'new' | 'started' | 'practised';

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

export function pathState(state: LearnerState): PathState {
  return state.path ?? { topics: [], pinned: [] };
}

const AREA_LABEL: Record<string, string> = {
  gender: 'gender',
  agreement: 'agreement',
  number: 'singular and plural',
  person: 'the right person',
  tense: 'tenses',
  'ser-estar': 'ser and estar',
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

export function unitStatus(unit: Unit, state: LearnerState): UnitStatus {
  const items = unitPractice(unit, state);
  const done = items.filter((i) => i.done).length;
  if (!done) return 'new';
  // Practised: at least two things done (or everything, if there's less).
  return done >= Math.min(2, items.length) ? 'practised' : 'started';
}

/** Units before the learner's starting level are optional review. */
export function isBelowStart(unit: Unit, state: LearnerState): boolean {
  const start = pathState(state).start;
  return !!start && LEVELS.indexOf(unit.level) < LEVELS.indexOf(start);
}

function ready(unit: Unit, state: LearnerState): boolean {
  return unit.requires.every((id) => {
    const req = curriculum.units.find((u) => u.id === id);
    return !req || isBelowStart(req, state) || unitStatus(req, state) !== 'new';
  });
}

export interface Suggestion {
  unit: Unit;
  status: UnitStatus;
  /** The next thing to do in it */
  next?: PracticeItem;
  pinned: boolean;
}

/**
 * Up to `limit` units to work on next: the learner's pinned units first, then
 * the earliest unfinished units whose prerequisites have been started.
 */
export function suggestions(state: LearnerState, limit = 3): Suggestion[] {
  const { pinned } = pathState(state);
  const open = curriculum.units.filter((u) => !isBelowStart(u, state) && unitStatus(u, state) !== 'practised');
  const pinnedUnits = pinned
    .map((id) => curriculum.units.find((u) => u.id === id))
    .filter((u): u is Unit => !!u && unitStatus(u, state) !== 'practised');
  // Started units before new ones, so work in progress isn't forgotten.
  const rest = open
    .filter((u) => !pinned.includes(u.id) && ready(u, state))
    .sort((a, b) => Number(unitStatus(b, state) === 'started') - Number(unitStatus(a, state) === 'started'));
  return [...pinnedUnits, ...rest].slice(0, limit).map((unit) => {
    const items = unitPractice(unit, state);
    return {
      unit,
      status: unitStatus(unit, state),
      next: items.find((i) => !i.done) ?? items[0],
      pinned: pinned.includes(unit.id),
    };
  });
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
