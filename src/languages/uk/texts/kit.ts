import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/kit.txt?raw';

/** «Кіт на сходах» (A1): the story is in content/texts/kit.txt; this file holds what it teaches. */
export const kit: Text = {
  ...loadStory(raw, 'texts/kit.txt'),
  targets: [
    {
      id: 'сходи',
      kind: 'meaning',
      word: 'сходи',
      gloss: 'stairs',
      pre: {
        prompt: 'Як сказати «stairs» українською?',
        promptEn: 'How do you say "stairs"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'схід', note: '*Схід* is the east, or sunrise.' },
          { id: 'b', text: 'сходи', note: '*Сходи* only exists in the plural, like "stairs".' },
          { id: 'c', text: 'сходити', note: '*Сходити* is a verb, to go down.' },
          { id: 'd', text: 'ходи', note: '*Ходи* means "come!" or "walks".' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «stairs» українською?',
        promptEn: 'How do you say “stairs”?',
        accept: ['сходи'],
      },
      match: ['сходах'],
    },
    {
      id: 'голодний',
      kind: 'meaning',
      word: 'голодний',
      gloss: 'hungry',
      pre: {
        prompt: '“*Він голодний.*” What does *голодний* mean?',
        promptLang: 'en',
        options: [
          {
            id: 'a',
            text: 'cold',
            note: "That's *холодний*, with *х*. One letter apart, and the most common mix-up in this story.",
          },
          { id: 'b', text: 'main', note: "That's *головний*." },
          {
            id: 'c',
            text: 'hungry',
            note: '*Голодний*, with *г*, is hungry. *Холодний*, with *х*, is cold.',
          },
          { id: 'd', text: 'loud', note: "That's *голосний*." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «hungry» українською?',
        promptEn: 'How do you say “hungry”?',
        accept: ['голодний'],
      },
      match: ['голодний'],
    },
    {
      id: 'сусідка',
      kind: 'meaning',
      word: 'сусідка',
      gloss: 'neighbor (a woman)',
      pre: {
        prompt: '“*Він питає сусідку.*” Who does he ask?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'a sister', note: "That's *сестра*." },
          { id: 'b', text: 'a friend', note: "That's *подруга*." },
          { id: 'c', text: 'a judge', note: "That's *суддя*." },
          {
            id: 'd',
            text: 'a neighbor',
            note: '*Сусідка* is a female neighbor; a man is *сусід*.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «neighbor (a woman)» українською?',
        promptEn: 'How do you say “neighbor (a woman)”?',
        accept: ['сусідка'],
      },
      match: ['сусідка'],
    },
    {
      id: 'мій-feminine',
      kind: 'form',
      verb: 'мій',
      person: 'feminine',
      tense: 'nominative',
      forms: { masculine: 'мій', neuter: 'моє', plural: 'мої' },
      pre: {
        prompt: '___ квартира маленька.',
        promptEn: 'My apartment is small.',
        options: [
          { id: 'a', text: 'Моя', note: '*Квартира* ends in *-а*: feminine, *моя*.' },
          { id: 'b', text: 'Мій', note: '*Мій* is for masculine nouns, like *кіт*.' },
          { id: 'c', text: 'Моє', note: '*Моє* is for neuter nouns, like *місто*.' },
          { id: 'd', text: 'Мої', note: '*Мої* is for plurals.' },
        ],
        correctOptionId: 'a',
      },
      post: { prompt: '___ квартира маленька.', promptEn: 'My apartment is small.', accept: ['Моя'] },
      match: ['моя'],
      area: 'gender',
      unit: 'a1-gender',
    },
    {
      id: 'кіт-singular',
      kind: 'form',
      verb: 'кіт',
      person: 'singular',
      tense: 'genitive',
      forms: { plural: 'котів' },
      wrongForms: { 'кіт': 'nominative singular', 'коти': 'nominative plural' },
      pre: {
        prompt: 'Я бачу на сходах ___.',
        promptEn: 'I see a cat on the stairs.',
        options: [
          { id: 'a', text: 'кита', note: '*Кит*, with *и*, is a whale. One letter away.' },
          {
            id: 'b',
            text: 'кота',
            note: '*Кіт* turns into *кота* here because the cat is what you see. The accusative unit explains it.',
          },
          { id: 'c', text: 'собаку', note: '*Собака* is a dog.' },
          { id: 'd', text: 'сусідку', note: '*Сусідка* is a neighbor.' },
        ],
        correctOptionId: 'b',
      },
      post: { prompt: 'Я бачу на сходах ___.', promptEn: 'I see a cat on the stairs.', accept: ['кота'] },
      match: ['кота'],
      area: 'accusative',
      unit: 'a1-accusative',
      endings: 'any',
    },
    {
      id: 'поверх-singular',
      kind: 'form',
      verb: 'поверх',
      person: 'singular',
      tense: 'locative',
      forms: { plural: 'поверхах' },
      wrongForms: { 'поверх': 'nominative singular', 'поверхи': 'nominative plural' },
      pre: {
        prompt: 'Галина живе на першому ___.',
        promptEn: 'Halyna lives on the first floor.',
        options: [
          { id: 'a', text: 'поїзді', note: '*Поїзд* is a train.' },
          { id: 'b', text: 'балконі', note: '*Балкон* is a balcony.' },
          {
            id: 'c',
            text: 'поверсі',
            note: 'The dictionary form is *поверх*. It turns into *поверсі* after *на* for a place, which the locative unit explains.',
          },
          { id: 'd', text: 'будинку', note: '*Будинок* is the whole building.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Галина живе на першому ___.',
        promptEn: 'Halyna lives on the first floor.',
        accept: ['поверсі'],
      },
      match: ['поверсі'],
      area: 'locative',
      unit: 'a1-locative',
      endings: 'any',
    },
  ],
};
