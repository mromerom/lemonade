import { topics } from '../content/exercises';
import { texts } from '../data/texts';
import { readingQuestions } from '../lib/textWords';
import type { LearnerState, LessonProgress, Target, TranslationCheck, WritingSet } from '../types';
import { sampleFor } from './writingSamples';

/**
 * The demo learner's history, so the demo shows what a few days of use looks
 * like: two finished readings (one four days ago, one yesterday) and a
 * finished writing set, each with a few mistakes. The four-day-old mistakes
 * are due in The Squeeze; yesterday's come back in two days.
 */

const DAY = 24 * 60 * 60 * 1000;

function finishedLesson(
  textId: string,
  at: number,
  wrongGuesses: string[],
  wrongRecall: Record<string, string>,
): [string, LessonProgress] {
  const text = texts.find((t) => t.id === textId)!;
  const wrongOption = (t: Target) => t.pre.options.find((o) => o.id !== t.pre.correctOptionId)!.id;
  const questions = readingQuestions(text);
  return [
    textId,
    {
      stage: 'done',
      preAnswers: Object.fromEntries(
        text.targets.map((t) => [t.id, wrongGuesses.includes(t.id) ? wrongOption(t) : t.pre.correctOptionId]),
      ),
      postAnswers: Object.fromEntries(text.targets.map((t) => [t.id, wrongRecall[t.id] ?? t.post.accept[0]])),
      corrections: {},
      readingAnswers: Object.fromEntries(questions.map((q) => [q.id, q.answer.es])),
      readingChecks: Object.fromEntries(
        questions.map((q) => [q.id, { answer: q.answer.es, source: 'app' as const, meaning: 'correct' as const, issues: [] }]),
      ),
      startedAt: at - 20 * 60_000,
      completedAt: at,
    },
  ];
}

const RIGHT: TranslationCheck = { meaning: 'correct', issues: [] };

function writingSet(at: number): WritingSet {
  const prompts = topics.find((t) => t.id === 'present')!.prompts.slice(0, 5);
  const items = prompts.map((prompt, i) => {
    const s = sampleFor(prompt);
    const t = at - (5 - i) * 2 * 60_000;
    if (i === 1) {
      // Wrong at first, fixed on the second try.
      return {
        prompt,
        english: s.en,
        attempts: [
          {
            spanish: s.wrong,
            at: t,
            check: {
              meaning: 'partly',
              issues: [
                {
                  category: 'word choice',
                  wrong: 'Juego',
                  right: 'Toco',
                  tip: 'Instruments are played with tocar; jugar is for games and sports.',
                },
              ],
              corrected: s.es,
            } satisfies TranslationCheck,
          },
          { spanish: s.es, at: t + 8 * 60_000, check: RIGHT },
        ],
      };
    }
    if (i === 2) {
      // Wrong both times.
      const check: TranslationCheck = {
        meaning: 'correct',
        issues: [
          {
            category: 'person',
            wrong: 'trabajo',
            right: 'trabaja',
            tip: 'Trabajo is yo. For your sister (ella), it’s trabaja.',
          },
        ],
        corrected: s.es,
      };
      return {
        prompt,
        english: s.en,
        attempts: [
          { spanish: s.wrong, at: t, check },
          { spanish: s.wrong, at: t + 8 * 60_000, check },
        ],
      };
    }
    return { prompt, english: s.en, attempts: [{ spanish: s.es, at: t, check: RIGHT }] };
  });
  return {
    id: `demo-${at}`,
    topic: 'present',
    createdAt: at - 15 * 60_000,
    stage: 'done',
    items,
    queue: [0, 1, 2, 3, 4, 1, 2],
    pos: 7,
    completedAt: at,
  };
}

/**
 * Two Proofread sentences missed ten days ago and already right once in The
 * Squeeze this morning: they come back in seven days, for the last time.
 */
export function weekLaterExamples(now: number) {
  const tenDaysAgo = now - 10 * DAY;
  const thisMorning = now - 2 * 60 * 60_000;
  return {
    missed: { 'seed-5': tenDaysAgo, 'seed-7': tenDaysAgo },
    log: {
      'p:seed-5': [{ at: thisMorning, correct: true }],
      'p:seed-7': [{ at: thisMorning, correct: true }],
    },
  };
}

export function demoHistory(now: number): Partial<LearnerState> {
  const fourDaysAgo = now - 4 * DAY;
  const yesterday = now - DAY;
  const week = weekLaterExamples(now);
  const set = writingSet(fourDaysAgo + 60 * 60_000);
  return {
    lessons: Object.fromEntries([
      finishedLesson('un-sabado-en-el-mercado', fourDaysAgo, ['puesto', 'ir-nosotros'], {
        'llevar-yo': 'lleva',
        despues: 'despues',
      }),
      finishedLesson('andres-busca-trabajo', yesterday, ['montar'], { 'gustar-plural': 'gusta' }),
    ]),
    writing: {
      sets: [set],
      usedPrompts: set.items.map((i) => i.prompt),
    },
    // One Proofread sentence missed four days ago: due in The Squeeze too. Two
    // more missed ten days ago and already right once in The Squeeze, this
    // morning: they come back in seven days for the last time.
    proofread: {
      resolved: ['seed-2', 'seed-4'],
      missed: { 'seed-3': fourDaysAgo + 2 * 60 * 60_000, ...week.missed },
    },
    review: { log: week.log, extra: {} },
  };
}
