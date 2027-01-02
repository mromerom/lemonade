import { lookupTerm } from '../content';
import { language } from '../languages';
import type { Target } from '../types';

/**
 * The English of the word a blank asks for, in its dictionary form: "cat"
 * for кота. It says which word, and leaves its form to the learner.
 */
export function blankWordEn(target: Target): string | undefined {
  if (target.kind === 'meaning') return target.gloss;
  return lookupTerm(target.verb.toLocaleLowerCase(language.code))?.senses[0]?.gloss;
}

/**
 * Whether the question is about a form, not about remembering the word: a
 * form target whose ending is graded (*Вікно ___*: великий, in the neuter).
 * Its answer box then names the word in English, since the sentence often
 * can't (Я ___, а кіт спить could be many verbs).
 */
export const asksForForm = (target: Target) => target.kind === 'form' && target.endings !== 'any';
