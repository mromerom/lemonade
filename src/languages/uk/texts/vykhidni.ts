import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/vykhidni.txt?raw';

/** «Плани на вихідні» (A2): the story is in content/texts/vykhidni.txt; this file holds what it teaches. */
export const vykhidni: Text = {
  ...loadStory(raw, 'texts/vykhidni.txt'),
  targets: [
    {
      id: 'спочатку',
      kind: 'meaning',
      word: 'спочатку',
      gloss: 'first; at first',
      pre: {
        prompt: '“*Спочатку вони гулятимуть у парку.*” When will they walk in the park?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'at the end', note: "That's *наприкінці*." },
          { id: 'b', text: 'first', note: '*Спочатку … а потім*: first … and then.' },
          { id: 'c', text: 'again', note: "That's *знову*." },
          { id: 'd', text: 'as soon as possible', note: "That's *якнайшвидше*." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «first; at first» українською?',
        promptEn: 'How do you say “first; at first”?',
        accept: ['спочатку'],
      },
      match: ['спочатку'],
    },
    {
      id: 'якщо',
      kind: 'meaning',
      word: 'якщо',
      gloss: 'if',
      pre: {
        prompt: 'Як сказати «if» українською?',
        promptEn: 'How do you say "if"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'якого', note: '*Якого* is "which", in the genitive.' },
          { id: 'b', text: 'що', note: '*Що* is what, or that.' },
          {
            id: 'c',
            text: 'якщо',
            note: '*Якщо буде дощ*: if it rains. After *якщо*, Ukrainian uses the real future.',
          },
          { id: 'd', text: 'чи', note: '*Чи* is "whether", or opens a yes/no question.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «if» українською?',
        promptEn: 'How do you say “if”?',
        accept: ['якщо'],
      },
      match: ['якщо'],
    },
    {
      id: 'сніданок',
      kind: 'meaning',
      word: 'сніданок',
      gloss: 'breakfast',
      pre: {
        prompt: '“*Вона приготує сніданок.*” What will she make?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'lunch', note: "That's *обід*." },
          { id: 'b', text: 'dinner', note: "That's *вечеря*." },
          { id: 'c', text: 'a snowman', note: "That's *сніговик*." },
          {
            id: 'd',
            text: 'breakfast',
            note: '*Сніданок* is breakfast, *обід* lunch, *вечеря* dinner.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «breakfast» українською?',
        promptEn: 'How do you say “breakfast”?',
        accept: ['сніданок'],
      },
      match: ['сніданок'],
    },
    {
      id: 'гуляти-ми',
      kind: 'form',
      verb: 'гуляти',
      person: 'ми',
      tense: 'future',
      forms: {
        'я': 'гулятиму',
        'ти': 'гулятимеш',
        'він/вона': 'гулятиме',
        'ви': 'гулятимете',
        'вони': 'гулятимуть',
      },
      wrongForms: { 'гуляємо': 'present, ми', 'гуляли': 'past, plural' },
      pre: {
        prompt: 'Завтра ми ___ в парку. (one word)',
        promptEn: "Tomorrow we'll walk in the park.",
        options: [
          {
            id: 'a',
            text: 'гулятимемо',
            note: 'One-word future: *гуляти + мемо*. *Будемо гуляти* means the same.',
          },
          { id: 'b', text: 'гулятимуть', note: "That's the *вони* form." },
          { id: 'c', text: 'гуляємо', note: "That's the present." },
          { id: 'd', text: 'гуляли', note: "That's the past." },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: 'Завтра ми ___ в парку. (one word)',
        promptEn: "Tomorrow we'll walk in the park.",
        accept: ['гулятимемо', 'гулятимем', 'будемо гуляти'],
      },
      match: ['гулятимемо'],
      area: 'tense',
      unit: 'a1-future',
    },
    {
      id: 'бути-я',
      kind: 'form',
      verb: 'бути',
      person: 'я',
      tense: 'future',
      forms: { 'ти': 'будеш', 'він/вона': 'буде', 'ми': 'будем', 'ви': 'будете', 'вони': 'будуть' },
      wrongForms: { 'будемо': 'future, ми', 'був': 'past, masculine' },
      pre: {
        prompt: 'У суботу я не ___ працювати.',
        promptEn: "On Saturday I won't be working.",
        options: [
          { id: 'a', text: 'буде', note: "That's the *він/вона* form." },
          { id: 'b', text: 'буду', note: '*Я буду* + infinitive.' },
          { id: 'c', text: 'був', note: "That's the past." },
          { id: 'd', text: 'будемо', note: "That's the *ми* form." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'У суботу я не ___ працювати.',
        promptEn: "On Saturday I won't be working.",
        accept: ['буду'],
      },
      match: ['буду'],
      area: 'tense',
      unit: 'a1-future',
    },
    {
      id: 'мама-singular',
      kind: 'form',
      verb: 'мама',
      person: 'singular',
      tense: 'dative',
      forms: { plural: 'мамам' },
      wrongForms: {
        'мама': 'nominative singular',
        'маму': 'accusative singular',
        'мамою': 'instrumental singular',
      },
      pre: {
        prompt: 'Я допоможу ___ в саду.',
        promptEn: "I'll help Mom in the garden.",
        options: [
          { id: 'a', text: 'маму', note: "That's the accusative. *Допомагати* takes the dative." },
          { id: 'b', text: 'мама', note: "That's the dictionary form." },
          { id: 'c', text: 'мамі', note: '*Допомогти* + dative: you give help *to* someone.' },
          { id: 'd', text: 'мамою', note: 'That\'s the instrumental: "with Mom".' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Я допоможу ___ в саду.',
        promptEn: "I'll help Mom in the garden.",
        accept: ['мамі'],
      },
      match: ['мамі'],
      area: 'dative',
      unit: 'a2-dative',
    },
  ],
};
