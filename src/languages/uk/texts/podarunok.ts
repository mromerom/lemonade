import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/podarunok.txt?raw';

/** «Подарунок для дідуся» (A2): the story is in content/texts/podarunok.txt; this file holds what it teaches. */
export const podarunok: Text = {
  ...loadStory(raw, 'texts/podarunok.txt'),
  targets: [
    {
      id: 'нарешті',
      kind: 'meaning',
      word: 'нарешті',
      gloss: 'finally; at last',
      pre: {
        prompt: '“*Нарешті він вирішив.*” What does *нарешті* mean?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'suddenly', note: "That's *раптом*." },
          {
            id: 'b',
            text: 'finally',
            note: '*Нарешті*: at last. It points to a result, so it goes with perfective verbs.',
          },
          { id: 'c', text: 'immediately', note: "That's *відразу*." },
          { id: 'd', text: 'later', note: "That's *пізніше*." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «finally; at last» українською?',
        promptEn: 'How do you say “finally; at last”?',
        accept: ['нарешті'],
      },
      match: ['нарешті'],
    },
    {
      id: 'родина',
      kind: 'meaning',
      word: 'родина',
      gloss: 'family',
      pre: {
        prompt: 'Як сказати «family» українською?',
        promptEn: 'How do you say "family"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'Батьківщина', note: '*Батьківщина* is homeland.' },
          { id: 'b', text: 'година', note: '*Година* is an hour: one letter apart.' },
          {
            id: 'c',
            text: 'родина',
            note: "*Родина* is family. In Russian the same word means homeland, so it's a well-known false friend.",
          },
          { id: 'd', text: 'рослина', note: '*Рослина* is a plant.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «family» українською?',
        promptEn: 'How do you say “family”?',
        accept: ['родина'],
      },
      match: ['родина'],
    },
    {
      id: 'голос',
      kind: 'meaning',
      word: 'голос',
      gloss: 'voice',
      pre: {
        prompt: '“*Дідусь почув голос онука.*” What did he hear?',
        promptLang: 'en',
        options: [
          { id: 'a', text: "his grandson's hunger", note: "That's *голод*." },
          { id: 'b', text: "his grandson's head", note: "That's *голова*." },
          { id: 'c', text: "his grandson's call", note: "That's *дзвінок*." },
          {
            id: 'd',
            text: "his grandson's voice",
            note: '*Голос*: voice. *Уголос*, from the same root, is aloud.',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «voice» українською?',
        promptEn: 'How do you say “voice”?',
        accept: ['голос'],
      },
      match: ['голос'],
    },
    {
      id: 'читати-masculine',
      kind: 'form',
      verb: 'читати',
      person: 'masculine',
      tense: 'past',
      forms: { feminine: 'читала', neuter: 'читало', plural: 'читали' },
      wrongForms: { 'читаю': 'present, я' },
      pre: {
        prompt: 'Щовечора я ___ уголос. (я = Тарас)',
        promptEn: 'Every evening I read aloud.',
        options: [
          { id: 'a', text: 'читав', note: 'A habit in the past: imperfective *читав*.' },
          {
            id: 'b',
            text: 'прочитав',
            note: 'Perfective: one finished reading. *Щовечора* is a habit.',
          },
          { id: 'c', text: 'читала', note: "That's for a woman." },
          { id: 'd', text: 'читаю', note: "That's the present." },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: 'Щовечора я ___ уголос. (я = Тарас)',
        promptEn: 'Every evening I read aloud.',
        accept: ['читав'],
      },
      match: ['читав'],
      area: 'aspect',
      unit: 'a2-aspect',
    },
    {
      id: 'записати-masculine',
      kind: 'form',
      verb: 'записати',
      person: 'masculine',
      tense: 'past',
      forms: { feminine: 'записала', neuter: 'записало', plural: 'записали' },
      wrongForms: { 'запише': 'future, він/вона' },
      pre: {
        prompt: 'За місяць він ___ усю книжку.',
        promptEn: 'Within a month he had recorded the whole book.',
        options: [
          {
            id: 'a',
            text: 'записував',
            note: 'Imperfective: he was recording. *За місяць* and *усю* point to a result.',
          },
          {
            id: 'b',
            text: 'записав',
            note: '*За місяць* + the whole book: a result, so perfective.',
          },
          { id: 'c', text: 'записала', note: "That's for a woman." },
          { id: 'd', text: 'запише', note: "That's the future: he will record." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'За місяць він ___ усю книжку.',
        promptEn: 'Within a month he had recorded the whole book.',
        accept: ['записав'],
      },
      match: ['записав'],
      area: 'aspect',
      unit: 'a2-aspect',
    },
    {
      id: 'дідусь-singular',
      kind: 'form',
      verb: 'дідусь',
      person: 'singular',
      tense: 'dative',
      forms: { plural: 'дідусям' },
      wrongForms: {
        'дідусь': 'nominative singular',
        'дідуся': 'genitive singular',
        'дідусем': 'instrumental singular',
        'дідусі': 'nominative plural',
      },
      pre: {
        prompt: 'Тарас подарував ___ плеєр.',
        promptEn: 'Taras gave his grandfather a player.',
        options: [
          { id: 'a', text: 'дідусь', note: "That's the dictionary form." },
          { id: 'b', text: 'дідуся', note: "That's the genitive or accusative." },
          { id: 'c', text: 'дідусеві', note: 'Who receives it: dative. *Дідусю* is right too.' },
          { id: 'd', text: 'дідусем', note: 'That\'s the instrumental: "with Grandpa".' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Тарас подарував ___ плеєр.',
        promptEn: 'Taras gave his grandfather a player.',
        accept: ['дідусеві', 'дідусю'],
      },
      match: ['дідусеві'],
      area: 'dative',
      unit: 'a2-dative',
    },
  ],
};
