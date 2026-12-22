import { lexicon } from '../content';
import { texts } from '../data/texts';
import type { LearnerState, NounGender, VocabDirection, VocabProgress } from '../types';
import { editDistance, gradeAnswer, normalize, stripAccents } from './grade';
import { gradeTarget } from './gradeTarget';
import { nounHint } from './nounGender';
import { mainGloss, vocabGroup, vocabStatus, vocabTarget, vocabWords, wordType, type VocabWord, type WordType } from './vocabulary';

/**
 * The vocabulary assessment: a run of words, each asked once in each
 * direction (English → Spanish and Spanish → English), mixed together and
 * graded at the end. A word counts toward its topic's bar once it has been
 * answered right both ways, in one run or across several.
 */

const DAY = 24 * 60 * 60 * 1000;
/** Words per assessment */
export const RUN_SIZE = 8;
/** A word answered right this recently isn't asked again yet */
const RECENTLY = 3 * DAY;
/** A topic not read for this long gets a probe or two of its known words */
const NOT_VISITED = 14 * DAY;
const PROBES = 2;

export type Direction = VocabDirection;

export interface WordQuestion {
  id: string;
  word: VocabWord;
  direction: Direction;
}

// ---------- Articles ----------

function nounGender(w: VocabWord): NounGender | undefined {
  return w.pos === 'noun' ? lexicon[w.key]?.senses[0]?.gender : undefined;
}

/** "verduras" (lemma "verdura") is a plural headword; "amiga" (lemma "amigo") isn't. */
function isPlural(w: VocabWord): boolean {
  const lemma = lexicon[w.key]?.senses[0]?.lemma;
  return !!lemma && lemma !== w.key && (w.key === `${lemma}s` || w.key === `${lemma}es`);
}

const DEFINITE = { m: ['el', 'los'], f: ['la', 'las'] };
const INDEFINITE = { m: ['un', 'unos'], f: ['una', 'unas'] };

/** Articles that fit a noun: definite or indefinite, its gender and number. */
function fittingArticles(gender: NounGender, plural: boolean): string[] {
  const n = plural ? 1 : 0;
  const genders = gender === 'm/f' ? (['m', 'f'] as const) : [gender];
  return genders.flatMap((g) => [DEFINITE[g][n], INDEFINITE[g][n]]);
}

const ALL_ARTICLES = ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'];

/** The Spanish to show for a word: nouns with their definite article ("el aeropuerto", "el/la guía"). */
export function spanishOf(w: VocabWord): string {
  const gender = nounGender(w);
  if (!gender) return w.key;
  const n = isPlural(w) ? 1 : 0;
  const article = gender === 'm/f' ? `${DEFINITE.m[n]}/${DEFINITE.f[n]}` : DEFINITE[gender][n];
  return `${article} ${w.key}`;
}

// ---------- Grading ----------

export type WordVerdict = 'correct' | 'accent' | 'missingArticle' | 'wrongArticle' | 'wrong';

export interface WordGrade {
  correct: boolean;
  verdict: WordVerdict;
  /** The answer to show */
  expected: string;
  /** Why it's wrong, or a note on a right answer; *Spanish* marked */
  note?: string;
}

function gradeToSpanish(w: VocabWord, answer: string): WordGrade {
  const expected = spanishOf(w);
  const gender = nounGender(w);
  if (!gender) {
    const g = gradeTarget(vocabTarget(w), answer);
    const correct = g.verdict === 'correct' || g.verdict === 'accent';
    return { correct, verdict: correct ? (g.verdict as WordVerdict) : 'wrong', expected };
  }

  const [first, ...rest] = normalize(answer).split(' ');
  const hasArticle = ALL_ARTICLES.includes(first);
  const noun = hasArticle ? rest.join(' ') : normalize(answer);
  const nounGrade = gradeAnswer(noun, [[w.key]]).verdict;
  if (nounGrade !== 'correct' && nounGrade !== 'accent') return { correct: false, verdict: 'wrong', expected };
  if (!hasArticle) {
    return { correct: false, verdict: 'missingArticle', expected, note: 'Add the article: it shows the gender.' };
  }
  const plural = isPlural(w);
  if (!fittingArticles(gender, plural).includes(first)) {
    // The right gender in the wrong number ("la verduras") is about number, not gender.
    const rightGender = fittingArticles(gender, !plural).includes(first);
    const note = rightGender
      ? `*${w.key}* is ${plural ? 'plural' : 'singular'}, so the article is too.`
      : `*${w.key}* is ${gender === 'm' ? 'masculine' : 'feminine'}.${nounHint(w.key)}`;
    return { correct: false, verdict: 'wrongArticle', expected, note };
  }
  return { correct: true, verdict: nounGrade, expected };
}

/** "to check in (luggage)" → "check in"; "the airport" → "airport"; plural -s dropped. */
function englishCore(s: string): string {
  return normalize(s.replace(/\([^)]*\)/g, ' '))
    .replace(/^(to|the|a|an) /, '')
    .replace(/s$/, '');
}

/** Every meaning the lexicon gives the word: any one of them is right. */
function meaningsOf(w: VocabWord): string[] {
  const glosses = lexicon[w.key]?.senses.map((s) => s.gloss) ?? [w.gloss];
  return glosses.flatMap((g) => g.split(/[;,]/)).map(englishCore).filter(Boolean);
}

function gradeToEnglish(w: VocabWord, answer: string): WordGrade {
  const expected = mainGloss(w);
  const typed = englishCore(answer);
  if (!typed) return { correct: false, verdict: 'wrong', expected };
  const meanings = meaningsOf(w);
  // English spelling isn't what's being tested: one slip in a longer word still counts.
  const right = meanings.some((m) => m === typed || (m.length >= 5 && editDistance(stripAccents(m), typed) <= 1));
  return { correct: right, verdict: right ? 'correct' : 'wrong', expected };
}

export function gradeWordQuestion(q: WordQuestion, answer: string): WordGrade {
  return q.direction === 'toSpanish' ? gradeToSpanish(q.word, answer) : gradeToEnglish(q.word, answer);
}

// ---------- Progress ----------

export function progressOf(state: LearnerState, key: string): VocabProgress {
  return state.vocabulary?.[key] ?? {};
}

/** Right both ways: the word counts toward its topic's bar. */
export function isFilled(state: LearnerState, key: string): boolean {
  const p = progressOf(state, key);
  return !!p.toSpanish && !!p.toEnglish;
}

/** A topic's bar: words answered right both ways, out of all its words. */
export function topicProgress(state: LearnerState, groupId: string): { filled: number; total: number } {
  const words = vocabGroup(groupId)?.words ?? [];
  return { filled: words.filter((w) => isFilled(state, w.key)).length, total: words.length };
}

// ---------- Choosing the words ----------

export type StatusFilter = 'new' | 'learning' | 'known';

export interface AssessmentFilters {
  /** A topic or function group */
  group?: string;
  types?: WordType[];
  status?: StatusFilter[];
}

export function hasFilters(f: AssessmentFilters): boolean {
  return !!f.group || !!f.types?.length || !!f.status?.length;
}

/** The status a word has for filtering: "mixed" (some meanings known) counts as learning. */
export function statusFilterOf(state: LearnerState, w: VocabWord): StatusFilter {
  const s = vocabStatus(state, w.key);
  return s === 'mixed' ? 'learning' : s;
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** When the learner last finished a reading the word is in; 0 if never. */
function lastRead(state: LearnerState, w: VocabWord): number {
  return Math.max(0, ...w.texts.map((t) => state.lessons[t.id]?.completedAt ?? 0));
}

/** When the learner last finished a reading on any of the word's topics; 0 if never. */
function topicLastRead(state: LearnerState, w: VocabWord): number {
  return Math.max(0, ...texts.filter((t) => w.topics.includes(t.topic)).map((t) => state.lessons[t.id]?.completedAt ?? 0));
}

function answeredRecently(state: LearnerState, key: string, now: number): boolean {
  const p = progressOf(state, key);
  return Math.max(p.toSpanish ?? 0, p.toEnglish ?? 0) > now - RECENTLY;
}

/**
 * With filters: the matching words not yet right both ways; if every one
 * is, the matching words again, as a review.
 *
 * Without filters, about RUN_SIZE words, in this order of priority:
 *   1. words being learned that weren't answered right in the last 3 days
 *   2. a probe or two: words right both ways, from a topic not read in 2 weeks
 *   3. new words from the topics read most recently
 *   4. any other new words
 * Words answered right in the last 3 days are left out, and so are known
 * words met in a reading in the last 2 weeks: reading counts as practice.
 */
export function assessmentWords(
  state: LearnerState,
  filters: AssessmentFilters = {},
  now = Date.now(),
  random = Math.random,
): VocabWord[] {
  const matches = (vocabGroup(filters.group)?.words ?? vocabWords).filter(
    (w) =>
      (!filters.types?.length || filters.types.includes(wordType(w))) &&
      (!filters.status?.length || filters.status.includes(statusFilterOf(state, w))),
  );

  if (hasFilters(filters)) {
    const remaining = matches.filter((w) => !isFilled(state, w.key));
    return shuffle(remaining.length ? remaining : matches, random).slice(0, RUN_SIZE);
  }

  const status = (w: VocabWord) => statusFilterOf(state, w);
  const fresh = matches.filter(
    (w) => !answeredRecently(state, w.key, now) && !(status(w) === 'known' && lastRead(state, w) > now - NOT_VISITED),
  );
  const unfilled = fresh.filter((w) => !isFilled(state, w.key));

  const learning = shuffle(unfilled.filter((w) => status(w) === 'learning'), random);
  const probes = shuffle(
    fresh.filter((w) => isFilled(state, w.key) && topicLastRead(state, w) < now - NOT_VISITED),
    random,
  ).slice(0, PROBES);
  const news = unfilled.filter((w) => status(w) === 'new');
  const byRecentTopic = shuffle(news, random).sort((a, b) => topicLastRead(state, b) - topicLastRead(state, a));

  const picked: VocabWord[] = [];
  for (const w of [...learning.slice(0, RUN_SIZE - probes.length), ...probes, ...learning, ...byRecentTopic]) {
    if (picked.length === RUN_SIZE) break;
    if (!picked.includes(w)) picked.push(w);
  }
  return shuffle(picked, random);
}

/** Questions for the same word this close together give each other away. */
const MIN_GAP = 3;

/** One random mix; the end may break the gap rule, which assessmentQuestions checks. */
function mix(words: VocabWord[], random: () => number): Omit<WordQuestion, 'id'>[] {
  const firsts = shuffle(
    words.map((word) => ({ word, direction: (random() < 0.5 ? 'toSpanish' : 'toEnglish') as Direction })),
    random,
  );
  const seconds = new Map(
    firsts.map(({ word, direction }) => [word, { word, direction: (direction === 'toSpanish' ? 'toEnglish' : 'toSpanish') as Direction }]),
  );
  const out: Omit<WordQuestion, 'id'>[] = [];
  const placedAt = new Map<VocabWord, number>();
  while (firsts.length || seconds.size) {
    const ready = [...seconds.values()].filter((q) => (placedAt.get(q.word) ?? Infinity) <= out.length - MIN_GAP);
    // Second questions join in as they become ready, so the two halves blend.
    const takeSecond = ready.length > 0 && (!firsts.length || random() < ready.length / (ready.length + firsts.length));
    if (takeSecond) {
      const q = ready[Math.floor(random() * ready.length)];
      seconds.delete(q.word);
      out.push(q);
    } else if (firsts.length) {
      const q = firsts.shift()!;
      placedAt.set(q.word, out.length);
      out.push(q);
    } else {
      // Only second questions left and none ready: take the earliest-placed one.
      const q = [...seconds.values()].sort((x, y) => placedAt.get(x.word)! - placedAt.get(y.word)!)[0];
      seconds.delete(q.word);
      out.push(q);
    }
  }
  return out;
}

function keepsGap(questions: Omit<WordQuestion, 'id'>[]): boolean {
  return questions.every((q, i) => !questions.slice(Math.max(0, i - MIN_GAP + 1), i).some((p) => p.word === q.word));
}

/**
 * Each word twice, once in each direction, mixed: a word's two questions are
 * at least three apart, and which direction comes first varies by word. A
 * random mix can end with two close together, so it tries again; if that
 * keeps happening (very few words), every word once, then every word again.
 */
export function assessmentQuestions(words: VocabWord[], random = Math.random): WordQuestion[] {
  let questions = mix(words, random);
  for (let tries = 0; !keepsGap(questions) && tries < 100; tries++) questions = mix(words, random);
  if (!keepsGap(questions)) {
    const firsts = questions.filter((q, i) => questions.findIndex((p) => p.word === q.word) === i);
    questions = [...firsts, ...questions.filter((q) => !firsts.includes(q))];
  }
  return questions.map((q, i) => ({ ...q, id: `${i}:${q.word.key}:${q.direction}` }));
}
