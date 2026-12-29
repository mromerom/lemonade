import lexicon from './content/lexicon.txt?raw';
import curriculum from './content/curriculum.txt?raw';
import vocabulary from './content/vocabulary.txt?raw';
import prompts from './content/exercises/prompts.txt?raw';
import proofread from './content/exercises/proofread.txt?raw';
import unitChecks from './content/exercises/unit-checks.txt?raw';
import type { LanguagePack, PlacementRung } from '../types';
import { DEMO_KNOWN, DEMO_LEARNING, demoHistory, weekLaterExamples } from './demoHistory';
import { rules } from './rules';
import { texts } from './texts';
import { sampleFor, sampleForEnglish } from './writingSamples';

/**
 * The first part of B1. The Plan Curricular doesn't order units within a
 * level, so this split is ours: connectors and the future come before the
 * subjunctive, which needs complex sentences (Collentine, 1995).
 */
const EARLY_B1 = ['b1-connectors', 'b1-future-conditional'];

/**
 * The tense ladder: where the learner says they are, in terms of what they can
 * talk about. Tenses are the hardest part of Spanish for English speakers, so
 * they make a recognisable yardstick. Each rung opens a range of units under
 * the recommended order, and counts the units below it as reached (a
 * placeholder until the mastery assessment exists).
 */
const PLACEMENTS: PlacementRung[] = [
  {
    id: 'none',
    label: 'I can’t say much',
    tenses: 'Start from the beginning.',
    reached: () => false,
    opens: (u) => u.level === 'A1',
  },
  {
    id: 'present',
    label: 'I can talk about what I do in the moment',
    tenses: 'The present tense.',
    reached: (u) => u.level === 'A1',
    opens: (u) => u.level === 'A1' || u.level === 'A2',
  },
  {
    id: 'past',
    label: 'I can talk about what I did and what I’m going to do',
    tenses: 'The *indefinido* and *ir a* + infinitive.',
    reached: (u) => u.level === 'A1' || ['a2-future-ir', 'a2-preterite'].includes(u.id),
    opens: (u) => u.level !== 'B1' || EARLY_B1.includes(u.id),
  },
  {
    id: 'story',
    label: 'I can talk about what I used to do, what I did, and what I’ve done',
    tenses: 'The *imperfecto*, the *indefinido* and the *pretérito perfecto*, and when to use each.',
    reached: (u) => u.level === 'A1' || u.level === 'A2',
    opens: () => true,
  },
];

/** Castilian Spanish: the rules (./rules.ts), plus its content and curriculum. */
export const spanish: LanguagePack = {
  ...rules,
  listed: true,

  content: { lexicon, curriculum, vocabulary, prompts, proofread, unitChecks },
  texts,

  curriculum: {
    placements: PLACEMENTS,
    // Shown whatever the order says: a sticking point at every level.
    alwaysOpen: ['a1-serestar'],
    // Until the learner passes a check, the demo learner has the A1 checkpoints.
    demoCheckpoints: (units) => units.filter((u) => u.level === 'A1').map((u) => u.id),
    tenseUnit: {
      present: 'a1-present',
      'pretérito indefinido': 'a2-preterite',
      'pretérito imperfecto': 'a2-imperfect',
      'pretérito perfecto': 'a2-perfect',
      'present subjunctive': 'b1-subjunctive',
      'imperfect subjunctive': 'b1-hypotheticals',
      pluperfect: 'a2-perfect',
      future: 'b1-future-conditional',
      conditional: 'b1-future-conditional',
    },
    areaUnit: { person: 'a1-present', preposition: 'a2-prepositions' },
    categoryArea: {
      'ser/estar': 'ser-estar',
      'missing word': 'missing-word',
    },
    areaLabel: {
      gender: 'gender',
      agreement: 'agreement',
      number: 'singular and plural',
      person: 'the right person',
      tense: 'tenses',
      'ser-estar': '*ser* and *estar*',
      accent: 'accents',
      spelling: 'spelling',
      'missing-word': 'missing words',
      preposition: 'prepositions',
    },
  },

  focus: {
    areas: {
      person: { title: 'Who’s doing it', body: 'Match the verb to its subject: *yo*, *tú*, *él/ella*, *nosotros*…' },
      tense: {
        title: 'Tenses',
        body: 'What was going on (*imperfecto*), what happened once (*indefinido*), what will happen (*futuro*).',
      },
      verbs: { title: 'Verb forms', body: 'The forms of the new verbs in this reading.' },
      gender: { title: 'Gender', body: 'Articles and adjectives take the gender of their noun: *un pastel*, *una bufanda roja*.' },
      number: { title: 'Singular and plural', body: 'Articles and adjectives take the number of their noun: *las naranjas caras*.' },
      agreement: { title: 'Agreement', body: 'Words that go together share gender and number.' },
      spelling: { title: 'Spelling', body: 'Common mix-ups like b/v, ll/y and c/z.' },
      accent: { title: 'Accent marks', body: 'Accents can change the meaning (*tomo*, *tomó*), so they’re worth getting right.' },
      vocabulary: { title: 'New words', body: 'Words from this reading that didn’t stick yet.' },
      sentences: { title: 'Building sentences', body: 'Word order and the small words that hold a sentence together.' },
      prepositions: {
        title: 'Prepositions',
        body: 'Small words like *a*, *en*, *de* and *con* rarely match English, and many verbs take their own: *pensar en*, *soñar con*.',
      },
      serestar: { title: '*Ser* and *estar*', body: '*Ser* for what something is like, *estar* for where it is and how it is right now.' },
      meaning: {
        title: 'Reading for meaning',
        body: 'Look past the words to what the paragraph tells you: why things happen, what people feel.',
      },
    },
    fromCategory: {
      person: 'person',
      tense: 'tense',
      'ser/estar': 'serestar',
      'ser-estar': 'serestar',
      'missing-word': 'sentences',
      gender: 'gender',
      number: 'number',
      agreement: 'agreement',
      spelling: 'spelling',
      accent: 'accent',
      preposition: 'prepositions',
      'word choice': 'vocabulary',
      'word order': 'sentences',
      'missing word': 'sentences',
      meaning: 'meaning',
    },
    practice: {
      person: { topic: 'present' },
      tense: { topic: 'past' },
      verbs: { addon: 'irregular' },
      serestar: { topic: 'serestar' },
      prepositions: { proofread: true },
      gender: { addon: 'gender' },
      number: { addon: 'adjectives' },
      agreement: { addon: 'adjectives' },
      accent: { addon: 'accents' },
      spelling: { proofread: true },
      sentences: { proofread: true },
    },
  },

  phrases: {
    levelsFrom: 'the Plan Curricular del Instituto Cervantes',
    exam: 'an exam such as the DELE',
    story: 'La historia',
    question: 'Pregunta',
    retelling: (narrator) => `${narrator} cuenta la historia`,
    answerNarrator: 'so answer with tú',
    howDoYouSay: (gloss) => `¿Cómo se dice «${gloss}» en español?`,
    inLanguage: 'En español',
    answerBox: { short: 'Una o dos palabras', sentence: 'Una frase corta' },
    stressExample: '',
    dictionaryForms: {
      verb: 'This is the infinitive. The form you need depends on who does it and when.',
      noun: 'The singular, without its article.',
      adjective: 'The masculine singular: make it match your noun.',
      adverb: 'Adverbs don’t change form.',
    },
  },

  demo: {
    knownWords: DEMO_KNOWN,
    learningWords: DEMO_LEARNING,
    history: demoHistory,
    weekLater: weekLaterExamples,
    sampleFor,
    sampleForEnglish,
    dontKnow: 'No sé.',
    genderSlip: (answer) =>
      answer.replace(/\b(un|una|el|la)\b/i, (a) => ({ un: 'una', una: 'un', el: 'la', la: 'el' })[a.toLowerCase()] ?? a),
    sentence: 'Ayer fui al mercado y compré naranjas.',
  },
};
