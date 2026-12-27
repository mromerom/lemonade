import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/rynok.txt?raw';

/** «На ринку» (A1): the story is in content/texts/rynok.txt; this file holds what it teaches. */
export const rynok: Text = {
  ...loadStory(raw, 'texts/rynok.txt'),
  targets: [
    {
      id: 'дорогий',
      kind: 'meaning',
      word: 'дорогий',
      gloss: 'expensive; dear',
      pre: {
        prompt: '“*Яблука дуже дорогі.*” What are the apples like?',
        promptLang: 'en',
        options: [
          {
            id: 'a',
            text: 'dear (beloved)',
            note: '*Дорогий* does mean dear too, as in *дорогий друже*. Apples at the market are just expensive.',
          },
          {
            id: 'b',
            text: 'expensive',
            note: '*Дорогий* covers both "expensive" and "dear", like *caro* in Spanish.',
          },
          { id: 'c', text: 'roads', note: "That's *дороги*, with *и*: one letter apart." },
          { id: 'd', text: 'ripe', note: "That's *стиглі*." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «expensive; dear» українською?',
        promptEn: 'How do you say “expensive; dear”?',
        accept: ['дорогий'],
      },
      match: ['дорогі'],
    },
    {
      id: 'завжди',
      kind: 'meaning',
      word: 'завжди',
      gloss: 'always',
      pre: {
        prompt: 'Як сказати «always» українською?',
        promptEn: 'How do you say "always"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'завтра', note: '*Завтра* is tomorrow.' },
          { id: 'b', text: 'зазвичай', note: '*Зазвичай* is usually.' },
          {
            id: 'c',
            text: 'завжди',
            note: '*Завжди*: always. Note the *в* and *ж* in the middle.',
          },
          { id: 'd', text: 'назавжди', note: '*Назавжди* is forever.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «always» українською?',
        promptEn: 'How do you say “always”?',
        accept: ['завжди'],
      },
      match: ['завжди'],
    },
    {
      id: 'смачно',
      kind: 'meaning',
      word: 'смачно',
      gloss: 'delicious',
      pre: {
        prompt: '“*Лесю, це дуже смачно!*” What does he say?',
        promptLang: 'en',
        options: [
          { id: 'a', text: "It's funny!", note: "That's *смішно*." },
          { id: 'b', text: "It's expensive!", note: "That's *дорого*." },
          { id: 'c', text: "It's sad!", note: "That's *сумно*." },
          {
            id: 'd',
            text: "It's delicious!",
            note: '*Смачно*: tasty. *Смачного!* is how you wish someone a good meal.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «delicious» українською?',
        promptEn: 'How do you say “delicious”?',
        accept: ['смачно'],
      },
      match: ['смачно'],
    },
    {
      id: 'картопля-singular',
      kind: 'form',
      verb: 'картопля',
      person: 'singular',
      tense: 'accusative',
      forms: {},
      wrongForms: { 'картопля': 'nominative singular' },
      pre: {
        prompt: 'Я купую ___ й капусту.',
        promptEn: 'I buy potatoes and cabbage.',
        options: [
          {
            id: 'a',
            text: 'картоплю',
            note: "*Картопля* is singular even when you buy a lot. It ends in *-ю* here because it's what you buy; the accusative unit explains it.",
          },
          { id: 'b', text: 'картину', note: '*Картина* is a painting.' },
          { id: 'c', text: 'цибулю', note: '*Цибуля* is onion.' },
          { id: 'd', text: 'рибу', note: '*Риба* is fish.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: 'Я купую ___ й капусту.',
        promptEn: 'I buy potatoes and cabbage.',
        accept: ['картоплю'],
      },
      match: ['картоплю'],
      area: 'accusative',
      unit: 'a1-accusative',
      endings: 'any',
    },
    {
      id: 'ринок-singular',
      kind: 'form',
      verb: 'ринок',
      person: 'singular',
      tense: 'nominative',
      forms: { plural: 'ринки' },
      pre: {
        prompt: 'Щосуботи я йду на ___.',
        promptEn: 'Every Saturday I go to the market.',
        options: [
          { id: 'a', text: 'ранок', note: '*Ранок* is morning. One letter away.' },
          {
            id: 'b',
            text: 'ринок',
            note: "*На ринок* is to the market. When you're already there, it's *на ринку*.",
          },
          { id: 'c', text: 'рахунок', note: '*Рахунок* is a bill.' },
          { id: 'd', text: 'вокзал', note: '*Вокзал* is a train station.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Щосуботи я йду на ___.',
        promptEn: 'Every Saturday I go to the market.',
        accept: ['ринок'],
      },
      match: ['ринок'],
      area: 'accusative',
      unit: 'a1-accusative',
      endings: 'any',
    },
    {
      id: 'купувати-він-вона',
      kind: 'form',
      verb: 'купувати',
      person: 'він/вона',
      tense: 'present',
      forms: { 'я': 'купую', 'ти': 'купуєш', 'ми': 'купуємо', 'ви': 'купуєте', 'вони': 'купують' },
      wrongForms: { 'купуєм': 'present, ми' },
      pre: {
        prompt: 'Леся ___ груші.',
        promptEn: 'Lesia is buying pears.',
        options: [
          { id: 'a', text: 'купуває', note: '*-увати* verbs drop *-ува-* before the ending.' },
          { id: 'b', text: 'купую', note: "That's the *я* form." },
          { id: 'c', text: 'купує', note: '*Купувати → купує*: *-ува-* drops.' },
          { id: 'd', text: 'купають', note: '*Купають* is from *купати*: they bathe someone.' },
        ],
        correctOptionId: 'c',
      },
      post: { prompt: 'Леся ___ груші.', promptEn: 'Lesia is buying pears.', accept: ['купує'] },
      match: ['купує'],
      area: 'person',
      unit: 'a1-irregular',
    },
  ],
};
