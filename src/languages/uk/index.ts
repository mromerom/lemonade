import lexicon from './content/lexicon.txt?raw';
import curriculum from './content/curriculum.txt?raw';
import vocabulary from './content/vocabulary.txt?raw';
import prompts from './content/exercises/prompts.txt?raw';
import proofread from './content/exercises/proofread.txt?raw';
import unitChecks from './content/exercises/unit-checks.txt?raw';
import stressList from './content/stress.txt?raw';
import { parseStress } from '../../content/stressParse';
import type { LanguagePack } from '../types';
import { demo } from './demo';
import { readingsOf } from './forms';
import { grade } from './grade';
import { rules } from './rules';
import { texts } from './texts';

/** Cases, as issue categories: each one's own unit. */
const CASE_UNIT = {
  locative: 'a1-locative',
  accusative: 'a1-accusative',
  vocative: 'a1-vocative',
  genitive: 'a2-genitive',
  dative: 'a2-dative',
  instrumental: 'a2-instrumental',
};

/**
 * Ukrainian (beta), ported from the separate Ukrainian Lemonade. Not listed
 * in the language picker until a Ukrainian speaker has checked the text:
 * open the app with ?lang=uk to try it.
 */
export const ukrainian: LanguagePack = {
  ...rules,
  listed: false,
  grade,
  formReadings: readingsOf,
  answerLeads: [
    {
      word: 'це',
      note: (model) => `*Це* means "this is" and wants a noun after it. Without one, just *${model}*.`,
    },
  ],

  content: { lexicon, curriculum, vocabulary, prompts, proofread, unitChecks },
  stress: { marks: parseStress(stressList).marks, vowels: 'аеєиіїоуюя' },
  textStyle: { readingFont: true, upright: true },
  caseColors: { locative: 0, accusative: 1, genitive: 2, instrumental: 3, dative: 4, nominative: 5, vocative: 6 },
  texts,

  curriculum: {
    // No starting-point question: the stories expect someone starting out.
    placements: [],
    alwaysOpen: [],
    demoCheckpoints: () => [],
    tenseUnit: { present: 'a1-present', past: 'a1-past', future: 'a1-future' },
    areaUnit: {
      ...CASE_UNIT,
      gender: 'a1-gender',
      person: 'a1-present',
      plural: 'a1-plural',
      pronoun: 'a1-pronouns',
      aspect: 'a2-aspect',
      motion: 'a2-motion',
      preposition: 'a2-prepositions',
    },
    // The issue categories are the Proofread areas, spelled the same.
    categoryArea: {},
    areaLabel: {
      gender: 'gender',
      person: 'verb endings',
      tense: 'tenses',
      plural: 'plurals',
      locative: 'the locative',
      accusative: 'the accusative',
      genitive: 'the genitive',
      dative: 'the dative',
      instrumental: 'the instrumental',
      vocative: 'the vocative',
      pronoun: 'pronouns',
      aspect: 'aspect',
      motion: 'verbs of motion',
      preposition: 'prepositions',
      'spelling-i': '*і, и, ї, й*',
      'spelling-soft': 'the soft sign',
      'spelling-apostrophe': 'the apostrophe',
      spelling: 'spelling',
      'word choice': 'words',
    },
  },

  focus: {
    areas: {
      gender: { title: 'Gender', body: 'The words around a noun take its gender: *мій стіл*, *моя книга*, *моє місто*.' },
      person: { title: 'Verb endings', body: 'Match the verb to who does it: *я читаю*, *ти читаєш*, *вона читає*.' },
      tense: { title: 'Tenses', body: 'What happened (*читав*), what happens (*читаю*), what will (*буду читати*).' },
      verbs: { title: 'Verb forms', body: 'The forms of the new verbs in this reading.' },
      plural: { title: 'Plurals', body: 'One or more than one: *книга*, *книги*.' },
      cases: {
        title: 'Cases',
        body: 'A noun’s ending shows what it does in the sentence: *у Києві* (where), *бачу кота* (what you see), *немає часу* (what there isn’t).',
      },
      pronoun: { title: 'Pronouns', body: 'Pronouns change with the case too: *я*, *мене*, *мені*.' },
      aspect: { title: 'Aspect', body: 'The process or habit (*читав*), or done once and finished (*прочитав*).' },
      motion: { title: 'Verbs of motion', body: 'On foot or by transport, once or back and forth: *іти*, *ходити*, *їхати*, *їздити*.' },
      prepositions: { title: 'Prepositions', body: 'Each one goes with its own case: *у місті*, *до міста*, *з містом*.' },
      spelling: { title: 'Spelling', body: '*І, и, ї, й*, the soft sign and the apostrophe: the letters English speakers mix up.' },
      vocabulary: { title: 'New words', body: 'Words from this reading that didn’t stick yet.' },
      sentences: { title: 'Building sentences', body: 'Word order and the small words that hold a sentence together.' },
      meaning: {
        title: 'Reading for meaning',
        body: 'Look past the words to what the paragraph tells you: who did what, and why.',
      },
    },
    fromCategory: {
      gender: 'gender',
      person: 'person',
      tense: 'tense',
      plural: 'plural',
      ...Object.fromEntries(Object.keys(CASE_UNIT).map((c) => [c, 'cases'])),
      pronoun: 'pronoun',
      aspect: 'aspect',
      motion: 'motion',
      preposition: 'prepositions',
      'spelling-i': 'spelling',
      'spelling-soft': 'spelling',
      'spelling-apostrophe': 'spelling',
      spelling: 'spelling',
      'word choice': 'vocabulary',
      'word order': 'sentences',
      'missing word': 'sentences',
      meaning: 'meaning',
    },
    practice: {
      person: { topic: 'present' },
      tense: { topic: 'past' },
      verbs: { topic: 'present' },
      gender: { addon: 'gender' },
      cases: { addon: 'place' },
      plural: { proofread: true },
      pronoun: { proofread: true },
      aspect: { topic: 'past' },
      motion: { proofread: true },
      prepositions: { proofread: true },
      spelling: { proofread: true },
      sentences: { proofread: true },
    },
  },

  phrases: {
    levelsFrom: 'Ukraine’s state standard for Ukrainian as a foreign language (2024)',
    exam: 'an exam',
    story: 'Історія',
    question: 'Питання',
    retelling: (narrator) => `${narrator} розповідає`,
    answerNarrator: 'so answer with ти',
    howDoYouSay: (gloss) => `Як сказати «${gloss}» українською?`,
    inLanguage: 'Українською',
    answerBox: { short: 'Одне чи два слова', sentence: 'Коротке речення' },
    stressExample: 'кава',
    dictionaryForms: {
      verb: 'This is the infinitive. The form you need depends on who does it and when.',
      noun: 'The dictionary form: the nominative singular. The ending you need depends on what it does in your sentence.',
      adjective: 'The masculine form: make it match your noun.',
      adverb: 'Adverbs don’t change form.',
    },
  },

  demo,
};
