import { parseProofread } from '../../content/exercisesParse';
import proofreadRaw from './content/exercises/proofread.txt?raw';
import type { DemoData, WritingSample } from '../types';

/**
 * The demo learner and the testing tools, for Ukrainian. The demo learner
 * starts with no history: the beta was for someone starting out, and its
 * stories expect that. They know the words of the first story's first lines.
 */

const DAY = 24 * 60 * 60 * 1000;

/**
 * Testing tools: sample answers for the writing exercise. `translation` is
 * correct; `wrong` has one typical mistake, to show the feedback and the
 * second try. Other prompts get the fallback.
 */
const WRITING_SAMPLES: Record<string, WritingSample> = {
  'Write about where you live and who you live with.': {
    en: 'I live in a small apartment with my sister.',
    translation: 'Я живу в маленькій квартирі із сестрою.',
    wrong: 'Я живу в маленька квартира із сестрою.',
  },
  'Write about what you want to eat tonight.': {
    en: 'Tonight I want to eat borshch.',
    translation: 'Сьогодні ввечері я хочу їсти борщ.',
    wrong: 'Сьогодні ввечері я хоче їсти борщ.',
  },
  'Write about what you did this morning.': {
    en: 'This morning I drank coffee and read the news.',
    translation: 'Сьогодні вранці я пив каву й читав новини.',
    wrong: 'Сьогодні вранці я пив кава й читав новини.',
  },
  'Write about what you are going to do this weekend.': {
    en: 'On Saturday I will go to the market.',
    translation: 'У суботу я піду на ринок.',
    wrong: 'У суботу я піду на ринку.',
  },
};
const FALLBACK = WRITING_SAMPLES['Write about where you live and who you live with.'];

/** Two Proofread sentences with mistakes, for "back in 7 days". */
const [first, second] = parseProofread(proofreadRaw).items.filter((s) => s.fixes.length);

export const demo: DemoData = {
  knownWords: ['це', 'і', 'й', 'а', 'але', 'так', 'ні', 'не', 'я', 'ти', 'він', 'вона', 'ми', 'вони', 'тут', 'там', 'дуже'],
  learningWords: ['кава', 'кіт', 'квартира', 'кухня', 'стіл'],
  history: () => ({}),
  weekLater: (now) => {
    const tenDaysAgo = now - 10 * DAY;
    const thisMorning = now - 2 * 60 * 60_000;
    return {
      missed: { [first.id]: tenDaysAgo, [second.id]: tenDaysAgo },
      log: { [`p:${first.id}`]: [{ at: thisMorning, correct: true }], [`p:${second.id}`]: [{ at: thisMorning, correct: true }] },
    };
  },
  sampleFor: (prompt) => WRITING_SAMPLES[prompt] ?? FALLBACK,
  sampleForEnglish: (english) => Object.values(WRITING_SAMPLES).find((s) => s.en === english.trim()),
  dontKnow: 'Не знаю.',
  genderSlip: (answer) =>
    answer.replace(/(^|\s)(мій|моя|моє|Мій|Моя|Моє)(?=\s|$)/u, (_, space: string, w: string) => {
      const swap: Record<string, string> = { мій: 'моя', моя: 'мій', моє: 'моя', Мій: 'Моя', Моя: 'Мій', Моє: 'Моя' };
      return space + swap[w];
    }),
  sentence: 'Вчора я купила хліб і молоко.',
};
