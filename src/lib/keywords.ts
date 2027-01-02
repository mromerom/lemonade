import { lexicon } from '../content';
import type { KeyWord, LearnerState, PartOfSpeech, WritingSet } from '../types';
import { isSaved } from './textWords';
import { askAi } from './askAi';
import { findPhrases, loadPhrases, type PhraseTable } from './englishPhrases';

/**
 * Key words in the learner's English sentences (writing exercise), with
 * their dictionary form in the language, so they can look up a word they don't know
 * yet. The AI picks the words and the meaning in context, once per set; our
 * lexicon is checked first, and without the AI it's the only source.
 */

const CONTENT: Partial<Record<PartOfSpeech, KeyWord['pos']>> = {
  noun: 'noun',
  verb: 'verb',
  adjective: 'adjective',
  adverb: 'adverb',
};

interface IndexHit {
  key: string;
  pos: KeyWord['pos'];
  gloss: string;
}

/**
 * English → the language, worked out from the lexicon's glosses ("stall; stand (at
 * a market)" gives "stall" and "stand"), for dictionary forms only: an entry
 * that points to another with lemma: is a conjugated or inflected form.
 */
const englishIndex = new Map<string, IndexHit[]>();
for (const entry of Object.values(lexicon)) {
  if (entry.name) continue;
  for (const sense of entry.senses) {
    const pos = sense.pos && CONTENT[sense.pos];
    if (!pos || (sense.lemma && sense.lemma !== entry.term)) continue;
    for (const part of sense.gloss.split(/[;,]/)) {
      const en = part
        .replace(/\([^)]*\)/g, '')
        .replace(/^\s*to\s+/i, '')
        .trim()
        .toLocaleLowerCase('en');
      if (!en || en.split(' ').length > 2) continue;
      const list = englishIndex.get(en) ?? [];
      if (!list.some((h) => h.key === entry.term)) list.push({ key: entry.term, pos, gloss: sense.gloss });
      englishIndex.set(en, list);
    }
  }
}

const IRREGULAR: Record<string, string> = {
  went: 'go', gone: 'go', did: 'do', done: 'do', made: 'make', took: 'take', taken: 'take', saw: 'see', seen: 'see',
  met: 'meet', had: 'have', ate: 'eat', eaten: 'eat', felt: 'feel', thought: 'think', bought: 'buy', told: 'tell',
  said: 'say', got: 'get', left: 'leave', came: 'come', ran: 'run', wrote: 'write', gave: 'give', given: 'give',
  children: 'child', people: 'person', better: 'good', best: 'good',
};

/** Possible base forms of an English word: went → go, mountains → mountain, cooked → cook. */
function baseForms(word: string): string[] {
  const w = word.toLocaleLowerCase('en');
  const out = [w];
  if (IRREGULAR[w]) out.push(IRREGULAR[w]);
  if (w.endsWith('ies')) out.push(`${w.slice(0, -3)}y`);
  if (w.endsWith('es')) out.push(w.slice(0, -2));
  if (w.endsWith('s')) out.push(w.slice(0, -1));
  if (w.endsWith('ed')) out.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith('ing')) out.push(w.slice(0, -3), `${w.slice(0, -3)}e`);
  return out;
}

const VERB_CUES = new Set(['i', 'you', 'he', 'she', 'we', 'they', 'to', 'will', "i'll", "we'll", 'would', 'can', 'could']);

/** Words that are never key words: pronouns, articles, prepositions, auxiliaries, very common adverbs. */
const FUNCTION_WORDS = new Set(
  `a an the this that these those my your his her its our their me him us them i you he she it we they
  myself yourself mine yours ours theirs who whom whose which what where when why how
  am is are was were be been being have has had do does did will would can could shall should may might must
  i'm you're he's she's it's we're they're i've we've i'd i'll we'll don't doesn't didn't isn't aren't wasn't can't won't
  and or but so because if than then too also not no yes very really just only still even there here
  of in on at to for with from by about into onto over under after before up down out off around through
  all some any every each both many much more most few lot lots one`.split(/\s+/),
);

/** The first look at a learner's sentence, without the AI. */
export interface FirstPass {
  /** The words and phrases the lexicon translates */
  keywords: KeyWord[];
  /**
   * What the AI should settle, if anything: a content word the lexicon
   * doesn't have, one with several meanings in it, or a phrase that can be
   * read literally. Empty: the key words are final.
   */
  open: string[];
}

/**
 * Key words from the lexicon, with phrases kept whole ("living room", "gave
 * up"); and what's left open for the AI. Without the phrase table (not
 * loaded yet, or offline), words are looked up one by one.
 */
export function firstPass(sentence: string, phrases?: PhraseTable): FirstPass {
  const keywords: KeyWord[] = [];
  const open: string[] = [];
  const tokens = [...sentence.matchAll(/[A-Za-z][A-Za-z'-]*/g)];
  const words = tokens.map((m) => m[0]);
  const lower = words.map((w) => w.toLocaleLowerCase('en'));
  const add = (text: string, hit: IndexHit) => {
    if (!keywords.some((k) => k.lexiconKey === hit.key)) keywords.push({ text, lemma: hit.key, pos: hit.pos, gloss: hit.gloss, lexiconKey: hit.key });
  };

  const inPhrase = new Set<number>();
  for (const { phrase, positions } of phrases ? findPhrases(words, phrases, baseForms) : []) {
    // As written, from its first word to its last: "living rooms", "pick it up".
    const first = tokens[positions[0]];
    const last = tokens[positions[positions.length - 1]];
    const text = sentence.slice(first.index, last.index! + last[0].length);
    open.push(text);
    // One that can be read literally ("looked up at the sky") stays as its words until the AI says.
    if (phrase.kind === 'literal') continue;
    positions.forEach((p) => inPhrase.add(p));
    const hit = englishIndex.get(phrase.words.join(' '))?.[0];
    if (hit) {
      add(text, hit);
      open.pop();
    }
  }

  for (let i = 0; i < words.length; i++) {
    if (inPhrase.has(i) || FUNCTION_WORDS.has(lower[i])) continue;
    // A capital mid-sentence is a name: nothing to translate.
    if (i > 0 && /^[A-Z]/.test(words[i])) continue;
    const hits = baseForms(words[i]).flatMap((b) => englishIndex.get(b) ?? []);
    // After a subject or "to", the word is most likely a verb ("I work", "to start").
    const verbish = VERB_CUES.has(lower[i - 1] ?? '');
    const hit = hits.find((h) => (h.pos === 'verb') === verbish) ?? hits[0];
    if (hit) add(words[i], hit);
    if (!hit || new Set(hits.map((h) => h.key)).size > 1) open.push(words[i]);
  }
  return { keywords, open };
}

/** The AI's key words, matched to our lexicon when the dictionary form is in it. Throws if the AI can't be reached. */
export async function fetchKeywords(sentences: string[]): Promise<KeyWord[][]> {
  const { keywords } = await askAi<{ keywords: KeyWord[][] }>('Keywords', { mode: 'keywords', sentences });
  return keywords.map((list) => list.map((k) => (lexicon[k.lemma] ? { ...k, lexiconKey: k.lemma } : k)));
}

/**
 * Key words for a set. The AI is asked only when the first pass leaves
 * something open in one of the sentences; otherwise the first pass is final.
 * Without the AI, it's the first pass.
 */
export async function keywordsForSet(set: WritingSet): Promise<KeyWord[][]> {
  const sentences = set.items.map((i) => i.english);
  const phrases = await loadPhrases().catch(() => undefined);
  const first = sentences.map((s) => firstPass(s, phrases));
  if (first.every((f) => !f.open.length)) return first.map((f) => f.keywords);
  try {
    return await fetchKeywords(sentences);
  } catch {
    return first.map((f) => f.keywords);
  }
}

/**
 * Is this word already in the learner's word bank? For a lexicon
 * word, any saved form of it counts (fui, iba for ir).
 */
export function hasSaved(state: LearnerState, k: KeyWord): boolean {
  if (!k.lexiconKey) return Boolean(state.userWords?.[k.lemma]);
  if (isSaved(state, k.lexiconKey)) return true;
  return Object.values(lexicon).some(
    (e) => e.senses[0]?.lemma === k.lexiconKey && isSaved(state, e.term),
  );
}

/** Split an English sentence into text and the key words in it (first match of each, no overlaps). */
export function markKeywords(sentence: string, keywords: KeyWord[]): ({ text: string } | { text: string; word: KeyWord })[] {
  const spans: { start: number; end: number; word: KeyWord }[] = [];
  const lower = sentence.toLocaleLowerCase('en');
  for (const word of keywords) {
    const re = new RegExp(`\\b${word.text.toLocaleLowerCase('en').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    const m = re.exec(lower);
    if (!m) continue;
    const start = m.index;
    const end = start + m[0].length;
    if (spans.some((s) => start < s.end && s.start < end)) continue;
    spans.push({ start, end, word });
  }
  spans.sort((a, b) => a.start - b.start);
  const out: ({ text: string } | { text: string; word: KeyWord })[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start > at) out.push({ text: sentence.slice(at, s.start) });
    out.push({ text: sentence.slice(s.start, s.end), word: s.word });
    at = s.end;
  }
  if (at < sentence.length) out.push({ text: sentence.slice(at) });
  return out;
}
