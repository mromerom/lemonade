import { curriculum } from '../content/curriculum';
import { lexicon } from '../content';
import { vocabulary } from '../content/vocabulary';
import { texts } from '../content/texts';
import type { LearnerState, PartOfSpeech, Target, Text } from '../types';
import { textTerms } from './textWords';
import { bankGroups, groupKeyOf, type GroupStatus } from './wordBank';
import { compare } from './locale';
import { language } from '../languages';

/**
 * The Vocabulary section: every dictionary form Lemonade teaches, by topic
 * (from the readings, plus topic lists) and by function (curated lists in
 * vocabulary.txt), with the word type to filter by.
 */

export interface VocabWord {
  /** Dictionary form, a lexicon key */
  key: string;
  gloss: string;
  pos?: PartOfSpeech;
  note?: string;
  /** Curriculum topic ids */
  topics: string[];
  /** Readings it appears in (through any of its forms) */
  texts: Text[];
}

/** Word types the page can filter by; everything else is "other". */
export const WORD_TYPES = [
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'adverb', label: 'Adverbs' },
  { id: 'phrase', label: 'Phrases' },
  { id: 'other', label: 'Other' },
] as const;
export type WordType = (typeof WORD_TYPES)[number]['id'];

export function wordType(w: VocabWord): WordType {
  const p = w.pos;
  return p === 'noun' || p === 'verb' || p === 'adjective' || p === 'adverb' || p === 'phrase' ? p : 'other';
}

/** Word types that belong to a topic; function words are grouped by function instead. */
const CONTENT: PartOfSpeech[] = ['noun', 'verb', 'adjective', 'adverb', 'phrase'];

const words = new Map<string, VocabWord>();

function add(key: string): VocabWord | undefined {
  const entry = lexicon[key];
  if (!entry || entry.name) return undefined;
  let w = words.get(key);
  if (!w) {
    const sense = entry.senses[0];
    w = { key, gloss: sense?.gloss ?? '', pos: sense?.pos, note: sense?.note, topics: [], texts: [] };
    words.set(key, w);
  }
  return w;
}

/**
 * The dictionary words a term brings in: its own, and for a phrase those of
 * its words too (минулого місяця brings минулий and місяць), so each can be
 * learned on its own as well.
 */
function headsOf(key: string): string[] {
  const parts = (lexicon[key]?.words ?? [])
    .map((w) => groupKeyOf(w.word))
    // Only a dictionary form: a form whose dictionary word isn't in the lexicon (ofertas) stays out.
    .filter((head) => !lexicon[head]?.senses[0]?.lemma);
  return [groupKeyOf(key), ...parts];
}

for (const text of texts) {
  for (const { key } of textTerms(text)) {
    for (const head of headsOf(key)) {
      const pos = lexicon[head]?.senses[0]?.pos;
      if (!pos || !CONTENT.includes(pos)) continue;
      const w = add(head);
      if (!w) continue;
      if (!w.topics.includes(text.topic)) w.topics.push(text.topic);
      if (!w.texts.includes(text)) w.texts.push(text);
    }
  }
}
for (const [topic, extra] of Object.entries(vocabulary.topicExtras)) {
  for (const key of extra) {
    const w = add(key);
    if (w && !w.topics.includes(topic)) w.topics.push(topic);
  }
}
for (const fn of vocabulary.functions) for (const key of fn.words) add(key);

const byKey = (a: VocabWord, b: VocabWord) => compare(a.key, b.key);

/** Every word in the section, in any group. */
export const vocabWords: VocabWord[] = [...words.values()];

export function vocabWord(key: string): VocabWord | undefined {
  return words.get(key) ?? add(key);
}

export interface VocabGroup {
  id: string;
  kind: 'topic' | 'function';
  title: string;
  about: string;
  words: VocabWord[];
}

/** Topics (from the curriculum), alphabetical within; functions keep their curated order. */
export const vocabGroups: VocabGroup[] = [
  ...curriculum.topics.map((t) => ({
    id: t.id,
    kind: 'topic' as const,
    title: t.title,
    about: t.about,
    words: [...words.values()].filter((w) => w.topics.includes(t.id)).sort(byKey),
  })),
  ...vocabulary.functions.map((f) => ({
    id: f.id,
    kind: 'function' as const,
    title: f.title,
    about: f.about,
    words: f.words.map((k) => words.get(k)).filter((w): w is VocabWord => !!w),
  })),
];

/** "All", first of the topics and of the functions: every word in that kind of group, once. */
export const allGroups: VocabGroup[] = (['topic', 'function'] as const).map((kind) => ({
  id: `all-${kind}s`,
  kind,
  title: 'All',
  about: kind === 'topic' ? 'Every word from every topic.' : 'Every word from every function.',
  words: [...new Set(vocabGroups.filter((g) => g.kind === kind).flatMap((g) => g.words))].sort(byKey),
}));

export function vocabGroup(id: string | null | undefined): VocabGroup | undefined {
  return [...allGroups, ...vocabGroups].find((g) => g.id === id);
}

/** The learner's status for a word: from its word-bank group, if they've saved any form of it. */
export function vocabStatus(state: LearnerState, key: string): GroupStatus | 'new' {
  return bankGroups(state).find((g) => g.key === key)?.status ?? 'new';
}

/** First meaning only: "checks in (luggage); invoices" -> "checks in (luggage)". */
export function mainGloss(w: VocabWord): string {
  return w.gloss.split(';')[0].trim();
}

/**
 * A word as a recall question, graded like the readings' targets: "How do
 * you say «to land» in Spanish?" Nouns are graded with their marker (an
 * article in Spanish) instead (vocabAssessment.ts); this covers the other word types.
 */
export function vocabTarget(w: VocabWord): Target {
  const gloss = mainGloss(w);
  const accept = [w.key];
  return {
    id: `vocab-${w.key}`,
    kind: 'meaning',
    word: w.key,
    gloss,
    pre: { prompt: '', promptEn: '', options: [], correctOptionId: '' },
    post: {
      prompt: language.phrases.howDoYouSay(gloss),
      promptEn: `How do you say “${gloss}” in ${language.name}?${w.pos === 'verb' ? ' (the infinitive)' : ''}`,
      accept,
    },
    match: [w.key],
  } as Target;
}

export const vocabIntro = vocabulary.intro;
