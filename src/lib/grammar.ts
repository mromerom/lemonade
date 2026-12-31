import { lexicon } from '../content';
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

/** Whether a sense has grammar to show: a verb form, a case, or a noun's gender. */
export function hasFormGrammar(sense: Sense): boolean {
  return Boolean(sense.form || sense.cases?.length || nounGender(sense));
}

/** A noun's gender code ("m"), from its own entry or else its dictionary form's. */
export function nounGender(sense: Sense): string | undefined {
  if (sense.pos !== 'noun') return undefined;
  return sense.gender ?? (sense.lemma ? lexicon[sense.lemma]?.senses[0]?.gender : undefined);
}
