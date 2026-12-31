import type { LanguageRules } from '../types';
import { ai } from './ai';

/**
 * Ukrainian: the rules the app and the server share (no content imports, see
 * ../README.md). From the Ukrainian beta, built for an English speaker who
 * knows the alphabet and a few words.
 */

/** Tenses a hint can point to, with their Ukrainian names and a rough English equivalent. */
const HINT_TENSES = {
  present: { native: 'теперішній час', en: 'present', roughly: 'I do, I’m doing' },
  past: { native: 'минулий час', en: 'past', roughly: 'I did, I was doing, I used to do' },
  future: { native: 'майбутній час', en: 'future', roughly: 'I will do, I’ll be doing' },
  imperative: { native: 'наказовий спосіб', en: 'imperative', roughly: 'do! (an order or request)' },
};

const NAME: Record<string, string> = { m: 'masculine', f: 'feminine', n: 'neuter', p: 'plural-only' };
const POSSESSIVE: Record<string, string> = { m: 'мій', f: 'моя', n: 'моє', p: 'мої' };

/** How to tell the noun's gender from its last letter, or why this one is an exception. */
function nounHint(noun?: string): string {
  if (!noun) return '';
  const w = noun.toLocaleLowerCase('uk');
  if (['ніч', 'піч', 'річ', 'сіль', 'мати'].includes(w)) return ` *${w}* is feminine, one of the exceptions.`;
  if (['тато', 'дідусь', 'батько', 'дядько'].includes(w)) return ` *${w}* is a man, so it's masculine whatever its ending.`;
  if (w.endsWith('ь')) return ' With *-ь* it could be either: this one has to be learned.';
  if (/[ая]$/.test(w)) return ' Rule of thumb: nouns ending in *-а* or *-я* are feminine.';
  if (/[оеє]$/.test(w)) return ' Rule of thumb: nouns ending in *-о* or *-е* are neuter.';
  if (/[бвгґджзйклмнпрстфхцчшщ]$/.test(w)) return ' Rule of thumb: nouns ending in a consonant are masculine.';
  return '';
}

export const rules: LanguageRules = {
  code: 'uk',
  name: 'Ukrainian',
  variety: 'Ukrainian (beta)',
  // м'ясо, п'ять: the apostrophe is part of the word
  wordJoiners: "'’ʼ",
  // Stress marks (ка́ва), shown with the "Show stress marks" setting
  readingMarks: '\u0301',

  grammar: {
    cases: ['nominative', 'genitive', 'dative', 'accusative', 'instrumental', 'locative', 'vocative'],
    caseFeatures: ['singular', 'plural', 'masculine', 'feminine', 'neuter'],
    persons: ['я', 'ти', 'він/вона', 'ми', 'ви', 'вони'],
    personAliases: { він: 'він/вона', вона: 'він/вона', воно: 'він/вона' },
    tenses: ['present', 'past', 'future', 'imperative', 'infinitive'],
    personless: ['infinitive'],
    // The past agrees in gender and number, not person: я читав, я читала
    agreement: ['masculine', 'feminine', 'neuter', 'plural'],
    dictionaryCase: 'nominative',
    hintTenses: HINT_TENSES,
    tenseLabels: {},
  },

  issues: {
    // In the order the AI is given them. "spelling", "meaning" and "other"
    // are the ones the app knows; the rest are Ukrainian's.
    categories: {
      gender: { label: 'Gender', hint: 'Check the gender of the noun here, and make the words around it match.' },
      person: { label: 'Verb endings', hint: 'Who is doing it? Check the verb ending for that person.' },
      tense: { label: 'Tenses', hint: 'When does this happen: now, before, or later?' },
      plural: { label: 'Plurals', hint: 'One or more than one? Check the ending.' },
      locative: { label: 'Locative', hint: 'This says where something is: which case goes after *у*, *в* or *на* for that?' },
      accusative: { label: 'Accusative', hint: 'This is what someone sees, wants or buys, or where they go: check the ending.' },
      genitive: { label: 'Genitive', hint: 'Look at the word before it (*немає*, *без*, *до*, a number): which case does it need?' },
      dative: { label: 'Dative', hint: 'This is who something is given or said to: check the ending.' },
      instrumental: { label: 'Instrumental', hint: 'With whom, or by what means? Check the ending.' },
      vocative: { label: 'Vocative', hint: 'This calls someone by name: the ending changes.' },
      pronoun: { label: 'Pronouns', hint: 'Which form of the pronoun does this place in the sentence need?' },
      aspect: { label: 'Aspect', hint: 'Is it the process or a habit, or something done once and finished?' },
      motion: { label: 'Verbs of motion', hint: 'On foot or by transport? Once, or back and forth?' },
      preposition: { label: 'Prepositions', hint: 'Check the small word before the noun, and the case it goes with.' },
      'spelling-i': { label: '*І, и, ї, й*', hint: 'Look at the *і, и, ї, й* in this word, letter by letter.' },
      'spelling-soft': { label: 'Soft sign', hint: 'Does this word need a soft sign, *ь*, and where?' },
      'spelling-apostrophe': { label: 'Apostrophe', hint: 'Does this word need an apostrophe between its letters?' },
      spelling: { label: 'Other spelling', hint: 'One word is spelled wrong: read it letter by letter.' },
      'word choice': { label: 'Words', hint: 'Is that the word you mean? Think about what you want to say.' },
      'word order': { label: 'Word order', hint: 'The words are right; check their order.' },
      'missing word': { label: 'Missing word', hint: 'Something is missing: a small word, maybe.' },
      meaning: { label: 'Meaning', hint: 'Read the sentence again: does it say what you mean?' },
      other: { label: 'Other', hint: 'Read this part again carefully.' },
    },
    // Every misspelling counts and comes back: none are slips here.
    slips: [],
  },

  // A noun's gender shows in the words around it: мій стіл, моя книга, моє місто.
  nouns: {
    genders: ['m', 'f', 'n', 'p'],
    // The vocabulary assessment is translation only; gender has its own unit.
    marked: false,
    markerName: 'possessive',
    isPlural: () => false,
    markers: ['мій', 'моя', 'моє', 'мої'],
    fitting: (gender) => [POSSESSIVE[gender]].filter(Boolean),
    shown: (gender) => POSSESSIVE[gender] ?? '',
    genderName: (gender) => NAME[gender] ?? gender,
    hint: nounHint,
    // Grading finds another form of a word itself (grade.ts), so there's no slip rule here.
    slip: () => null,
    genderWords: ['мій', 'моя', 'моє', 'мої', 'твій', 'твоя', 'твоє', 'твої', 'наш', 'наша', 'наше', 'наші'],
    explainsGender: /ends in|ending|rule of thumb|exception|masculine|feminine|neuter/i,
  },

  spelling: {
    // Misspellings are named letter by letter in grade.ts, not from a list.
    confusions: [],
    // Ukrainian writes no accents; a stress mark (а́) is only ever a reading aid.
    accentMarks: /\u0301/g,
    keepMarks: '',
  },

  ai,
};
