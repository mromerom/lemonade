import { curriculum } from '../content/curriculum';
import { lexicon } from '../content';
import { vocabulary } from '../content/vocabulary';
import { texts } from '../data/texts';
import type { LearnerState, PartOfSpeech, Target, Text } from '../types';
import { textTerms } from './textWords';
import { bankGroups, groupKeyOf, type GroupStatus } from './wordBank';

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

for (const text of texts) {
  for (const { key } of textTerms(text)) {
    const head = groupKeyOf(key);
    const pos = lexicon[head]?.senses[0]?.pos;
    if (!pos || !CONTENT.includes(pos)) continue;
    const w = add(head);
    if (!w) continue;
    if (!w.topics.includes(text.topic)) w.topics.push(text.topic);
    if (!w.texts.includes(text)) w.texts.push(text);
  }
}
for (const [topic, extra] of Object.entries(vocabulary.topicExtras)) {
  for (const key of extra) {
    const w = add(key);
    if (w && !w.topics.includes(topic)) w.topics.push(topic);
  }
}
for (const fn of vocabulary.functions) for (const key of fn.words) add(key);

const byKey = (a: VocabWord, b: VocabWord) => a.key.localeCompare(b.key, 'es');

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

export function vocabGroup(id: string | null | undefined): VocabGroup | undefined {
  return vocabGroups.find((g) => g.id === id);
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
 * A word as a recall question, so it can be graded like the readings' and
 * come back in The Squeeze: "How do you say «airport» in Spanish?"
 */
export function vocabTarget(w: VocabWord): Target {
  const gloss = mainGloss(w);
  const accept = [w.key];
  if (w.pos === 'noun') for (const a of ['el', 'la', 'los', 'las', 'un', 'una']) accept.push(`${a} ${w.key}`);
  return {
    id: `vocab-${w.key}`,
    kind: 'meaning',
    word: w.key,
    gloss,
    pre: { prompt: '', promptEn: '', options: [], correctOptionId: '' },
    post: {
      prompt: `¿Cómo se dice «${gloss}» en español?`,
      promptEn: `How do you say “${gloss}” in Spanish?${w.pos === 'verb' ? ' (the infinitive)' : ''}`,
      accept,
    },
    match: [w.key],
  } as Target;
}

export const vocabIntro = vocabulary.intro;

// ---------- The vocabulary exercise ----------

export interface VocabItem {
  word: VocabWord;
  /** New words are first met as a choice, then come back later to be typed */
  mode: 'choice' | 'typed';
  /** Typed again after an earlier choice in this round */
  followUp?: boolean;
  /** Spanish options, for a choice */
  options?: string[];
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How alike two words look: shared start, then similar length. Lower is closer. */
function distance(a: string, b: string): number {
  let shared = 0;
  while (shared < Math.min(a.length, b.length) && a[shared] === b[shared]) shared++;
  return -shared * 2 + Math.abs(a.length - b.length) * 0.5;
}

/** Three wrong options: the same word type, the most look-alike first, from any list. */
function choiceOptions(word: VocabWord, random: () => number): string[] {
  const pool = [...words.values()].filter(
    (w) => w.key !== word.key && wordType(w) === wordType(word) && mainGloss(w) !== mainGloss(word),
  );
  const alike = [...pool].sort((x, y) => distance(word.key, x.key) - distance(word.key, y.key)).slice(0, 2);
  const others = shuffle(pool.filter((w) => !alike.includes(w)), random).slice(0, 3 - alike.length);
  return shuffle([word.key, ...[...alike, ...others].map((w) => w.key)], random);
}

/**
 * A round, leaning on typing: words the learner is learning, and words from
 * readings they've finished, are typed from memory. New words are first a
 * multiple choice, then come back later in the round to be typed and spelled,
 * scattered among the other typed words rather than saved for the end.
 */
export function vocabRound(state: LearnerState, groupId?: string, size = 10, random = Math.random): VocabItem[] {
  const pool = vocabGroup(groupId)?.words ?? [...words.values()];
  const done = (w: VocabWord) => w.texts.some((t) => state.lessons[t.id]?.stage === 'done');
  const status = (w: VocabWord) => vocabStatus(state, w.key);
  const learning = shuffle(pool.filter((w) => status(w) === 'learning' || status(w) === 'mixed'), random);
  const fromReadings = shuffle(pool.filter((w) => status(w) === 'new' && done(w)), random);
  const fresh = shuffle(pool.filter((w) => status(w) === 'new' && !done(w)), random);

  // Each new word takes two turns (a choice, then typing it).
  const newCount = Math.min(fresh.length, Math.max(2, Math.round(size / 4)));
  const typed = [...learning, ...fromReadings].slice(0, size - newCount * 2);
  const news = fresh.slice(0, Math.min(fresh.length, Math.floor((size - typed.length) / 2)));

  const round: VocabItem[] = typed.map((word) => ({ word, mode: 'typed' }));
  // Choices go in the first part of the round, so their typed turn can come later.
  for (const word of news) {
    const at = Math.floor(random() * Math.max(1, Math.ceil(round.length / 2) + 1));
    round.splice(at, 0, { word, mode: 'choice', options: choiceOptions(word, random) });
  }
  // Each typed follow-up lands at least two turns after its choice, anywhere later on.
  for (const word of news) {
    const choiceAt = round.findIndex((i) => i.word === word && i.mode === 'choice');
    const earliest = Math.min(round.length, choiceAt + 3);
    const at = earliest + Math.floor(random() * (round.length - earliest + 1));
    round.splice(at, 0, { word, mode: 'typed', followUp: true });
  }
  return round;
}
