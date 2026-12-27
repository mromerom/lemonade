import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/ranok.txt?raw';

/** «Ранок Оксани» (A1): the story is in content/texts/ranok.txt; this file holds what it teaches. */
export const ranok: Text = {
  ...loadStory(raw, 'texts/ranok.txt'),
  targets: [
    {
      id: 'лікарня',
      kind: 'meaning',
      word: 'лікарня',
      gloss: 'hospital',
      pre: {
        prompt: 'Як сказати «hospital» українською?',
        promptEn: 'How do you say "hospital"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'лікар', note: '*Лікар* is the doctor.' },
          { id: 'b', text: 'лікарня', note: '*Лікарня* is where the *лікар* (doctor) works.' },
          { id: 'c', text: 'лікування', note: '*Лікування* is treatment.' },
          {
            id: 'd',
            text: 'пекарня',
            note: '*Пекарня* is a bakery. The ending *-ня* is for places in both.',
          },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «hospital» українською?',
        promptEn: 'How do you say “hospital”?',
        accept: ['лікарня'],
      },
      match: ['лікарня'],
    },
    {
      id: 'пішки',
      kind: 'meaning',
      word: 'пішки',
      gloss: 'on foot',
      pre: {
        prompt: '“*Вона йде на роботу пішки.*” What does *пішки* mean?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'slowly', note: "That's *повільно*." },
          { id: 'b', text: 'by bus', note: "That's *автобусом*." },
          { id: 'c', text: 'on foot', note: '*Пішки* means on foot, and never changes.' },
          { id: 'd', text: 'early', note: "That's *рано*." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «on foot» українською?',
        promptEn: 'How do you say “on foot”?',
        accept: ['пішки'],
      },
      match: ['пішки'],
    },
    {
      id: 'разом',
      kind: 'meaning',
      word: 'разом',
      gloss: 'together',
      pre: {
        prompt: "“*Вони разом ідуть у кав'ярню.*” What does *разом* mean?",
        promptLang: 'en',
        options: [
          { id: 'a', text: 'suddenly', note: "That's *раптом*: one syllable apart." },
          { id: 'b', text: 'once', note: "That's *раз*, the word inside it." },
          { id: 'c', text: 'later', note: "That's *пізніше*." },
          { id: 'd', text: 'together', note: '*Разом* is together: "at one time".' },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «together» українською?',
        promptEn: 'How do you say “together”?',
        accept: ['разом'],
      },
      match: ['разом'],
    },
    {
      id: 'працювати-я',
      kind: 'form',
      verb: 'працювати',
      person: 'я',
      tense: 'present',
      forms: {
        'ти': 'працюєш',
        'він/вона': 'працює',
        'ми': 'працюємо',
        'ви': 'працюєте',
        'вони': 'працюють',
      },
      wrongForms: { 'працюєм': 'present, ми' },
      pre: {
        prompt: 'Я ___ в лікарні.',
        promptEn: 'I work in a hospital.',
        options: [
          { id: 'a', text: 'працюю', note: '*-ювати* verbs swap *-юва-* for *-ю-*: *я працюю*.' },
          { id: 'b', text: 'працює', note: "That's the *він/вона* form." },
          { id: 'c', text: 'працюєш', note: "That's the *ти* form." },
          { id: 'd', text: 'працюють', note: "That's the *вони* form." },
        ],
        correctOptionId: 'a',
      },
      post: { prompt: 'Я ___ в лікарні.', promptEn: 'I work in a hospital.', accept: ['працюю'] },
      match: ['працюю'],
      area: 'person',
      unit: 'a1-irregular',
    },
    {
      id: 'пити-ми',
      kind: 'form',
      verb: 'пити',
      person: 'ми',
      tense: 'present',
      forms: { 'я': "п'ю", 'ти': "п'єш", 'він/вона': "п'є", 'ви': "п'єте", 'вони': "п'ють" },
      pre: {
        prompt: 'Там ми ___ каву.',
        promptEn: 'There we drink coffee.',
        options: [
          { id: 'a', text: "п'єте", note: "That's the *ви* form." },
          {
            id: 'b',
            text: "п'ємо",
            note: "*Пити → п'ю, п'єш, п'є, п'ємо*, with the apostrophe every time.",
          },
          { id: 'c', text: "п'ють", note: "That's the *вони* form." },
          { id: 'd', text: 'співаємо', note: '*Співаємо* is "we sing".' },
        ],
        correctOptionId: 'b',
      },
      post: { prompt: 'Там ми ___ каву.', promptEn: 'There we drink coffee.', accept: ["п'ємо"] },
      match: ["п'ємо"],
      area: 'person',
      unit: 'a1-irregular',
    },
    {
      id: 'їсти-вони',
      kind: 'form',
      verb: 'їсти',
      person: 'вони',
      tense: 'present',
      forms: { 'я': 'їм', 'ти': 'їси', 'він/вона': 'їсть', 'ми': 'їмо', 'ви': 'їсте' },
      pre: {
        prompt: 'Вони ___ торт.',
        promptEn: "They're eating cake.",
        options: [
          { id: 'a', text: 'їдуть', note: "*Їдуть* is from *їхати*: they're going by vehicle." },
          { id: 'b', text: 'їсть', note: "That's the *він/вона* form." },
          {
            id: 'c',
            text: 'їдять',
            note: '*Їсти* is irregular: *вони їдять*. Watch out for *їдуть* (they go).',
          },
          { id: 'd', text: 'їмо', note: "That's the *ми* form." },
        ],
        correctOptionId: 'c',
      },
      post: { prompt: 'Вони ___ торт.', promptEn: "They're eating cake.", accept: ['їдять'] },
      match: ['їдять'],
      area: 'person',
      unit: 'a1-irregular',
    },
  ],
};
