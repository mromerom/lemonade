import { language } from '../languages';
import type { AnswerIssue } from '../types';
import { lower } from './locale';

/** Hints for a second try in the writing exercise: what to look at, never the fix. */

/** The AI's hint; or, when it's missing or gave the answer away (the server drops those), the category's general one. */
export function hintFor(issue: AnswerIssue): string {
  return issue.hint ?? language.issues.categories[issue.category]?.hint ?? 'Read this part again carefully.';
}

/** Does a text give away one of the fixes? (Used to hide comments on a first try.) */
export function givesAway(text: string, issues: AnswerIssue[]): boolean {
  const bare = (s: string) => ` ${lower(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()} `;
  return issues.some((i) => i.right.trim().length >= 2 && bare(text).includes(bare(i.right)));
}

