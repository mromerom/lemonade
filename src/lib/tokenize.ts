import { lower, textRules } from './locale';

export type Token =
  | { kind: 'word'; text: string; key: string }
  | { kind: 'other'; text: string };

let pattern: { joiners: string; split: RegExp; whole: RegExp } | undefined;

/** A word: letters, possibly joined by the language's in-word characters (an apostrophe in Ukrainian). */
function wordPattern() {
  const { wordJoiners } = textRules();
  if (pattern?.joiners !== wordJoiners) {
    const escaped = wordJoiners.replace(/[\\\]^-]/g, '\\$&');
    const word = escaped ? `\\p{L}+(?:[${escaped}]\\p{L}+)*` : '\\p{L}+';
    pattern = { joiners: wordJoiners, split: new RegExp(`(${word})`, 'u'), whole: new RegExp(`^${word}$`, 'u') };
  }
  return pattern;
}

/** Split text into word and non-word tokens, preserving everything. */
export function tokenize(text: string): Token[] {
  const { split, whole } = wordPattern();
  return text
    .split(split)
    .filter((part) => part.length > 0)
    .map((part) => (whole.test(part) ? { kind: 'word', text: part, key: wordKey(part) } : { kind: 'other', text: part }));
}

export function wordKey(word: string): string {
  return lower(word);
}

