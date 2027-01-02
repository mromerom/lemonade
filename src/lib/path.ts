import { addons, topics, type WritingAddon, type WritingTopic } from '../content/exercises';
import { addonById, topicById } from './writing';
import { curriculum, LEVELS, type Level, type Practice, type Unit } from '../content/curriculum';
export { LEVELS };

/** The tabs of a unit's page. */
export type UnitTab = 'about' | 'practice' | 'check';

/** A unit's page, on a tab or on the tab that suits where the learner is. */
/** What a link to a unit can tell the page: `stepped` when it came from the card's arrows, which keep the scroll where it is. */
export interface UnitNavState {
  stepped?: boolean;
}

export const unitPath = (id: string, tab?: UnitTab) => `/curriculum/unit/${id}${tab ? `?tab=${tab}` : ''}`;
import { proofreadSeeds } from '../content/exercises';
import { texts } from '../content/texts';
import type { LearnerState, PathState, Text } from '../types';
import { settingsOf } from './settings';
import { language } from '../languages';

export interface PracticeItem {
  practice: Practice;
  label: string;
  /** "Reading · A2", "Writing", "Proofread" */
  kind: string;
  to: string;
  done: boolean;
  /** Readings: begun but not finished */
  started?: boolean;
  /** Exercises: a line on what it is, Mixed text */
  about?: string;
  /** Readings: the text */
  text?: Text;
}

/**
 * The example learner's checkpoints (testing tools): the A1 units, so the path
 * shows progress. Learners saved before there was no demo learner have these
 * too, as they were shown them (store/migrate.ts).
 */
export const DEMO_CHECKPOINTS = language.curriculum.demoCheckpoints(curriculum.units);

export function pathState(state: LearnerState): PathState {
  return state.path ?? {};
}

export function checkpoints(state: LearnerState): Set<string> {
  return new Set(pathState(state).checkpoints);
}

export function isReached(unit: Unit, state: LearnerState): boolean {
  return checkpoints(state).has(unit.id);
}

const AREA_LABEL = language.curriculum.areaLabel;
const sentenceCase = (s: string) => s[0].toLocaleUpperCase('en') + s.slice(1);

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
      started: !!state.lessons[text.id] && state.lessons[text.id].stage !== 'done',
      text,
    };
  }
  if (p.kind === 'writing') {
    const sets = (state.writing?.sets ?? []).filter((s) => s.stage === 'done');
    const q = new URLSearchParams();
    if (p.topic) q.set('topic', p.topic);
    if (p.addon) q.set('addon', p.addon);
    const topic = p.topic ? topicById(p.topic) : undefined;
    const addon = addonById(p.addon);
    // "Things around you, with gender"; an add-on alone is "Gender".
    const label = topic && addon ? `${topic.title}, with ${addon.title.toLocaleLowerCase('en')}` : (topic ?? addon)?.title;
    return {
      practice: p,
      label: label ?? 'Write and translate',
      about: (topic ?? addon)?.about,
      kind: p.addon && !p.topic ? 'Writing add-on' : 'Writing',
      to: `/exercises/write?${q}`,
      done: sets.some((s) => (!p.topic || s.topic === p.topic) && (!p.addon || s.addon === p.addon)),
    };
  }
  const resolved = new Set(state.proofread?.resolved ?? []);
  const seeds = proofreadSeeds.filter((s) => s.area === p.area);
  return {
    practice: p,
    label: sentenceCase(AREA_LABEL[p.area] ?? p.area),
    kind: 'Proofread',
    about: 'Sentences with mistakes to find and fix.',
    to: '/exercises/proofread',
    done: seeds.length > 0 && seeds.some((s) => resolved.has(s.id)),
  };
}

/**
 * A unit's practice, in the order to suggest it: readings in the learner's
 * topics first, then readings closest to the unit's level, then exercises.
 */
export function unitPractice(unit: Unit, state: LearnerState): PracticeItem[] {
  const items = unit.practice.map((p) => practiceItem(p, state)).filter((x): x is PracticeItem => !!x);
  // Readings at the unit's level first, then the nearest levels; exercises last.
  const rank = (i: PracticeItem) => (i.text ? Math.abs(LEVELS.indexOf(i.text.level as Level) - LEVELS.indexOf(unit.level)) : 100);
  return items.map((item, i) => ({ item, i })).sort((a, b) => rank(a.item) - rank(b.item) || a.i - b.i).map((x) => x.item);
}

// ---------- Starting point and the recommended order ----------

/**
 * The starting-point ladder: where the learner says they are, in terms of
 * what they can talk about. Each rung opens a range of units under the
 * recommended order, and counts the units below it as reached. The rungs are
 * the language's own (curriculum.placements in its pack).
 */
export const PLACEMENTS = language.curriculum.placements;

export function placementOf(state: LearnerState) {
  return PLACEMENTS.find((p) => p.id === pathState(state).placement);
}

/** Shown whatever the order says, such as a sticking point at every level. */
export const ALWAYS_OPEN = language.curriculum.alwaysOpen;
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

export interface UnitProgress {
  /** Readings and exercises together, for a bar */
  done: number;
  total: number;
  /** The same, said by kind: "2 of 2 readings · 0 of 2 exercises done" */
  text: string;
}

/** What's done in a unit, out of its readings and exercises. */
export function unitProgress(unit: Unit, state: LearnerState): UnitProgress {
  const items = unitPractice(unit, state);
  const count = (list: PracticeItem[], noun: string) => `${list.filter((i) => i.done).length} of ${list.length} ${noun}${list.length === 1 ? '' : 's'}`;
  const readings = items.filter((i) => i.text);
  const exercises = items.filter((i) => !i.text);
  const parts = [readings.length && count(readings, 'reading'), exercises.length && count(exercises, 'exercise')].filter(Boolean);
  return { done: items.filter((i) => i.done).length, total: items.length, text: `${parts.join(' · ')} done` };
}

/**
 * The unit being worked towards: the last one worked on from the Curriculum
 * (see focusUnit), unless it's been reached or hidden since; else the first
 * without its checkpoint. Home's next lesson, the ring on the progress bar,
 * the "Current unit" label and The Squeeze's probes of what's coming follow it.
 */
export function currentUnit(state: LearnerState): Unit | undefined {
  const chosen = curriculum.units.find((u) => u.id === pathState(state).current);
  if (chosen && !isReached(chosen, state) && isVisible(chosen, state)) return chosen;
  return curriculum.units.find((u) => !isReached(u, state) && isVisible(u, state));
}

/**
 * The unit the Curriculum page opens on: the last one worked on there (a
 * reading started, one of its exercises, its check taken, recorded by the
 * store's `workOnUnit` and `recordUnitCheck`), even one already reached when
 * it's being reread; else the current unit. Readings opened from elsewhere,
 * and The Squeeze, don't move it.
 */
export function focusUnit(state: LearnerState): Unit | undefined {
  const last = curriculum.units.find((u) => u.id === pathState(state).current);
  return last && isVisible(last, state) ? last : currentUnit(state);
}

/**
 * The writing topics and add-ons to offer. With the recommended order off,
 * all of them. With it on, those no unit practises, and those of the units
 * the learner has reached or is on: a new learner in the Gender unit isn't
 * offered The present or The past yet.
 */
export function writingChoices(state: LearnerState): { topics: WritingTopic[]; addons: WritingAddon[] } {
  const named = curriculum.units.flatMap((u) => u.practice.map((p) => ({ unit: u, p })).filter(({ p }) => p.kind === 'writing'));
  const on = new Set([currentUnit(state), focusUnit(state)]);
  const worked = (unit: Unit) => !settingsOf(state).recommendedOrder || isReached(unit, state) || on.has(unit);
  const open = (key: 'topic' | 'addon', id: string) => {
    const units = named.filter(({ p }) => p.kind === 'writing' && p[key] === id);
    return !units.length || units.some(({ unit }) => worked(unit));
  };
  return { topics: topics.filter((t) => open('topic', t.id)), addons: addons.filter((a) => open('addon', a.id)) };
}

/** The first unit after this one, in path order, still to reach and shown: where passing its check moves the learner. */
export function unitAfter(id: string, state: LearnerState): Unit | undefined {
  const units = curriculum.units;
  return units.slice(units.findIndex((u) => u.id === id) + 1).find((u) => !isReached(u, state) && isVisible(u, state));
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

/** Readings grouped by topic; versions by level. */
export function readingsByTopic() {
  return curriculum.topics
    .map((topic) => ({
      topic,
      texts: texts
        .filter((t) => t.topic === topic.id)
        .sort((a, b) => LEVELS.indexOf(a.level as Level) - LEVELS.indexOf(b.level as Level)),
    }))
    .filter((g) => g.texts.length);
}

/** The units a reading is practice for. */
export function unitsForText(textId: string): Unit[] {
  return curriculum.units.filter((u) => u.practice.some((p) => p.kind === 'reading' && p.textId === textId));
}
