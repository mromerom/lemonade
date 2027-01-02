import type { SpellingConfusion } from '../lib/spellingConfusions';
import type { StressData } from '../lib/stress';
import type { Unit } from '../content/curriculumParse';
import type { FormReading, Grade, GradeContext, LearnerState, ReviewAttempt, Text } from '../types';

/**
 * What Lemonade needs to know about a language. Each language is a pack in
 * src/languages/<code>/ (see the README there for how to add one).
 *
 * The rules are split in two so the server can use the first part:
 *   LanguageRules: grammar, grading and AI wording, with no content imports
 *   LanguagePack:  the rules plus the content (readings, lexicon, curriculum…)
 */
export interface LanguageRules {
  /** BCP 47 code: lang attributes, lowercasing and sorting ("es") */
  code: string;
  /** In English, for the interface: "Spanish" */
  name: string;
  /** The variety taught, for the interface and the AI: "Castilian Spanish (Spain)" */
  variety: string;
  /** Characters that join letters inside one word (Ukrainian ’ in м’ясо); "" if none */
  wordJoiners: string;
  /** Marks shown only to help reading, never typed, so ignored whenever text is compared (Ukrainian stress, U+0301); "" if none */
  readingMarks: string;

  grammar: GrammarRules;
  issues: IssueRules;
  nouns: NounRules;
  spelling: SpellingRules;
  ai: AiPrompts;
}

export interface GrammarRules {
  /** Grammatical cases, in the order of a declension table; [] for a language without them */
  cases: readonly string[];
  /** What else a case form can name: number, and the gender an adjective agrees in */
  caseFeatures: readonly string[];
  /** Persons, in the order of a conjugation table ("yo", "tú", …) */
  persons: readonly string[];
  /** Other ways the lexicon may write a person: "él" for "él/ella" */
  personAliases: Readonly<Record<string, string>>;
  /** Verb forms the lexicon can tag: tenses and moods, plus forms with no person */
  tenses: readonly string[];
  /** The forms that have no person (infinitive, gerund…) */
  personless: readonly string[];
  /** Labels a form can have in place of a person: the Ukrainian past agrees in gender ("past, feminine"). Also what an adjective agrees in. */
  agreement: readonly string[];
  /**
   * The case of a word's dictionary form (Ukrainian: nominative). An
   * adjective's or pronoun's dictionary form is shown in it, with the gender
   * it agrees in: твій is the nominative masculine. See content/formTable.ts.
   */
  dictionaryCase?: string;
  /** Tenses a hint can point to, with the language's own name for each and a rough English equivalent */
  hintTenses: Readonly<Record<string, { native: string; en: string; roughly: string }>>;
  /** Word-bank labels for tenses whose English name alone is unclear: "preterite (indefinido)" */
  tenseLabels: Readonly<Record<string, string>>;
}

/**
 * The kinds of mistake the AI and the app name in a learner's answers. Every
 * language has "spelling", "meaning" and "other"; "accent" (only a written
 * accent is wrong) if it writes accents; the rest are its own.
 */
export interface IssueRules {
  /** In the order the AI is told about them; "other" last */
  categories: Readonly<Record<string, { label: string; hint: string }>>;
  /** Slips rather than mistakes: they don't steer practice, and pass as minor in a unit check */
  slips: readonly string[];
}

/**
 * How a noun shows its gender when asked for on its own (Spanish: the
 * article, *el aeropuerto*). Languages without articles can use another
 * marker, such as a possessive.
 */
export interface NounRules {
  /** Gender codes used in the lexicon ("m", "f", "n", "m/f") */
  genders: readonly string[];
  /**
   * The vocabulary assessment asks for nouns with their marker, which shows
   * the gender (Spanish: "la playa"). Without it, a noun is just the word.
   */
  marked: boolean;
  /** What the marker is called in feedback: "article" */
  markerName: string;
  /** Every word that can mark a noun this way, to recognise one in an answer */
  markers: readonly string[];
  /** Is this headword the plural of its lemma ("verduras" of "verdura")? */
  isPlural: (word: string, lemma: string) => boolean;
  /** The markers that fit a noun: any of them is right */
  fitting: (gender: string, plural: boolean) => string[];
  /** The marker to show with a noun ("el", or "el/la" for either gender) */
  shown: (gender: string, plural: boolean) => string;
  /** "masculine", "feminine"… for feedback */
  genderName: (gender: string) => string;
  /** A tip about the noun's gender, starting with a space, or "" */
  hint: (noun?: string) => string;
  /** How two words differ when they're one word in another gender or number ("la"/"el", "roja"/"rojo"), else null */
  slip: (typed: string, right: string) => 'gender' | 'number' | null;
  /**
   * Words that only show gender (the markers, and forms like "al" and "del"):
   * an AI fix that changes only these is a gender mistake, whatever it was called
   */
  genderWords: readonly string[];
  /** An AI tip that already explains how to tell the noun's gender, so `hint` isn't added */
  explainsGender: RegExp;
}

export interface SpellingRules {
  /** Letters learners mix up, named in feedback (b/v, ll/y…) */
  confusions: readonly SpellingConfusion[];
  /** Combining marks that count as accents: right but for these is an accent slip */
  accentMarks: RegExp;
  /** Letters whose marks are part of the spelling, not an accent (Spanish ü) */
  keepMarks: string;
}

/** A writing topic or add-on, as the AI hears about it. */
interface Practice {
  title: string;
  about: string;
}

/**
 * The instructions Claude gets for each check (server/check.ts sends them
 * with the learner's answers and a fixed tool schema). Each language writes
 * its own: what counts as a mistake, its examples, its variety.
 */
export interface AiPrompts {
  /** B1 reading answers: understood the paragraph, and grammatical? */
  reading: (story: { level: string; narrator: string }) => string;
  /** Write and translate: does the translation say what the English says? */
  translation: (practice: { topic?: Practice; addon?: Practice }) => string;
  /** New writing prompts in English for a topic */
  writingPrompts: (topic: Practice) => string;
  /** Key words of English sentences, with their dictionary form in the language */
  keywords: string;
  /** Unit check sentences: do they use the unit's form? */
  sentences: string;
}

/** The starting point a learner picks: a rung of what they can already say. */
export interface PlacementRung {
  id: string;
  label: string;
  /** What the rung means in grammar terms, with the language marked */
  tenses: string;
  /** Units counted as reached */
  reached: (unit: Unit) => boolean;
  /** Units open under the recommended order */
  opens: (unit: Unit) => boolean;
}

/** An area the results suggest working on, and where to practice it. */
export interface FocusText {
  title: string;
  body: string;
}

export interface CurriculumRules {
  /** The starting-point ladder, easiest first */
  placements: readonly PlacementRung[];
  /** Units open whatever the recommended order says */
  alwaysOpen: readonly string[];
  /** The example learner's checkpoints (testing tools); learners saved as the old demo learner keep these too */
  demoCheckpoints: (units: readonly Unit[]) => string[];
  /** A verb form's tense -> the unit it belongs to */
  tenseUnit: Readonly<Record<string, string>>;
  /** Proofread areas no unit lists as practice, but that belong to one */
  areaUnit: Readonly<Record<string, string>>;
  /** Issue categories spelled differently as Proofread areas ("ser/estar" -> "ser-estar") */
  categoryArea: Readonly<Record<string, string>>;
  /** Proofread areas as the interface names them ("*ser* and *estar*") */
  areaLabel: Readonly<Record<string, string>>;
}

export interface FocusRules {
  /** What each focus area is about */
  areas: Readonly<Record<string, FocusText>>;
  /** Issue categories and Proofread areas -> focus areas */
  fromCategory: Readonly<Record<string, string>>;
  /** Where to practice each area: a writing topic, a writing add-on, or Proofread */
  practice: Readonly<Record<string, { topic?: string; addon?: string; proofread?: boolean }>>;
}

/** The text files of a language's content, as raw strings. */
export interface ContentSources {
  lexicon: string;
  curriculum: string;
  vocabulary: string;
  prompts: string;
  proofread: string;
  unitChecks: string;
}

/** A sample sentence and translation, for the testing tools. */
export interface WritingSample {
  /** The sentence in English */
  en: string;
  /** A correct translation */
  translation: string;
  /** A translation with a mistake or two in it */
  wrong: string;
}

export interface DemoData {
  /** The demo learner's word bank: words they know, so a reading looks like a real learner's */
  knownWords: readonly string[];
  /** …and words they've looked up before but are still learning */
  learningWords: readonly string[];
  /** The demo learner's history, as of `now` */
  history: (now: number) => Partial<LearnerState>;
  /** Two Proofread mistakes already right once, back in 7 days, for the testing tools */
  weekLater: (now: number) => { missed: Record<string, number>; log: Record<string, ReviewAttempt[]> };
  /** A sample answer for a writing prompt (a fallback for prompts the AI wrote) */
  sampleFor: (prompt: string) => WritingSample;
  /** The sample whose English this is, if the learner's English came from one */
  sampleForEnglish: (english: string) => WritingSample | undefined;
  /** "I don't know", for wrong answers */
  dontKnow: string;
  /** The answer with a small gender slip (another article), or the answer itself if there's nothing to change */
  genderSlip: (answer: string) => string;
  /** A sentence that stands in for a written answer */
  sentence: string;
}

/** Interface text that depends on the language: in the language itself, or about it. */
export interface Phrases {
  /** Where the levels come from, in English: "the Plan Curricular del Instituto Cervantes" */
  levelsFrom: string;
  /** What can certify a level: "an exam such as the DELE" */
  exam: string;
  /** Title of a reading's story */
  story: string;
  /** Label over a reading question: "Pregunta" */
  question: string;
  /** Title of the retelling: "Lucía cuenta la historia" */
  retelling: (narrator: string) => string;
  /** How to answer the narrator, in plain English: "so answer with tú" */
  answerNarrator: string;
  /** A recall question: "How do you say «to land»?", in the language */
  howDoYouSay: (gloss: string) => string;
  /** Placeholder for a translation box: "En español" */
  inLanguage: string;
  /** Placeholders for a reading question's answer box: at A levels, and above */
  answerBox: { short: string; sentence: string };
  /** A word to show a stress mark on, in the Settings page; only languages with a stress list use it */
  stressExample: string;
  /** What a key word's dictionary form is, by part of speech, in English: "The singular, without its article." */
  dictionaryForms: Record<'noun' | 'verb' | 'adjective' | 'adverb', string>;
}

export interface LanguagePack extends LanguageRules {
  content: ContentSources;
  /** Readings, with what each one teaches */
  texts: readonly Text[];
  curriculum: CurriculumRules;
  focus: FocusRules;
  phrases: Phrases;
  demo: DemoData;
  /**
   * Shown in the language picker. A language that isn't is still there with
   * ?lang=<code> in the address, for trying it out before it's ready.
   */
  listed: boolean;
  /**
   * Where each word is stressed, for languages whose spelling doesn't show it
   * (Ukrainian): marked when the learner has "Show stress marks" on.
   */
  stress?: StressData;
  /**
   * The colour of each case (by grammar.cases name) wherever it's shown as a
   * tag, a slot of the tag palette (--tag-N- in index.css), so a case looks
   * the same on a cheat sheet and in a word's card.
   */
  caseColors?: Readonly<Record<string, number>>;
  /**
   * How the language's text looks wherever it's shown, inside English text
   * included. Left out: in the interface font, and italic inside English.
   */
  textStyle?: {
    /** In the reading font, which places stress marks over their letters (the interface font doesn't) */
    readingFont: boolean;
    /** Never italic: Ukrainian italic letters take cursive shapes (т written as m, д as g), harder to read for a beginner */
    upright: boolean;
  };
  /**
   * What a form of a word can be, from the language's table of every form
   * (forms.txt for Ukrainian); undefined when the table doesn't have the word.
   * The lexicon's forms take their grammar from it: see content/formTable.ts.
   */
  formReadings?: (lemma: string, form: string) => FormReading[] | undefined;
  /**
   * Words a short reading answer may start with that the model answer leaves
   * out, each with what to tell the learner: Ukrainian "Це маленька" for
   * "Маленька". The rest is graded as the answer.
   */
  answerLeads?: readonly { word: string; note: (model: string) => string }[];
  /** The language's own grading of typed answers, in place of the core's (lib/grade.ts) */
  grade?: (answer: string, accepted: readonly string[], context: GradeContext) => Grade;
}
