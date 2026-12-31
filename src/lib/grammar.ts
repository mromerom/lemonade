import { language } from '../languages';
import type { Sense, VerbForm } from '../types';

/** The colour slot of a case (by name, in any capitalization) if the language gives it one: language.caseColors. */
export function caseSlot(name: string): number | undefined {
  return language.caseColors?.[name.toLocaleLowerCase('en')];
}

/** A verb form in words: "yo · preterite (indefinido)", "він/вона · present". */
export function formLabel(form: VerbForm): string {
  return [form.person, language.grammar.tenseLabels[form.tense] ?? form.tense].filter(Boolean).join(' · ');
}

/** Whether a sense says which form it is: a verb form, or a case. */
export function hasFormGrammar(sense: Sense): boolean {
  return Boolean(sense.form || sense.cases?.length);
}
