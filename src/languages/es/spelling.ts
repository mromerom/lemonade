/**
 * Common Spanish spelling confusions: the learner knows the word but writes
 * a letter that sounds the same (or is easy to mix up).
 *
 * Each rule finds sites in the CORRECT word and says what a learner might
 * write there instead (see src/lib/spellingConfusions.ts). To add a pattern,
 * add a row.
 */
import type { SpellingConfusion } from '../../lib/spellingConfusions';

const FRONT_VOWEL = '(?=[eiéí])';
const VOWEL = '(?=[aeiouáéíóú])';

export const SPELLING_CONFUSIONS: SpellingConfusion[] = [
  {
    id: 'b-for-v',
    label: 'b / v',
    explain: 'B and V sound the same in Spanish. This word is spelled with V.',
    site: /v/g,
    replaceWith: 'b',
  },
  {
    id: 'v-for-b',
    label: 'b / v',
    explain: 'B and V sound the same in Spanish. This word is spelled with B.',
    site: /b/g,
    replaceWith: 'v',
  },
  {
    id: 'y-for-ll',
    label: 'll / y',
    explain: 'LL and Y sound the same in most of the Spanish-speaking world. This word is spelled with LL.',
    site: /ll/g,
    replaceWith: 'y',
  },
  {
    id: 'll-for-y',
    label: 'll / y',
    explain: 'LL and Y sound the same in most of the Spanish-speaking world. This word is spelled with Y.',
    site: new RegExp(`y${VOWEL}`, 'g'),
    replaceWith: 'll',
  },
  {
    // English often doubles L after a vowel for the same sound (last / ballast),
    // so English speakers write "abuello" or "pastell". Only flag L after a
    // vowel, before another vowel or at the end of the word: the places
    // English would double it. Word-initial L or L next to a consonant
    // (plaza, alto) isn't this mistake.
    id: 'll-for-l',
    label: 'l / ll',
    explain:
      "Unlike English (last, ballast), Spanish doesn't double L for the L sound. LL is a different sound, so this word has a single L.",
    site: /(?<=[aeiouáéíóúü])l(?![l])(?=[aeiouáéíóú]|$)/g,
    replaceWith: 'll',
  },
  {
    id: 'z-for-c',
    label: 'c / z',
    explain: 'Before E and I, Spanish writes the sound with C, not Z.',
    site: new RegExp(`c${FRONT_VOWEL}`, 'g'),
    replaceWith: 'z',
  },
  {
    // H is silent, so learners drop it (arto for harto, ablar for hablar).
    // Not the H of CH, which is a sound of its own.
    id: 'missing-h',
    label: 'h',
    explain: "H is silent in Spanish, but it's still written. This word has an H.",
    site: /(?<!c)h/g,
    replaceWith: '',
  },
  {
    // …or add one where there's none (hera for era). Only at the start of a word.
    id: 'extra-h',
    label: 'h',
    explain: 'H is silent in Spanish, so it’s easy to add one by mistake. This word has no H.',
    site: /(?<=^|\s)(?=[aeiouáéíóú])/g,
    replaceWith: 'h',
  },
  {
    id: 'missing-dieresis',
    label: 'ü',
    explain: 'This word needs ü so the U is pronounced between G and E or I (as in pingüino).',
    site: /ü/g,
    replaceWith: 'u',
  },
  {
    id: 'extra-dieresis',
    label: 'ü',
    explain: 'The U here is silent, so it takes no ü.',
    site: new RegExp(`(?<=g)u${FRONT_VOWEL}`, 'g'),
    replaceWith: 'ü',
  },
];
