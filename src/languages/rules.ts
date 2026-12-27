import { rules as spanish } from './es/rules';
import { rules as ukrainian } from './uk/rules';
import type { LanguageRules } from './types';

/**
 * Every language's rules, without its content: what the server needs to
 * check answers in that language. Add a language here and in ./index.ts.
 */
export const LANGUAGE_RULES: readonly LanguageRules[] = [spanish, ukrainian];

export const DEFAULT_LANGUAGE = 'es';

/** A language's rules by code; unknown codes get the default language. */
export function rulesFor(code: string | undefined): LanguageRules {
  return LANGUAGE_RULES.find((r) => r.code === code) ?? LANGUAGE_RULES.find((r) => r.code === DEFAULT_LANGUAGE)!;
}
