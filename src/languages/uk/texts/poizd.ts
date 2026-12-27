import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import raw from '../content/texts/poizd.txt?raw';

/** «Поїзд до Львова» (A2): the story is in content/texts/poizd.txt; this file holds what it teaches. */
export const poizd: Text = {
  ...loadStory(raw, 'texts/poizd.txt'),
  targets: [
    {
      id: 'квиток',
      kind: 'meaning',
      word: 'квиток',
      gloss: 'ticket',
      pre: {
        prompt: 'Як сказати «ticket» українською?',
        promptEn: 'How do you say "ticket"?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'квітка', note: '*Квітка* is a flower. Watch the *и* and the *і*.' },
          {
            id: 'b',
            text: 'квиток',
            note: '*Квиток*, with *и*, is a ticket; *квітка*, with *і*, is a flower.',
          },
          { id: 'c', text: 'кут', note: '*Кут* is a corner.' },
          { id: 'd', text: 'кілька', note: '*Кілька* is a few.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Як сказати «ticket» українською?',
        promptEn: 'How do you say “ticket”?',
        accept: ['квиток'],
      },
      match: ['квиток'],
    },
    {
      id: 'поруч',
      kind: 'meaning',
      word: 'поруч',
      gloss: 'next to; nearby',
      pre: {
        prompt: '“*Поруч із нею сидів чоловік.*” Where was the man sitting?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'behind her', note: "That's *за нею*." },
          { id: 'b', text: 'across from her', note: "That's *навпроти неї*." },
          { id: 'c', text: 'next to her', note: '*Поруч із* + instrumental: next to.' },
          { id: 'd', text: 'far from her', note: "That's *далеко від неї*." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Як сказати «next to; nearby» українською?',
        promptEn: 'How do you say “next to; nearby”?',
        accept: ['поруч'],
      },
      match: ['поруч'],
    },
    {
      id: 'колись',
      kind: 'meaning',
      word: 'колись',
      gloss: 'once; at some time',
      pre: {
        prompt: '“*Вона колись теж грала на гітарі.*” When did she play?',
        promptLang: 'en',
        options: [
          { id: 'a', text: 'every day', note: "That's *щодня*." },
          { id: 'b', text: 'never', note: "That's *ніколи*." },
          { id: 'c', text: 'now', note: "That's *тепер* or *зараз*." },
          {
            id: 'd',
            text: 'at some time in the past',
            note: '*Колись*: at some unspecified time. *Коли* is "when", and *-сь* makes it "some-".',
          },
        ],
        correctOptionId: 'd',
      },
      post: {
        prompt: 'Як сказати «once; at some time» українською?',
        promptEn: 'How do you say “once; at some time”?',
        accept: ['колись'],
      },
      match: ['колись'],
    },
    {
      id: 'їхати-feminine',
      kind: 'form',
      verb: 'їхати',
      person: 'feminine',
      tense: 'past',
      forms: { masculine: 'їхав', neuter: 'їхало', plural: 'їхали' },
      pre: {
        prompt: 'Я не літала, я ___ поїздом. (я = Ірина)',
        promptEn: "I didn't fly, I went by train.",
        options: [
          { id: 'a', text: 'їхала', note: 'By vehicle: *їхати*. Iryna is a woman: *-ла*.' },
          { id: 'b', text: 'йшла', note: "*Йшла* is on foot. By train, it's *їхати*." },
          { id: 'c', text: 'їхав', note: "That's for a man." },
          { id: 'd', text: 'їла', note: '*Їла* is from *їсти*: she was eating.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: 'Я не літала, я ___ поїздом. (я = Ірина)',
        promptEn: "I didn't fly, I went by train.",
        accept: ['їхала'],
      },
      match: ['їхала'],
      area: 'motion',
      unit: 'a2-motion',
    },
    {
      id: 'львів-singular',
      kind: 'form',
      verb: 'львів',
      person: 'singular',
      tense: 'genitive',
      forms: {},
      wrongForms: {
        'львів': 'nominative singular',
        'львовом': 'instrumental singular',
        'львові': 'locative singular',
      },
      pre: {
        prompt: 'Поїзд приїхав до ___.',
        promptEn: 'The train arrived in Lviv.',
        options: [
          { id: 'a', text: 'Львів', note: "That's the dictionary form. *До* takes the genitive." },
          { id: 'b', text: 'Львова', note: '*До* + genitive, and *і* turns into *о*: *Львова*.' },
          { id: 'c', text: 'Львові', note: 'That\'s the locative: *у Львові* is "in Lviv".' },
          { id: 'd', text: 'Львовом', note: "That's the instrumental." },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Поїзд приїхав до ___.',
        promptEn: 'The train arrived in Lviv.',
        accept: ['Львова'],
      },
      match: ['львова'],
      area: 'genitive',
      unit: 'a2-genitive',
    },
    {
      id: 'подарувати-masculine',
      kind: 'form',
      verb: 'подарувати',
      person: 'masculine',
      tense: 'past',
      forms: { feminine: 'подарувала', neuter: 'подарувало', plural: 'подарували' },
      wrongForms: { 'подарує': 'future, він/вона' },
      pre: {
        prompt: 'Чоловік ___ їй квиток.',
        promptEn: 'The man gave her a ticket.',
        options: [
          {
            id: 'a',
            text: 'дарував',
            note: "Imperfective: he was giving, or used to give. Here it's done, once.",
          },
          { id: 'b', text: 'подарувала', note: "That's for a woman." },
          {
            id: 'c',
            text: 'подарував',
            note: 'One finished event: the perfective *подарувати*, masculine *-в*.',
          },
          { id: 'd', text: 'подарує', note: "That's the future: he will give." },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Чоловік ___ їй квиток.',
        promptEn: 'The man gave her a ticket.',
        accept: ['подарував'],
      },
      match: ['подарував'],
      area: 'aspect',
      unit: 'a2-aspect',
    },
  ],
};
