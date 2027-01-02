import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/kava.txt?raw';

/** «Кава й кіт» (A1): the story is in content/texts/kava.txt; this file holds what it teaches. */
export const kava: Text = {
  ...loadStory(raw, 'texts/kava.txt'),
  targets: [
    {
      id: 'тут',
      kind: 'meaning',
      word: 'тут',
      gloss: 'here',
      pre: {
        prompt: 'Як сказати «here» українською?',
        promptEn: 'How do you say "here"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'там', note: '*Там* is there.' },
          { id: 'b', text: 'тут', note: '*Тут* is here, *там* is there.' },
          { id: 'c', text: 'тому', note: "*Тому* is so, or that's why." },
          { id: 'd', text: 'туди', note: '*Туди* is to there.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «here» українською?',
        promptEn: 'How do you say “here”?',
        accept: ['тут'],
      },
      match: ['тут'],
    },
    {
      id: 'вікно',
      kind: 'meaning',
      word: 'вікно',
      gloss: 'window',
      pre: {
        prompt: 'Як сказати «window» українською?',
        promptEn: 'How do you say "window"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'вино', note: '*Вино*, without the *к*, is wine.' },
          { id: 'b', text: 'відро', note: '*Відро* is a bucket.' },
          { id: 'c', text: 'вікно', note: "*Вікно* ends in *-о*, so it's neuter: *моє вікно*." },
          { id: 'd', text: 'вінок', note: '*Вінок* is a wreath.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «window» українською?',
        promptEn: 'How do you say “window”?',
        accept: ['вікно'],
      },
      match: ['вікно'],
    },
    {
      id: 'неділя',
      kind: 'meaning',
      word: 'неділя',
      gloss: 'Sunday',
      pre: {
        prompt: '“*Сьогодні неділя.*” What day is it?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'Monday', note: "That's *понеділок*: the day after *неділя*." },
          { id: 'b', text: 'Saturday', note: "That's *субота*." },
          { id: 'c', text: 'Friday', note: "That's *п'ятниця*." },
          {
            id: 'd',
            text: 'Sunday',
            note: '*Неділя* is Sunday. In Russian, the similar word means week.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «Sunday» українською?',
        promptEn: 'How do you say “Sunday”?',
        accept: ['неділя'],
      },
      match: ['неділя'],
    },
    {
      id: 'кава',
      kind: 'meaning',
      word: 'кава',
      gloss: 'coffee',
      pre: {
        prompt: "“*Кава вже готова.*” What's ready?",
        promptLang: 'en',
        options: [
          {
            id: 'a',
            text: 'the coffee',
            note: "*Кава*: coffee. *Кава* is feminine, so it's *готова*.",
          },
          { id: 'b', text: 'the porridge', note: "That's *каша*. One letter away." },
          { id: 'c', text: 'the cabbage', note: "That's *капуста*." },
          { id: 'd', text: 'the tea', note: "That's *чай*." },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: 'Як сказати «coffee» українською?',
        promptEn: 'How do you say “coffee”?',
        accept: ['кава'],
      },
      match: ['кава'],
    },
    {
      id: 'великий-neuter',
      kind: 'form',
      verb: 'великий',
      person: 'neuter',
      tense: 'nominative',
      forms: { masculine: 'великий', feminine: 'велика', plural: 'великі' },
      wrongForms: { 'великая': 'nominative feminine', 'великії': 'nominative plural' },
      pre: {
        prompt: 'Вікно ___.',
        promptEn: 'The window is big.',
        options: [
          { id: 'a', text: 'великий', note: 'That goes with masculine ("he") words, like *стіл*.' },
          {
            id: 'b',
            text: 'велике',
            note: '*Вікно* is neuter (an "it" word), so the adjective ends in *-е*.',
          },
          { id: 'c', text: 'велика', note: 'That goes with feminine ("she") words, like *кухня*.' },
          { id: 'd', text: 'великі', note: "That's for more than one." },
        ],
        correctOptionId: 'b',
      },
      post: { prompt: 'Вікно ___.', promptEn: 'The window is big.', accept: ['велике'] },
      match: ['велике'],
      area: 'gender',
      unit: 'a1-gender',
    },
    {
      id: 'читати-я',
      kind: 'form',
      verb: 'читати',
      person: 'я',
      tense: 'present',
      forms: { 'ти': 'читаєш', 'він/вона': 'читає', 'ми': 'читаємо', 'ви': 'читаєте', 'вони': 'читають' },
      wrongForms: { 'чита': 'present, він/вона', 'читаєм': 'present, ми' },
      pre: {
        prompt: 'Я ___, а кіт спить.',
        promptEn: "I'm reading, and the cat is sleeping.",
        options: [
          { id: 'a', text: 'читає', note: "That's for he or she: *Марія читає*." },
          { id: 'b', text: 'читаєш', note: "That's for you: *ти читаєш*." },
          { id: 'c', text: 'читаю', note: 'The ending tells you who: *я читаю*, *Марія читає*.' },
          { id: 'd', text: 'читають', note: "That's for they." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Я ___, а кіт спить.',
        promptEn: "I'm reading, and the cat is sleeping.",
        accept: ['читаю'],
      },
      match: ['читаю'],
      area: 'person',
      unit: 'a1-irregular',
    },
  ],
};
