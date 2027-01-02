/**
 * Everyday English phrases that mean one thing together ("living room",
 * "give up"), for grouping the words of the learner's own English sentence
 * in the writing exercise. The list (content/english-phrases.txt) is built
 * from Open English WordNet by scripts/phrases/build-phrases.py, and is only
 * loaded by the pages that use it.
 */

export type PhraseKind = 'fixed' | 'literal';

export interface Phrase {
  words: string[];
  /** fixed: safe to read as one unit. literal: its words can also mean their ordinary things, so the AI should confirm. */
  kind: PhraseKind;
}

/** The phrases by their first word, longest first: "living" → living room, living wage. */
export type PhraseTable = ReadonlyMap<string, readonly Phrase[]>;

/** A phrase found in a sentence: the word positions it covers (a split verb + particle skips some). */
export interface PhraseMatch {
  phrase: Phrase;
  positions: number[];
}

/** Particles a phrasal verb can be split from: "pick it up". */
const PARTICLES = new Set(['up', 'down', 'in', 'out', 'on', 'off', 'over', 'away', 'back', 'around', 'through']);
/** How many words can come between a verb and its particle. */
const MAX_GAP = 2;

export function parsePhrases(raw: string): PhraseTable {
  const table = new Map<string, Phrase[]>();
  for (const line of raw.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [text, kind] = line.split('\t');
    const phrase: Phrase = { words: text.split(' '), kind: kind === 'fixed' ? 'fixed' : 'literal' };
    table.set(phrase.words[0], [...(table.get(phrase.words[0]) ?? []), phrase]);
  }
  for (const list of table.values()) list.sort((a, b) => b.words.length - a.words.length);
  return table;
}

let loading: Promise<PhraseTable> | undefined;

/** The phrase table, fetched once on first use. */
export function loadPhrases(): Promise<PhraseTable> {
  loading ??= import('../content/english-phrases.txt?raw').then((m) => parsePhrases(m.default));
  return loading;
}

/**
 * Where each phrase is in a sentence of words, longest match first, no
 * overlaps. `forms` gives a word's possible base forms (gave → give), so
 * "gave up" and "living rooms" are found. One table lookup per word: the
 * size of the list doesn't change the cost.
 */
export function findPhrases(words: string[], table: PhraseTable, forms: (word: string) => string[]): PhraseMatch[] {
  const matches: PhraseMatch[] = [];
  const taken = new Set<number>();
  const fits = (i: number, word: string) => i < words.length && !taken.has(i) && forms(words[i]).includes(word);
  for (let i = 0; i < words.length; i++) {
    if (taken.has(i)) continue;
    const candidates = forms(words[i]).flatMap((f) => table.get(f) ?? []);
    const found = candidates.map((phrase) => place(phrase, i, fits)).find(Boolean);
    if (!found) continue;
    found.positions.forEach((p) => taken.add(p));
    matches.push(found);
  }
  return matches;
}

/** The phrase's words from position i, side by side; or a verb and its particle a word or two apart. */
function place(phrase: Phrase, i: number, fits: (i: number, word: string) => boolean): PhraseMatch | undefined {
  const side = phrase.words.map((_, k) => i + k);
  if (phrase.words.every((w, k) => fits(i + k, w))) return { phrase, positions: side };
  const particle = phrase.words[1];
  if (phrase.words.length !== 2 || !PARTICLES.has(particle)) return undefined;
  for (let gap = 1; gap <= MAX_GAP; gap++) {
    if (fits(i + 1 + gap, particle)) return { phrase, positions: [i, i + 1 + gap] };
  }
  return undefined;
}
