import { texts } from '../content/texts';
import { language } from '../languages';
import type { LearnerState, ReadingCheck, Target, Text } from '../types';
import type { TargetGrade } from './gradeTarget';
import { targetAnswer, targetLabel } from './gradeTarget';
import { slipCategory } from './grade';
import { textTerms, wordStatus } from './textWords';

/**
 * What to work on next, from the mistakes in one lesson: at most three areas,
 * the most frequent first, each with a link to an exercise that practices it.
 */

/** An area to work on, from the language's focus.areas ("tense", "gender"…). */
export type FocusArea = string;

const { areas: FOCUS_TEXT, fromCategory: FROM_CATEGORY, practice: PRACTICE } = language.focus;

/** The focus area for an issue category or a Proofread area. */
export function areaFor(category: string | undefined): FocusArea | undefined {
  return category ? FROM_CATEGORY[category] : undefined;
}

/** A link to practice an area, or null. */
export function practiceLink(area: FocusArea): string | null {
  const p = PRACTICE[area];
  if (!p) return null;
  if (p.proofread) return '/exercises/proofread';
  const q = new URLSearchParams();
  if (p.topic) q.set('topic', p.topic);
  if (p.addon) q.set('addon', p.addon);
  return `/exercises/write?${q}`;
}

/** Collects mistakes into focus areas: the most frequent first, at most `limit`. */
export function focusCollector() {
  const found = new Map<FocusArea, Focus>();
  return {
    add(area: FocusArea, example?: { wrong: string; right: string }) {
      const f = found.get(area) ?? { area, ...FOCUS_TEXT[area], examples: [], count: 0 };
      f.count++;
      if (example && f.examples.length < 2 && !f.examples.some((e) => e.right === example.right)) f.examples.push(example);
      found.set(area, f);
    },
    top(limit = 3): Focus[] {
      return [...found.values()].sort((a, b) => b.count - a.count).slice(0, limit);
    },
  };
}

export interface Focus {
  area: FocusArea;
  title: string;
  body: string;
  /** Up to two examples, "wrong → right"; wrong is empty for a blank answer */
  examples: { wrong: string; right: string }[];
  count: number;
}

export function focusAreas(
  checks: { check: ReadingCheck | undefined; model: string }[],
  words: { target: Target; grade: TargetGrade; typed: string }[],
  limit = 3,
): Focus[] {
  const found = new Map<FocusArea, Focus>();
  const add = (area: FocusArea, example?: { wrong: string; right: string }) => {
    const f = found.get(area) ?? { area, ...FOCUS_TEXT[area], examples: [], count: 0 };
    f.count++;
    if (example && f.examples.length < 2 && !f.examples.some((e) => e.right === example.right)) f.examples.push(example);
    found.set(area, f);
  };

  for (const { check: c, model } of checks) {
    if (!c) continue;
    for (const issue of c.issues) {
      const area = FROM_CATEGORY[issue.category];
      if (area) add(area, issue.right ? { wrong: issue.wrong, right: issue.right } : undefined);
    }
    if (c.meaning !== 'correct') add('meaning', { wrong: c.answer, right: model });
  }

  for (const { target, grade, typed } of words) {
    const right = targetAnswer(target);
    const example = { wrong: typed, right };
    switch (grade.verdict) {
      case 'correct':
        break;
      case 'accent':
        add('accent', example);
        break;
      case 'spelling':
        add(areaFor(slipCategory(grade)) ?? 'spelling', example);
        break;
      case 'typo':
        // A slip of the fingers, not something to study.
        break;
      case 'form':
        add(areaFor(target.area) ?? (grade.usedPerson ? 'person' : 'tense'), example);
        break;
      case 'incorrect':
        add(target.kind === 'form' ? 'verbs' : 'vocabulary', { wrong: typed, right: target.kind === 'form' ? `${targetLabel(target)}: ${right}` : right });
        break;
    }
  }

  return [...found.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

/** A reading not finished yet with the most words this learner hasn't seen. */
export function recommendText(state: LearnerState, current: Text): { text: Text; newWords: number } | null {
  const options = texts
    .filter((t) => t.id !== current.id && state.lessons[t.id]?.stage !== 'done')
    .map((t) => ({ text: t, newWords: textTerms(t).filter((u) => wordStatus(state, u.key, u.sense) === 'new').length }))
    .filter((o) => o.newWords > 0)
    .sort((a, b) => b.newWords - a.newWords);
  return options[0] ?? null;
}
