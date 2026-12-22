import { ISSUE_CATEGORIES, type IssueCategory, type LearnerState } from '../types';
import { gradeTarget } from './gradeTarget';
import { issueCategories, mistakes, type Mistake, type RoundItem } from './review';

/**
 * The Sour Sip: retry mistakes now, without waiting for The Squeeze. The
 * learner picks which: by error type, by exercise, or the last exercise.
 * Retrying never changes when a mistake comes back in The Squeeze.
 */

/** Learner-facing names for the error types. */
export const CATEGORY_LABEL: Record<IssueCategory, string> = {
  person: 'Person (who does it)',
  tense: 'Tenses',
  'ser/estar': '*Ser* and *estar*',
  gender: 'Gender',
  number: 'Singular and plural',
  agreement: 'Agreement',
  spelling: 'Spelling',
  accent: 'Accents',
  preposition: 'Prepositions',
  'word choice': 'Word choice',
  'word order': 'Word order',
  'missing word': 'Missing words',
  meaning: 'Meaning',
  other: 'Other',
};

/** Proofread areas, as error types. */
const AREA_CATEGORY: Record<string, IssueCategory> = { 'ser-estar': 'ser/estar', 'missing-word': 'missing word' };

function asCategory(area: string | undefined): IssueCategory {
  const c = AREA_CATEGORY[area ?? ''] ?? area;
  return (ISSUE_CATEGORIES as readonly string[]).includes(c ?? '') ? (c as IssueCategory) : 'other';
}

/**
 * What a mistake was about. Translations and reading answers list every
 * error they had; a Proofread sentence has its area; a reading's word or
 * verb form is judged from what the learner typed.
 */
export function mistakeCategories(m: Mistake, state: LearnerState): IssueCategory[] {
  const listed = issueCategories(m.exercise.id, state);
  if (listed) return [...new Set(listed.map(asCategory))];
  const e = m.exercise;
  if (e.kind === 'proofread') return [asCategory(e.item.area)];
  if (e.kind === 'word') return ['meaning'];
  if (e.target.kind === 'meaning') return ['meaning'];
  const typed = e.text ? (state.lessons[e.text.id]?.postAnswers[e.target.id] ?? '') : '';
  const g = gradeTarget(e.target, typed);
  if (g.usedPerson) return ['person'];
  if (g.verdict === 'accent') return ['accent'];
  if (g.verdict === 'spelling' || g.verdict === 'typo') return ['spelling'];
  return ['tense'];
}

export type ExerciseType = 'reading' | 'writing' | 'proofread' | 'vocabulary';

export const EXERCISE_LABEL: Record<ExerciseType, string> = {
  reading: 'Readings',
  writing: 'Write and translate',
  proofread: 'Proofread',
  vocabulary: 'Vocabulary',
};

/** Which exercise a mistake was made in, from its id (see exerciseById). */
export function exerciseTypeOf(m: Mistake): ExerciseType {
  const kind = m.exercise.id.split(':')[0];
  if (kind === 'w') return 'writing';
  if (kind === 'p') return 'proofread';
  if (kind === 'v') return 'vocabulary';
  return 'reading';
}

/** Mistakes from the same exercise are made within this long of each other. */
const SAME_SITTING = 60 * 60 * 1000;

/** What the learner can retry, and how to pick. */
export type SipChoice =
  | { by: 'category'; category: IssueCategory }
  | { by: 'exercise'; type: ExerciseType }
  | { by: 'recent' };

/** Every mistake not retired yet, wherever it's waiting (The Squeeze or Limoncello Shots). */
function open(state: LearnerState): Mistake[] {
  return mistakes(state).filter((m) => !m.retired);
}

/** The mistakes from the learner's last exercise: the newest mistake's, from the same sitting. */
function lastExercise(all: Mistake[]): Mistake[] {
  const newest = [...all].sort((a, b) => b.at - a.at)[0];
  return newest ? all.filter((m) => m.from === newest.from && Math.abs(m.at - newest.at) < SAME_SITTING) : [];
}

export function sipMistakes(state: LearnerState, choice: SipChoice): Mistake[] {
  const all = open(state);
  if (choice.by === 'recent') return lastExercise(all);
  if (choice.by === 'exercise') return all.filter((m) => exerciseTypeOf(m) === choice.type);
  return all.filter((m) => mistakeCategories(m, state).includes(choice.category));
}

export interface SipOptions {
  categories: { category: IssueCategory; count: number }[];
  exercises: { type: ExerciseType; count: number }[];
  /** Where the last exercise's mistakes are from, and how many */
  recent?: { from: string; count: number };
}

/** The choices that have mistakes behind them, most mistakes first. */
export function sipOptions(state: LearnerState): SipOptions {
  const all = open(state);
  const categories = new Map<IssueCategory, number>();
  const exercises = new Map<ExerciseType, number>();
  for (const m of all) {
    for (const c of mistakeCategories(m, state)) categories.set(c, (categories.get(c) ?? 0) + 1);
    exercises.set(exerciseTypeOf(m), (exercises.get(exerciseTypeOf(m)) ?? 0) + 1);
  }
  const last = lastExercise(all);
  return {
    categories: [...categories].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
    exercises: [...exercises].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    recent: last.length ? { from: last[0].from, count: last.length } : undefined,
  };
}

/** A run of the chosen mistakes, the most recent first. */
export function sipRound(state: LearnerState, choice: SipChoice): RoundItem[] {
  return sipMistakes(state, choice)
    .sort((a, b) => b.at - a.at)
    .map((m) => ({ exercise: m.exercise, mistake: m, unit: m.units[0] }));
}
