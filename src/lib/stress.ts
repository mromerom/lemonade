import { lower, textRules } from './locale';

const MARK = '\u0301';

/** A language's stress list (see LanguagePack.stress). */
export interface StressData {
  /** From content/stress.txt (see content/stressParse.ts) */
  marks: ReadonlyMap<string, number>;
  /** The vowels, lowercase: a word with only one needs no mark */
  vowels: string;
}

const escape = (chars: string) => chars.replace(/[\\\]^-]/g, '\\$&');

/** A word, with any apostrophes inside it and a mark it already has. */
function words(): RegExp {
  const { wordJoiners } = textRules();
  const joined = wordJoiners ? `(?:[${escape(wordJoiners)}]\\p{L}+)*` : '';
  return new RegExp(`\\p{L}+${joined}${MARK}?`, 'gu');
}

/** How the stress list writes a word: lowercase, with ' for any apostrophe (м’ясо → м'ясо). */
export function stressKey(word: string): string {
  const { wordJoiners } = textRules();
  return wordJoiners ? lower(word).replace(new RegExp(`[${escape(wordJoiners)}]`, 'g'), "'") : lower(word);
}

/**
 * Text with each word's stressed vowel marked (кава → ка́ва), where the stress
 * list knows the word. Words it doesn't know, or that already carry a mark,
 * are left as they are. Only for showing text: what's stored, typed, graded
 * or looked up never has marks.
 */
export function withStress(text: string, marks: ReadonlyMap<string, number>): string {
  return text.replace(words(), (w) => {
    if (w.includes(MARK)) return w;
    const at = marks.get(stressKey(w));
    return at === undefined ? w : w.slice(0, at) + MARK + w.slice(at);
  });
}

/**
 * A set of choices, all marked or none: if one choice has a word the stress
 * list doesn't know, a mark on the others would single it out.
 */
export function withStressAll(choices: readonly string[], stress: StressData): readonly string[] {
  const syllables = new RegExp(`[${stress.vowels}]`, 'gu');
  const needsMark = (w: string) => (lower(w).match(syllables)?.length ?? 0) > 1;
  const known = choices.flatMap((c) => c.match(words()) ?? []).every((w) => !needsMark(w) || stress.marks.has(stressKey(w)));
  return known ? choices.map((c) => withStress(c, stress.marks)) : choices;
}
