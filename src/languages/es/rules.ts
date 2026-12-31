import type { LanguageRules } from '../types';
import { ai } from './ai';
import { SPELLING_CONFUSIONS } from './spelling';

/**
 * Castilian Spanish: grammar, grading and the AI's instructions. No content
 * imports, so the server can use it too (the content is in ./index.ts).
 */

/** Tenses a hint can point to, with their Spanish names and a rough English
 * equivalent (there's rarely an exact one-to-one match). */
const HINT_TENSES = {
  present: { native: 'presente', en: 'present', roughly: 'I do, I’m doing' },
  preterite: { native: 'pretérito indefinido', en: 'preterite', roughly: 'I did (a finished action, at a point in time)' },
  imperfect: { native: 'pretérito imperfecto', en: 'imperfect', roughly: 'I was doing, I used to do' },
  'present perfect': { native: 'pretérito perfecto', en: 'present perfect', roughly: 'I have done (or I did, today)' },
  pluperfect: { native: 'pluscuamperfecto', en: 'pluperfect', roughly: 'I had done' },
  future: { native: 'futuro', en: 'future', roughly: 'I will do' },
  conditional: { native: 'condicional', en: 'conditional', roughly: 'I would do' },
  'present subjunctive': {
    native: 'presente de subjuntivo',
    en: 'present subjunctive',
    roughly: '(that) I do: after wishes, doubts, or cuando about the future',
  },
  'imperfect subjunctive': {
    native: 'imperfecto de subjuntivo',
    en: 'imperfect subjunctive',
    roughly: '(if) I did: after si in hypotheticals',
  },
  imperative: { native: 'imperativo', en: 'imperative', roughly: 'do! (an order or request)' },
};

/** Persons in the order of a conjugation table. */
const PERSONS = ['yo', 'tú', 'él/ella', 'nosotros', 'vosotros', 'ellos/ellas'];

/** Tenses and moods the lexicon can tag, plus the forms that have no person. */
const TENSES = [
  'present', 'present subjunctive', 'imperfect subjunctive', 'imperfect', 'preterite', 'present perfect', 'future',
  'conditional',
  'infinitive', 'gerund', 'participle',
];

/**
 * The -a/-o rule of thumb for a noun's gender, naming the common exceptions.
 * Used in gender tips, by the app's own checks and the AI check alike.
 */
const NOT_FEMININE = ['día', 'mapa', 'problema', 'idioma', 'sistema', 'tema', 'planeta', 'clima', 'programa'];
const NOT_MASCULINE = ['mano', 'foto', 'moto', 'radio'];

const GENDER_PAIRS = [
  ['el', 'la'],
  ['un', 'una'],
  ['los', 'las'],
  ['unos', 'unas'],
];
const NUMBER_PAIRS = [
  ['el', 'los'],
  ['la', 'las'],
  ['un', 'unos'],
  ['una', 'unas'],
];

const pairIn = (pairs: string[][], a: string, b: string) => pairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x));

/** How two words differ when they're the same word with another gender or number, else null. */
function inflectionSlip(typed: string, right: string): 'gender' | 'number' | null {
  if (pairIn(GENDER_PAIRS, typed, right)) return 'gender';
  if (pairIn(NUMBER_PAIRS, typed, right)) return 'number';
  const split = (w: string) => {
    const m = /^(.*?)([oa]?)(s?)$/.exec(w)!;
    return { stem: m[1], vowel: m[2], plural: m[3] };
  };
  const a = split(typed);
  const b = split(right);
  if (a.stem !== b.stem || a.stem.length < 2) return null;
  if (a.vowel !== b.vowel && a.vowel && b.vowel) return 'gender';
  if (a.plural !== b.plural && a.vowel === b.vowel) return 'number';
  return null;
}

/** The -a/-o rule of thumb for an article's noun, or its exception. */
function nounHint(noun?: string): string {
  if (!noun) return '';
  const n = noun.replace(/s$/, '');
  if (NOT_FEMININE.includes(n)) return ` *${n}* ends in *-a* but is masculine: one of the exceptions.`;
  if (NOT_MASCULINE.includes(n)) return ` *${n}* ends in *-o* but is feminine: one of the exceptions.`;
  if (n.endsWith('a')) return ' Rule of thumb: nouns ending in *-a* are almost always feminine.';
  if (n.endsWith('o')) return ' Rule of thumb: nouns ending in *-o* are almost always masculine.';
  return '';
}

const DEFINITE: Record<string, [string, string]> = { m: ['el', 'los'], f: ['la', 'las'] };
const INDEFINITE: Record<string, [string, string]> = { m: ['un', 'unos'], f: ['una', 'unas'] };
/** "m/f" nouns (el/la recepcionista) take either. */
const gendersOf = (gender: string) => (gender === 'm/f' ? ['m', 'f'] : [gender]);

export const rules: LanguageRules = {
  code: 'es',
  name: 'Spanish',
  variety: 'Castilian Spanish (Spain)',
  wordJoiners: '',
  readingMarks: '',

  grammar: {
    cases: [],
    caseFeatures: [],
    persons: PERSONS,
    // "él", "ella", "usted" all mean él/ella in the lexicon.
    personAliases: { él: 'él/ella', ella: 'él/ella', usted: 'él/ella', ellos: 'ellos/ellas', ellas: 'ellos/ellas', ustedes: 'ellos/ellas' },
    tenses: TENSES,
    personless: ['infinitive', 'gerund', 'participle'],
    agreement: [],
    hintTenses: HINT_TENSES,
    tenseLabels: {
      preterite: 'preterite (indefinido)',
      imperfect: 'imperfect (imperfecto)',
      'present perfect': 'present perfect (pretérito perfecto)',
      'present subjunctive': 'present subjunctive (subjuntivo)',
      'imperfect subjunctive': 'imperfect subjunctive (imperfecto de subjuntivo)',
    },
  },

  issues: {
    // In the order the AI is told about them; each label names it for the learner,
    // and its hint is the general one for a second try (when the AI's is missing or gives the fix away).
    categories: {
    person: { label: 'Person (who does it)', hint: 'Who is doing the action? Check the verb ending for that person.' },
    tense: { label: 'Tenses', hint: 'Think about when this happens, and whether it’s finished, ongoing or habitual.' },
    'ser/estar': { label: '*Ser* and *estar*', hint: 'Is this what something is like, or where or how it is right now?' },
    gender: { label: 'Gender', hint: 'Check the gender of the noun here, and make the article or adjective match it.' },
    number: { label: 'Singular and plural', hint: 'Check singular and plural: do the words that go together match?' },
    agreement: { label: 'Agreement', hint: 'Check that the words that go together agree in gender and number.' },
    spelling: { label: 'Spelling', hint: 'One word is spelled wrong: read it letter by letter.' },
    accent: { label: 'Accents', hint: 'A word is missing an accent, or has one it shouldn’t.' },
    preposition: { label: 'Prepositions', hint: 'Check the small linking word here: some verbs take their own preposition, different from English.' },
    'word choice': { label: 'Word choice', hint: 'One word doesn’t mean what you want here.' },
    'word order': { label: 'Word order', hint: 'Look at the order of the words.' },
    'missing word': { label: 'Missing words', hint: 'A small word is missing.' },
    meaning: { label: 'Meaning', hint: 'Part of your English sentence is missing or changed in the Spanish.' },
    other: { label: 'Other', hint: 'Read this part again carefully.' },
    },
    slips: ['spelling', 'accent'],
  },

  // A noun on its own shows its gender with an article: el or un, la or una.
  nouns: {
    genders: ['m', 'f', 'm/f'],
    marked: true,
    markerName: 'article',
    // "amiga" (lemma "amigo") is a feminine headword, not a plural.
    isPlural: (word, lemma) => word === `${lemma}s` || word === `${lemma}es`,
    markers: ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'],
    fitting: (gender, plural) => gendersOf(gender).flatMap((g) => [DEFINITE[g][plural ? 1 : 0], INDEFINITE[g][plural ? 1 : 0]]),
    shown: (gender, plural) => gendersOf(gender).map((g) => DEFINITE[g][plural ? 1 : 0]).join('/'),
    genderName: (gender) => gendersOf(gender).map((g) => (g === 'm' ? 'masculine' : 'feminine')).join(' or '),
    hint: nounHint,
    slip: inflectionSlip,
    genderWords: ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'al', 'del', 'lo'],
    explainsGender: /-a\b|-o\b|rule of thumb|exception/i,
  },

  spelling: {
    confusions: SPELLING_CONFUSIONS,
    // Every mark counts as an accent slip (á, ñ, ü), but the spelling check keeps ü,
    // so a missing or extra ü is named as a spelling confusion of its own.
    accentMarks: /\p{Diacritic}/gu,
    keepMarks: 'ü',
  },

  ai,
};
