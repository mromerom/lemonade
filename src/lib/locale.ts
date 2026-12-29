/**
 * How text in the language being learned is split into words and compared.
 * src/languages/index.ts sets it once, when the app starts, from the active
 * language. No imports, so pure modules (the parsers, the tokenizer) can use
 * it on the server too; there, the default is never relied on for anything
 * that depends on the language.
 */
export interface TextRules {
  /** BCP 47 code, for lowercasing and sorting */
  code: string;
  /** Characters that join letters inside a word (Ukrainian ’ in м’ясо); none for Spanish */
  wordJoiners: string;
  /** Marks that only help reading (Ukrainian stress): never part of a word when comparing */
  readingMarks: string;
}

let rules: TextRules = { code: 'und', wordJoiners: '', readingMarks: '' };

export function setTextRules(next: TextRules) {
  rules = next;
}

export function textRules(): TextRules {
  return rules;
}

/** Text without the marks that only help reading: ка́ва → кава. */
export function withoutReadingMarks(s: string): string {
  return rules.readingMarks ? s.replace(new RegExp(`[${rules.readingMarks}]`, 'gu'), '') : s;
}

/** Lowercase, by the language's own case rules. */
export function lower(s: string): string {
  return s.toLocaleLowerCase(rules.code);
}

/** Uppercase, by the language's own case rules. */
export function upper(s: string): string {
  return s.toLocaleUpperCase(rules.code);
}

/** Compare for sorting, alphabetically in the language. */
export function compare(a: string, b: string): number {
  return a.localeCompare(b, rules.code);
}
