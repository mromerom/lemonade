import { language } from '../languages';

/** The colour slot of a case (by name, in any capitalization) if the language gives it one: language.caseColors. */
export function caseSlot(name: string): number | undefined {
  return language.caseColors?.[name.toLocaleLowerCase('en')];
}
