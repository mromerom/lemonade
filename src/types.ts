import type { NamedSlip } from './lib/spellingConfusions';
import type { CheckPart } from './content/exercisesParse';
// ---------- Content ----------

/** One meaning of a word or phrase. The first sense of an entry has id "default". */
export interface Sense {
  id: string;
  gloss: string;
  /** Dictionary form, when it differs from the surface form */
  lemma?: string;
  /** Short grammar or usage note */
  note?: string;
  /** Part of speech, e.g. "noun"; see PARTS_OF_SPEECH */
  pos?: PartOfSpeech;
  /** Verbs and verb phrases: which conjugation this is */
  form?: VerbForm;
  /** Nouns in their dictionary form: their gender (the article they take, in Spanish) */
  gender?: NounGender;
  /** Nouns, adjectives and pronouns in a language with cases: which case this form is, one per reading ("парку": genitive or locative) */
  cases?: CaseForm[];
}

/** One reading of a declined form: its case, and its number or gender when they're part of it. */
export interface CaseForm {
  /** From the language's grammar.cases: "accusative" */
  case: string;
  /** From grammar.caseFeatures: "singular", "feminine"… */
  features: string[];
}

/**
 * One thing a form can be, as a language's table of every form gives it
 * (forms.txt for Ukrainian): a verb form, or a case.
 */
export type FormReading = { verb: VerbForm } | { case: CaseForm };

/** A gender code from the language's nouns.genders: "m", "f", "m/f" (either) for Spanish */
export type NounGender = string;

/** A person from the language's grammar.persons ("yo", "tú"…). */
export type FormPerson = string;

/** A tense, mood or personless form from the language's grammar.tenses ("preterite", "infinitive"…). */
export type Tense = string;

/** A conjugated form: "yo, preterite" → { person: 'yo', tense: 'preterite' }. */
export interface VerbForm {
  person?: FormPerson;
  tense: Tense;
}

export const PARTS_OF_SPEECH = [
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'article', 'determiner',
  'preposition', 'conjunction', 'number', 'particle', 'name', 'phrase',
] as const;
export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];

/** A word or phrase in the shared lexicon (src/content/lexicon.txt). */
export interface LexiconEntry {
  /** Lowercase surface form, e.g. "caras" or "le gusta" */
  term: string;
  senses: Sense[];
  /** Proper nouns are not highlighted or tracked */
  name?: boolean;
  /** Phrases: the sense each word has inside the phrase */
  words?: { word: string; sense?: string }[];
}

export type Lexicon = Record<string, LexiconEntry>;

/** Text in the language being learned, and its English translation. */
export interface Translated {
  text: string;
  en: string;
}

/** The text may contain markup: [le gusta] groups words, [mañana:morning] picks a sense. */
export interface Paragraph extends Translated {
  /** The reading question under this paragraph */
  question?: ReadingQuestion;
}

/**
 * A comprehension question under a paragraph, answered while reading and
 * checked on the results step. Beginner answers are a word or two and are
 * graded in the app; longer answers are checked by AI.
 */
export interface ReadingQuestion {
  /** "story-0", "retell-2": part and paragraph index */
  id: string;
  question: Translated;
  /** A model answer */
  answer: Translated;
  /** Other answers that count as correct (beginner levels) */
  accept: string[];
  /** What it practices: an issue category of the language */
  area?: string;
  /** How strictly endings are graded, where the language says they can be loose */
  endings?: Endings;
}

/**
 * Where endings aren't graded yet (Ukrainian A1 readings and case endings):
 *   any   any form of the right word counts
 *   case  the case ending doesn't count; other endings (a verb's person) do
 */
export type Endings = 'any' | 'case';

export interface QuestionOption {
  id: string;
  text: string;
  /**
   * On a trap: why it's wrong, shown after reading if the learner picked it.
   * On the correct option: why it's right, shown to every learner after reading.
   * Verb-form traps that match another person's form get a note automatically.
   */
  note?: string;
}

/** A person from the language's grammar.persons, for a verb-form target. */
export type Person = string;

interface TargetBase {
  id: string;
  /** Curriculum unit this target practices; otherwise worked out from the tense */
  unit?: string;
  /** Before reading: multiple choice, no feedback */
  pre: {
    prompt: string;
    /** The prompt's language: the one being learned (the default), or English with the language *marked* */
    promptLang?: 'language' | 'en';
    /** The options' language: the one being learned, or English. Defaults to English for meaning targets, the language for forms */
    optionsLang?: 'language' | 'en';
    /** English help for the prompt, shown on request */
    promptEn?: string;
    options: QuestionOption[];
    correctOptionId: string;
    /**
     * Other options that are also right, e.g. a regional variant. Give them a
     * note: it's shown after reading, even though the guess counts as correct.
     */
    alsoCorrect?: string[];
  };
  /** After reading: typed from memory */
  post: {
    prompt: string;
    promptEn?: string;
    /** Accepted answers, written with accents */
    accept: string[];
    /**
     * Wrong answers worth explaining when typed, mapped to the explanation,
     * e.g. a false friend: { excitante: 'Excitante is a false friend…' }
     */
    traps?: Record<string, string>;
    /**
     * Correct answers that deserve a note, e.g. regional or near-synonym
     * variants: { decidí: 'Common in Latin America…' }. Graded correct.
     */
    variants?: Record<string, string>;
  };
  /** Surface forms to find in the reading for evidence (lowercase) */
  match: string[];
  /** Optional phrase the evidence sentence must contain, when the forms appear more than once */
  evidenceHint?: string;
  /** What it practices, an issue category, when the target's kind doesn't say (it always does in Spanish) */
  area?: string;
  /** How strictly endings are graded, where the language allows it */
  endings?: Endings;
}

/** "What does X mean?" before, "How do you say Y?" after. */
export interface MeaningTarget extends TargetBase {
  kind: 'meaning';
  word: string;
  gloss: string;
}

/** Pick, then type, the right form of a verb for a subject. */
export interface FormTarget extends TargetBase {
  kind: 'form';
  verb: string;
  person: Person;
  tense: string;
  /** All forms of this verb in this tense, used to name a wrong-person answer */
  forms: Partial<Record<Person, string>>;
  /**
   * Same-person forms in the wrong tense or mood, mapped to a label, so a
   * typed "emociona" for "emocione" is named as "present indicative", not a typo.
   */
  wrongForms?: Record<string, string>;
}

export type Target = MeaningTarget | FormTarget;

/** Something to point out in a reading: "Did you spot the word that changed?" */
export interface Notice {
  title: string;
  paragraphs: string[];
}

export interface Text {
  id: string;
  /** Source file, relative to src/content */
  source: string;
  title: string;
  titleEn: string;
  level: string;
  /** Curriculum topic id; texts that share a topic are versions at different levels */
  topic: string;
  summaryEn: string;
  /** Part 1: told about the character */
  story: Paragraph[];
  /** Optional explanation under the reading, in English with the language *marked*, opened by its title */
  notice?: Notice;
  /** Part 2: the same story told by the character */
  retelling: {
    narrator: string;
    /** A before/after pair to point out, e.g. ['Lucía va', 'voy'] */
    example?: [string, string];
    paragraphs: Paragraph[];
  };
  targets: Target[];
}

// ---------- Learner state ----------

export type WordStatus = 'new' | 'learning' | 'known';

export interface WordRecord {
  /** Status of the main meaning (sense "default") */
  status: WordStatus;
  /** Status of each other meaning, by sense id ("puestos:job" can be learning while "puestos" is known) */
  senseStatus?: Record<string, WordStatus>;
  /** Where the learner added it; missing means a reading */
  source?: WordSource;
  /** Senses of this term the learner has looked up, across all readings */
  senses?: string[];
  lookups: number;
  updatedAt: number;
  /** When the term entered the word bank (first looked up or marked); older saves fall back to updatedAt */
  addedAt?: number;
}

/** A verb conjugated in one tense, for the table a hint opens: person -> form, in grammar.persons order. */
export interface Conjugation {
  verb: string;
  tense: string;
  forms: Record<string, string>;
}

/** What a mistake in a written answer is about; the results step suggests focus areas from these. */
/** A kind of mistake, from the language's issues.categories ("tense", "gender"…). */
export type IssueCategory = string;

export interface AnswerIssue {
  category: IssueCategory;
  /** The words as the learner wrote them */
  wrong: string;
  /** The same words fixed */
  right: string;
  /** One short tip, in English */
  tip: string;
  /** Writing exercise: guidance for the second try that doesn't give the fix */
  hint?: string;
  /** Writing exercise, tense issues: the tense needed and its conjugation table */
  /** A tense from the language's grammar.hintTenses */
  tense?: string;
  conjugation?: Conjugation;
}

/** The check of one reading-question answer. */
export interface ReadingCheck {
  /** The answer that was checked: a changed answer is checked again */
  answer: string;
  /** app: graded in the app (short answers); ai: checked by AI; self: the learner compared it themselves */
  source: 'app' | 'ai' | 'self';
  /** Does the answer say the right thing about the paragraph? */
  meaning: 'correct' | 'partly' | 'incorrect';
  issues: AnswerIssue[];
  /** The learner's answer with the smallest fixes, when it needed any */
  corrected?: string;
  /** One sentence about the meaning, in English */
  comment?: string;
  /** Another way to answer, different from the learner's and the model answer (AI checks) */
  alternative?: string;
  /** Version of the AI check that made this; older checks are made again */
  v?: number;
}

/** The AI check of one translation in the writing exercise. */
export interface TranslationCheck {
  /** The sentence structure to follow, for the second try ("article + noun + adjective…") */
  pattern?: string;
  meaning: 'correct' | 'partly' | 'incorrect';
  issues: AnswerIssue[];
  corrected?: string;
  /** A natural translation, different from the learner's */
  alternative?: string;
  comment?: string;
}

export interface TranslationAttempt {
  translation: string;
  check?: TranslationCheck;
  /** The check couldn't be reached */
  failed?: boolean;
  at: number;
}

export type WordSource = 'reading' | 'exercise' | 'vocabulary';

/** A key word in a learner's English sentence, with its dictionary form in the language. */
export interface KeyWord {
  /** As written in the English sentence */
  text: string;
  /** Dictionary form in the language (Spanish: infinitive, singular noun, masculine singular adjective) */
  lemma: string;
  pos: 'noun' | 'verb' | 'adjective' | 'adverb';
  /** English meaning in this sentence */
  gloss: string;
  /** The lexicon entry with this dictionary form, when there is one */
  lexiconKey?: string;
}

/** A word the learner added from their own writing that isn't in the lexicon. */
export interface UserWord {
  term: string;
  gloss: string;
  pos: KeyWord['pos'];
  /** The English sentence it came from */
  sentence: string;
  createdAt: number;
}

export interface WritingItem {
  prompt: string;
  english: string;
  attempts: TranslationAttempt[];
}

/** One round of the writing exercise: five prompts, written in English, then translated. */
export interface WritingSet {
  id: string;
  /** Topic id from prompts.txt, or "mixed" */
  topic: string;
  addon?: string;
  createdAt: number;
  stage: 'write' | 'translate' | 'done';
  items: WritingItem[];
  /** Translation turns, as item indices: each item once, then each one that went wrong once more */
  queue: number[];
  /** Index into queue of the current turn */
  pos: number;
  /** Key words per item, found once when translating starts */
  keywords?: KeyWord[][];
  completedAt?: number;
}

export interface WritingState {
  sets: WritingSet[];
  /** Prompts already given, so new sets get new ones */
  usedPrompts: string[];
}

export interface ProofreadState {
  /** Sentences fixed (or rightly left alone): they don't come back */
  resolved: string[];
  /** Sentences from proofread.txt the learner got wrong: id -> when. They come back in The Squeeze. */
  missed?: Record<string, number>;
}

export type LessonStage = 'pre' | 'read' | 'post' | 'compare' | 'done';

export interface LessonProgress {
  stage: LessonStage;
  /** targetId -> optionId */
  preAnswers: Record<string, string>;
  /** targetId -> typed answer */
  postAnswers: Record<string, string>;
  /** targetId -> learner's typed correction */
  corrections: Record<string, string>;
  /** Reading question id -> typed answer; editable until the results step */
  readingAnswers?: Record<string, string>;
  /** Reading question id -> how the answer was checked */
  readingChecks?: Record<string, ReadingCheck>;
  startedAt: number;
  completedAt?: number;
}

/** A missed word or verb form to bring back later (spaced review, future milestone) */
export interface ReviewItem {
  id: string;
  textId: string;
  targetId: string;
  createdAt: number;
  dueAt: number;
}

/** A group of words the learner selected (shift-click) and saved with their own meaning. */
export interface UserPhrase {
  text: string;
  gloss: string;
  /** Lexicon terms of the words in the group, in order */
  words: string[];
  createdAt: number;
}

export interface LearnerState {
  version: 2;
  /** keyed by lexicon term: a lowercase word or phrase */
  words: Record<string, WordRecord>;
  lessons: Record<string, LessonProgress>;
  reviewQueue: ReviewItem[];
  /** Phrases the learner grouped themselves, keyed like words (lowercase text) */
  userPhrases?: Record<string, UserPhrase>;
  writing?: WritingState;
  /** Words added from the learner's own writing that aren't in the lexicon */
  userWords?: Record<string, UserWord>;
  proofread?: ProofreadState;
  path?: PathState;
  review?: ReviewState;
  /** The learner has seen (or skipped) the welcome tour */
  onboarded?: boolean;
  /** Missing until the learner changes one: defaults come from lib/settings */
  settings?: Partial<Settings>;
  /** Vocabulary assessments: word (dictionary form) -> when it was last answered right each way */
  vocabulary?: Record<string, VocabProgress>;
  /** Grammar unit checks and unlock assessments, by unit id */
  unitChecks?: Record<string, UnitCheckState>;
}

/** A grammar unit's check (completes the unit) or unlock assessment (opens it) */
export type CheckKind = 'check' | 'unlock';

export interface CheckPartScore {
  right: number;
  total: number;
  passed: boolean;
}

/** A question missed in a unit check, as a sentence to proofread in The Squeeze. */
export interface CheckMiss {
  itemId: string;
  /** The learner's version, with the mistake */
  sentence: string;
  fixes: string[];
  note: string;
  area?: string;
}

export interface CheckAttempt {
  kind: CheckKind;
  at: number;
  passed: boolean;
  parts: Partial<Record<CheckPart, CheckPartScore>>;
  /** Check only: the misses that come back in The Squeeze (an unlock assessment's don't) */
  misses: CheckMiss[];
}

/** One unit's checks and unlock assessments. */
export interface UnitCheckState {
  attempts: CheckAttempt[];
  /** Passed the check: the unit is complete */
  completedAt?: number;
  /** Passed the unlock assessment: the unit is open */
  openedAt?: number;
}

/** English → the language being learned, or the other way */
export type VocabDirection = 'toLanguage' | 'toEnglish';

/** When a word was last answered right in a vocabulary assessment, in each direction. */
export type VocabProgress = Partial<Record<VocabDirection, number>>;

/** One attempt at a mistake when it came back in The Squeeze. */
export interface ReviewAttempt {
  at: number;
  correct: boolean;
}

/** Spaced review of the learner's mistakes (The Squeeze). */
export interface ReviewState {
  /** Mistake id -> attempts in The Squeeze, oldest first */
  log: Record<string, ReviewAttempt[]>;
  /** Practice items that went wrong in The Squeeze: they become mistakes too. Id -> when */
  extra: Record<string, number>;
  /** Unit id -> answers tied to that unit, in readings and exercises */
  unitAnswers?: Record<string, UnitAnswers>;
  /**
   * Mistakes settled when the learner completed a unit: cleared for good, or
   * sent to Limoncello Shots. Mistake id -> how, and when.
   */
  settled?: Record<string, { how: 'clear' | 'limoncello'; at: number }>;
}

/** Answers tied to one unit, and when the learner last worked on it. */
export interface UnitAnswers {
  correct: number;
  total: number;
  /** The last answer's time (missing in data from before it was kept) */
  lastAt?: number;
}

/** The learner's place on the path. */
export interface PathState {
  /** For each unit (by id), the reading topic last chosen on its page */
  readingTopic?: Record<string, string>;
  /** The unit they chose to work on next, if any (otherwise the first unreached one) */
  current?: string;
  /**
   * Units whose checkpoint is reached. Placeholder: this will be set by the
   * mastery assessment (lessons done + 90% across a set of exercises), which
   * isn't designed yet; for now completing a unit, and testing tools, set them.
   */
  checkpoints?: string[];
  /** How the learner described their level on first visit; undefined: not asked yet */
  placement?: Placement;
  /** Units the learner says they've touched on: shown even when locked, and probed in The Squeeze */
  claimed?: string[];
  /** Before settings existed: the learner turned off the recommended order. Read once, on load */
  unlocked?: boolean;
}

/** Choices the learner makes about how Lemonade behaves (the Settings page). */
export interface Settings {
  /** Units open in the recommended order; off shows every unit */
  recommendedOrder: boolean;
  /** With the recommended order on: scoring 70% in a unit also opens the units after it */
  earnedOpensNext: boolean;
  /** How many items a round of The Squeeze has */
  squeezeRound: SqueezeRoundSize;
  /** Mark each word's stressed vowel, in languages that have a stress list (Ukrainian) */
  stressMarks: boolean;
}

/** A number of items, or every item that's due */
export type SqueezeRoundSize = 5 | 8 | 12 | 20 | 'all';

/** A rung of the language's placement ladder (curriculum.placements). */
export type Placement = string;

// ---------- Grading (lib/grade.ts) ----------

/** How a typed answer was graded: see lib/grade.ts. */
export type Verdict = 'correct' | 'accent' | 'spelling' | 'typo' | 'form' | 'incorrect';

export interface Grade {
  verdict: Verdict;
  /** Confusions found, when verdict is 'spelling' */
  confusions: NamedSlip[];
  /** verdict 'form': the form that was typed ("genitive singular"), when the language can name it */
  usedForm?: string;
  /** A right answer that isn't quite what the sentence needs (see Endings): what to say about it */
  note?: string;
}

/** What a language's own grading knows about the question. */
export interface GradeContext {
  /** The dictionary form of the word asked for */
  lemma?: string;
  /** What the question practices, an issue category */
  area?: string;
  endings?: Endings;
}
