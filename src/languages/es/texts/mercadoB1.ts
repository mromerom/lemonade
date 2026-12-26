import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/mercado-b1.txt?raw';

/**
 * "Aquel sábado en el mercado" (B1), the B1 version of "Un sábado en el mercado".
 * The story lives in src/content/texts/mercado-b1.txt; this file holds the questions.
 * Option-writing guidelines are in mercado.ts.
 */
export const mercadoB1: Text = {
  ...loadStory(raw, 'texts/mercado-b1.txt'),

  targets: [
    {
      id: 'crecer',
      kind: 'meaning',
      word: 'creció',
      gloss: 'grew up',
      pre: {
        prompt: '«Vive en Barcelona, pero creció en un pueblo.» ¿Qué significa «creció»?',
        promptEn: '“She lives in Barcelona, but she creció in a town.” What does “creció” mean?',
        options: [
          { id: 'a', text: 'believed', note: '“Believed” is *creyó*, from *creer*. *Creció* is from *crecer*, with a c.' },
          { id: 'b', text: 'created', note: '“Created” is *creó*, from *crear*.' },
          {
            id: 'c', text: 'grew up',
            note: '*Creció* is the *indefinido* of *crecer* (to grow, to grow up): she spent her childhood in the town.',
          },
          { id: 'd', text: 'crossed', note: '“Crossed” is *cruzó*, from *cruzar*.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: '¿Cómo se dice «to grow up» en español?',
        promptEn: 'How do you say “to grow up” in Spanish? (the infinitive)',
        accept: ['crecer'],
      },
      match: ['creció', 'crecí'],
    },
    {
      id: 'ir-imperfecto',
      kind: 'form',
      verb: 'ir',
      person: 'yo',
      tense: 'pretérito imperfecto',
      forms: { yo: 'iba', tú: 'ibas', 'él/ella': 'iba', nosotros: 'íbamos', 'ellos/ellas': 'iban' },
      wrongForms: {
        fui: '*indefinido*, for one completed event. *Todos los sábados* is a habit, so the *imperfecto*',
        voy: 'present. *Cuando era pequeña* puts it in the past',
      },
      pre: {
        prompt: 'Cuando era pequeña, todos los sábados ___ al mercado con mi abuelo.',
        promptEn: 'When I was little, every Saturday I went to the market with my grandfather. (ir = to go)',
        options: [
          {
            id: 'a', text: 'fui',
            note: '*Fui* is the *indefinido*, for one finished event (“I went, once”). *Todos los sábados* is something that happened again and again, so the *imperfecto*: *iba*.',
          },
          {
            id: 'b', text: 'iba',
            note: '*Iba* is the *imperfecto* of *ir*. It’s for habits in the past: *todos los sábados iba* = every Saturday I used to go.',
          },
          { id: 'c', text: 'voy', note: '*Voy* is the present. *Cuando era pequeña* puts the sentence in the past.' },
          { id: 'd', text: 'iría', note: '*Iría* is the conditional: “I would go”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Cuando era pequeña, todos los sábados ___ al mercado con mi abuelo. (ir)',
        promptEn: 'When I was little, every Saturday I went to the market with my grandfather.',
        accept: ['iba'],
      },
      match: ['iba'],
      evidenceHint: 'todos los sábados',
    },
    {
      id: 'oler',
      kind: 'meaning',
      word: 'olía a',
      gloss: 'smelled of',
      pre: {
        prompt: '«El mercado olía a pan recién hecho.» ¿Qué significa «olía a»?',
        promptEn: '“The market olía a fresh bread.” What does “olía a” mean?',
        options: [
          {
            id: 'a', text: 'smelled of',
            note: '*Olía* is the *imperfecto* of *oler* (to smell), and *oler* a is “to smell of”: the market smelled of fresh bread.',
          },
          { id: 'b', text: 'heard', note: '“Heard” is *oía*, from *oír*. It looks close, but there’s no l.' },
          { id: 'c', text: 'sounded like', note: '“Sounded like” is *sonaba* a.' },
          { id: 'd', text: 'tasted of', note: '“Tasted of” is *sabía a*, from *saber*.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «to smell of» en español?',
        promptEn: 'How do you say “to smell of” in Spanish? (the infinitive)',
        accept: ['oler a'],
        traps: { oír: '*Oír* is “to hear”. To smell is *oler*.' },
      },
      match: ['olía'],
    },
    {
      id: 'dar-preterite',
      kind: 'form',
      verb: 'dar',
      person: 'él/ella',
      tense: 'pretérito indefinido',
      forms: { yo: 'di', tú: 'diste', 'él/ella': 'dio', nosotros: 'dimos', 'ellos/ellas': 'dieron' },
      wrongForms: {
        daba: '*imperfecto*, for background or habits. Here it’s one completed action in a series (*vio*, *se quitó…*), so the *indefinido*',
        da: 'present. The other verbs in the sentence (*vio*, *se quitó*) are in the past',
      },
      pre: {
        prompt: 'La vendedora me vio temblando, se quitó su bufanda roja y me la ___.',
        promptEn: 'The seller saw me shivering, took off her red scarf and gave it to me. (dar = to give)',
        options: [
          {
            id: 'a', text: 'daba',
            note: '*Daba* is the *imperfecto*, for background or habits. This is the last of a series of completed actions (*vio*, *se quitó…*), so the *indefinido*: *dio*.',
          },
          { id: 'b', text: 'da', note: '*Da* is the present. The other verbs (*vio*, *se quitó*) are in the past.' },
          {
            id: 'c', text: 'dio',
            note: '*Dio* is the *indefinido* of *dar*, for one completed action, like the verbs before it: *vio*, *se quitó*, *dio*. No accent: one syllable.',
          },
          { id: 'd', text: 'di', note: '*Di* is *yo*: “I gave”. The seller is the one giving.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'La vendedora me vio temblando, se quitó su bufanda roja y me la ___. (dar)',
        promptEn: 'The seller saw me shivering, took off her red scarf and gave it to me.',
        accept: ['dio'],
        traps: { dió: '*Dio* has no accent: it’s one syllable.' },
      },
      match: ['dio'],
    },
    {
      id: 'temblar',
      kind: 'meaning',
      word: 'temblando',
      gloss: 'shivering, trembling',
      pre: {
        prompt: '«La vendedora vio a Lucía temblando.» ¿Qué significa «temblando»?',
        promptEn: '“The seller saw Lucía temblando.” What does “temblando” mean?',
        options: [
          { id: 'a', text: 'crying', note: '“Crying” is *llorando*.' },
          {
            id: 'b', text: 'shivering',
            note: '*Temblando* is the gerund of *temblar* (to shake, to shiver). It was cold, and Lucía was shivering.',
          },
          { id: 'c', text: 'early', note: '“Early” is *temprano*. It starts the same way, but it isn’t a verb.' },
          { id: 'd', text: 'waiting', note: '“Waiting” is *esperando*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to shiver» en español?',
        promptEn: 'How do you say “to shiver” (or “to tremble”) in Spanish? (the infinitive)',
        accept: ['temblar'],
      },
      match: ['temblando'],
    },
    {
      id: 'acordarse-subj',
      kind: 'form',
      verb: 'acordarse',
      person: 'ellos/ellas',
      tense: 'present subjunctive',
      forms: { yo: 'acuerde', tú: 'acuerdes', 'él/ella': 'acuerde', nosotros: 'acordemos', 'ellos/ellas': 'acuerden' },
      wrongForms: {
        acuerdan: 'present indicative. After *me gusta que*, Spanish uses the subjunctive',
        acordaron: '*indefinido*. *Todavía* (still) is about now, and after *me gusta que* comes the present subjunctive',
      },
      pre: {
        prompt: 'Me gusta que los vendedores todavía se ___ de mi abuelo.',
        promptEn: 'I like that the sellers still remember my grandfather. (acordarse de = to remember)',
        options: [
          {
            id: 'a', text: 'acuerdan',
            note: '*Acuerdan* is the present indicative. After *me gusta que*, Spanish uses the subjunctive: *se acuerden*.',
          },
          {
            id: 'b', text: 'acuerden',
            note: 'After a feeling like *me gusta que*, the verb goes in the subjunctive. For *-ar* verbs it swaps a for e: *acuerdan* → *acuerden*.',
          },
          { id: 'c', text: 'acordaron', note: '*Acordaron* is the *indefinido*. *Todavía* (still) is about now.' },
          { id: 'd', text: 'acuerde', note: '*Acuerde* is singular. *Los vendedores* is plural: *acuerden*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Me gusta que los vendedores todavía se ___ de mi abuelo. (acordarse)',
        promptEn: 'I like that the sellers still remember my grandfather.',
        accept: ['acuerden'],
      },
      match: ['acuerden'],
    },
  ],
};
