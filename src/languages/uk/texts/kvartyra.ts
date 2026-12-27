import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/kvartyra.txt?raw';

/** «Нова квартира» (A2): the story is in content/texts/kvartyra.txt; this file holds what it teaches. */
export const kvartyra: Text = {
  ...loadStory(raw, 'texts/kvartyra.txt'),
  targets: [
    {
      id: 'меблі',
      kind: 'meaning',
      word: 'меблі',
      gloss: 'furniture',
      pre: {
        prompt: 'Як сказати «furniture» українською?',
        promptEn: 'How do you say "furniture"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'мебель', note: "That's the Russian word. In Ukrainian it's *меблі*." },
          { id: 'b', text: 'меблі', note: '*Меблі* is always plural: *нові меблі*.' },
          { id: 'c', text: 'медалі', note: '*Медалі* are medals.' },
          { id: 'd', text: 'модель', note: '*Модель* is a model.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «furniture» українською?',
        promptEn: 'How do you say “furniture”?',
        accept: ['меблі'],
      },
      match: ['меблів'],
    },
    {
      id: 'затишно',
      kind: 'meaning',
      word: 'затишно',
      gloss: 'cozy',
      pre: {
        prompt: '“*У квартирі затишно.*” What is it like?',
        promptLang: 'en',
        options: [
          {
            id: 'a',
            text: 'quiet',
            note: "That's *тихо*. The words are related, but *затишно* is about comfort.",
          },
          { id: 'b', text: 'crowded', note: "That's *тісно*." },
          { id: 'c', text: 'cozy', note: '*Затишно*: cozy, from *тиша* (quiet).' },
          { id: 'd', text: 'cold', note: "That's *холодно*." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «cozy» українською?',
        promptEn: 'How do you say “cozy”?',
        accept: ['затишно'],
      },
      match: ['затишно'],
    },
    {
      id: 'підлога',
      kind: 'meaning',
      word: 'підлога',
      gloss: 'floor (of a room)',
      pre: {
        prompt: '“*Він спить на підлозі.*” Where does he sleep?',
        promptLang: 'en',
        options: [
          {
            id: 'a',
            text: 'on the first floor',
            note: 'A floor of a building is *поверх*. *Підлога* is what you stand on.',
          },
          { id: 'b', text: 'on the ceiling', note: "That's *на стелі*." },
          { id: 'c', text: 'on a shelf', note: "That's *на полиці*." },
          {
            id: 'd',
            text: 'on the floor',
            note: '*Підлога* is the floor under your feet; *поверх* is a story of a building.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «floor (of a room)» українською?',
        promptEn: 'How do you say “floor (of a room)”?',
        accept: ['підлога'],
      },
      match: ['підлозі'],
    },
    {
      id: 'меблі-plural',
      kind: 'form',
      verb: 'меблі',
      person: 'plural',
      tense: 'genitive',
      forms: {},
      wrongForms: { 'меблі': 'nominative plural', 'меблям': 'dative plural', 'меблями': 'instrumental plural' },
      pre: {
        prompt: 'У мене ще немає ___.',
        promptEn: 'I have no furniture yet.',
        options: [
          { id: 'a', text: 'меблів', note: '*Немає* + genitive; in the plural, *-ів*.' },
          {
            id: 'b',
            text: 'меблі',
            note: "That's the dictionary form. *Немає* takes the genitive.",
          },
          { id: 'c', text: 'меблями', note: 'That\'s the instrumental: "with furniture".' },
          { id: 'd', text: 'меблям', note: "That's the dative." },
        ],
        correctOptionId: 'a',
      },
      post: { prompt: 'У мене ще немає ___.', promptEn: 'I have no furniture yet.', accept: ['меблів'] },
      match: ['меблів'],
      area: 'genitive',
      unit: 'a2-genitive',
    },
    {
      id: 'місто-singular',
      kind: 'form',
      verb: 'місто',
      person: 'singular',
      tense: 'genitive',
      forms: { plural: 'міст' },
      wrongForms: { 'місто': 'nominative singular', 'місті': 'locative singular' },
      pre: {
        prompt: 'Квартира в центрі ___.',
        promptEn: 'The apartment is in the city center.',
        options: [
          {
            id: 'a',
            text: 'місто',
            note: 'That\'s the dictionary form; "of the city" is genitive.',
          },
          { id: 'b', text: 'міста', note: '"Center *of the city*": genitive, *-о → -а*.' },
          { id: 'c', text: 'місті', note: "That's the locative, for *in* a city." },
          { id: 'd', text: 'місця', note: '*Місця* is from *місце*, a place.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Квартира в центрі ___.',
        promptEn: 'The apartment is in the city center.',
        accept: ['міста'],
      },
      match: ['міста'],
      area: 'genitive',
      unit: 'a2-genitive',
    },
    {
      id: 'сестра-singular',
      kind: 'form',
      verb: 'сестра',
      person: 'singular',
      tense: 'instrumental',
      forms: { plural: 'сестрами' },
      wrongForms: {
        'сестра': 'nominative singular',
        'сестри': 'genitive singular',
        'сестру': 'accusative singular',
      },
      pre: {
        prompt: 'Я поїхав до магазину разом із ___.',
        promptEn: 'I went to the store with my sister.',
        options: [
          { id: 'a', text: 'сестра', note: "That's the dictionary form." },
          { id: 'b', text: 'сестру', note: "That's the accusative, for an object." },
          {
            id: 'c',
            text: 'сестрою',
            note: '*З / із* meaning "with" takes the instrumental: *-ою*.',
          },
          {
            id: 'd',
            text: 'сестри',
            note: 'That\'s the genitive. *З* takes it when it means "from".',
          },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Я поїхав до магазину разом із ___.',
        promptEn: 'I went to the store with my sister.',
        accept: ['сестрою'],
      },
      match: ['сестрою'],
      area: 'instrumental',
      unit: 'a2-instrumental',
    },
  ],
};
