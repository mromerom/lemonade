import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/andres-a2.txt?raw';

/**
 * "Andrés busca otro trabajo" (A2), the A2 version of "Andrés quiere emprender".
 * The story lives in src/content/texts/andres-a2.txt; this file holds the questions.
 * Option-writing guidelines are in mercado.ts.
 */
export const andresA2: Text = {
  ...loadStory(raw, 'texts/andres-a2.txt'),

  targets: [
    {
      id: 'trabajar-como',
      kind: 'form',
      verb: 'trabajar',
      person: 'yo',
      tense: 'present',
      forms: { yo: 'trabajo', tú: 'trabajas', 'él/ella': 'trabaja', nosotros: 'trabajamos', 'ellos/ellas': 'trabajan' },
      pre: {
        prompt: '(Yo) ___ como ingeniero de software.',
        promptEn: 'I work as a software engineer. (trabajar = to work)',
        options: [
          { id: 'a', text: 'trabaja' },
          {
            id: 'b', text: 'trabajo',
            note: '*Trabajo* is the *yo* form of *trabajar*. It’s also the noun “job”: *mi trabajo es aburrido*.',
          },
          { id: 'c', text: 'trabajé', note: '*Trabajé* is the past: “I worked”.' },
          { id: 'd', text: 'trabajan' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '(Yo) ___ como ingeniero de software. (trabajar)',
        promptEn: 'I work as a software engineer.',
        accept: ['trabajo'],
      },
      match: ['trabaja', 'trabajo'],
      evidenceHint: 'como',
    },
    {
      id: 'sueldo',
      kind: 'meaning',
      word: 'sueldo',
      gloss: 'salary, pay',
      pre: {
        prompt: '¿Cómo se dice «salary» en español?',
        promptEn: 'How do you say “salary” in Spanish?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'suelo', note: '*Suelo* is the floor, or the ground.' },
          {
            id: 'b', text: 'sueldo',
            note: '*Sueldo* is the money you earn at a job. Andrés’s is good: *el sueldo es bueno*.',
          },
          { id: 'c', text: 'sudor', note: '*Sudor* is sweat.' },
          { id: 'd', text: 'sello', note: '*Sello* is a stamp.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «salary» en español?',
        promptEn: 'How do you say “salary” in Spanish?',
        accept: ['sueldo', 'el sueldo', 'salario'],
      },
      match: ['sueldo'],
    },
    {
      id: 'aburrido',
      kind: 'meaning',
      word: 'aburrido',
      gloss: 'boring',
      pre: {
        prompt: '«Su trabajo es aburrido.» ¿Qué significa «aburrido»?',
        promptEn: '“His job is aburrido.” What does “aburrido” mean?',
        options: [
          {
            id: 'a', text: 'boring',
            note: 'With *ser*, *aburrido* means boring: *su trabajo es aburrido*. With *estar* it means bored: *Andrés está aburrido*.',
          },
          { id: 'b', text: 'difficult', note: '“Difficult” is *difícil*.' },
          { id: 'c', text: 'badly paid', note: 'That would be *mal pagado*. His salary is actually good.' },
          { id: 'd', text: 'far away', note: '“Far away” is *lejos*.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «boring» en español?',
        promptEn: 'How do you say “boring” in Spanish? (any form)',
        accept: ['aburrido', 'aburrida', 'aburridos', 'aburridas'],
      },
      match: ['aburrido'],
    },
    {
      id: 'gustar-plural',
      unit: 'a1-gustar',
      kind: 'form',
      verb: 'gustar',
      person: 'ellos/ellas',
      tense: 'present',
      forms: { 'él/ella': 'gusta', 'ellos/ellas': 'gustan' },
      pre: {
        prompt: 'No me ___ las reuniones largas.',
        promptEn: 'I don’t like long meetings. (gustar = to be pleasing)',
        options: [
          {
            id: 'a', text: 'gusta',
            note: 'With *gustar*, the verb agrees with what’s liked, not with the person. *Las reuniones* is plural, so it’s *gustan*.',
          },
          { id: 'b', text: 'gusto', note: '*Gusto* is the *yo* form, or the noun “taste”. With *gustar*, the verb agrees with what’s liked: *las reuniones* → *gustan*.' },
          {
            id: 'c', text: 'gustan',
            note: 'What’s liked is the subject of *gustar*, so the verb agrees with it: *las reuniones* (plural) → *gustan*.',
          },
          { id: 'd', text: 'gustamos', note: '*Gustamos* means “we are liked”.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'No me ___ las reuniones largas. (gustar)',
        promptEn: 'I don’t like long meetings.',
        accept: ['gustan'],
      },
      match: ['gustan'],
    },
    {
      id: 'montar',
      kind: 'meaning',
      word: 'montas',
      gloss: 'set up (a business)',
      pre: {
        prompt: '«¿Por qué no montas tu empresa?» ¿Qué significa «montas»?',
        promptEn: '“Why don’t you montas your own company?” What does “montas” mean?',
        options: [
          {
            id: 'a', text: 'ride',
            note: '*Montar* can mean “to ride” (*montar en bici*), but you don’t ride a company.',
          },
          {
            id: 'b', text: 'set up',
            note: '*Montar una empresa* is to set up a company. *Montar* also means to put together, like furniture.',
          },
          { id: 'c', text: 'sell', note: '“Sell” is *vender*.' },
          { id: 'd', text: 'show', note: '“Show” is *mostrar*. It looks similar.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to set up» (a business) en español?',
        promptEn: 'How do you say “to set up” (a business) in Spanish? (the infinitive)',
        accept: ['montar', 'crear', 'fundar'],
      },
      match: ['montas'],
    },
    {
      id: 'ir-a-yo',
      unit: 'a2-future-ir',
      kind: 'form',
      verb: 'ir',
      person: 'yo',
      tense: 'present',
      forms: { yo: 'voy', tú: 'vas', 'él/ella': 'va', nosotros: 'vamos', 'ellos/ellas': 'van' },
      pre: {
        prompt: 'Por las tardes, (yo) ___ a trabajar en mi proyecto.',
        promptEn: 'In the evenings, I’m going to work on my project. (ir a + infinitive = going to)',
        options: [
          { id: 'a', text: 'va' },
          {
            id: 'b', text: 'voy',
            note: 'Plans use the present of *ir a* + infinitive: *voy a trabajar* = I’m going to work.',
          },
          { id: 'c', text: 'iré', note: '*Iré* is the simple future: *iré a trabajar* means “I will go to work”, a different sentence.' },
          { id: 'd', text: 'vamos' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Por las tardes, (yo) ___ a trabajar en mi proyecto. (ir)',
        promptEn: 'In the evenings, I’m going to work on my project.',
        accept: ['voy'],
      },
      match: ['va', 'voy'],
      evidenceHint: 'trabajar en',
    },
  ],
};
