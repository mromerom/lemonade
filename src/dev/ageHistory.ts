import type { LearnerState } from '../types';

/**
 * Testing tools: move the learner's whole history back in time, as if it
 * all happened `days` earlier and nothing since. Shows what fermented
 * mistakes look like (Limoncello Shots) without waiting a month.
 */
export function ageHistory(state: LearnerState, days: number): LearnerState {
  const ms = days * 24 * 60 * 60 * 1000;
  const back = (t: number | undefined) => (t === undefined ? undefined : t - ms);
  const backAll = <T extends Record<string, number>>(o: T | undefined) =>
    o && (Object.fromEntries(Object.entries(o).map(([k, t]) => [k, t - ms])) as T);

  const lessons = Object.fromEntries(
    Object.entries(state.lessons).map(([id, l]) => [id, { ...l, startedAt: l.startedAt - ms, completedAt: back(l.completedAt) }]),
  );
  const writing = state.writing && {
    ...state.writing,
    sets: state.writing.sets.map((s) => ({
      ...s,
      createdAt: s.createdAt - ms,
      completedAt: back(s.completedAt),
      items: s.items.map((it) => ({ ...it, attempts: it.attempts.map((a) => ({ ...a, at: a.at - ms })) })),
    })),
  };
  const review = state.review && {
    ...state.review,
    log: Object.fromEntries(Object.entries(state.review.log).map(([id, as]) => [id, as.map((a) => ({ ...a, at: a.at - ms }))])),
    extra: backAll(state.review.extra) ?? {},
    unitAnswers:
      state.review.unitAnswers &&
      Object.fromEntries(Object.entries(state.review.unitAnswers).map(([id, u]) => [id, { ...u, lastAt: back(u.lastAt) }])),
  };
  const proofread = state.proofread && { ...state.proofread, missed: backAll(state.proofread.missed) };
  const vocabulary =
    state.vocabulary &&
    Object.fromEntries(Object.entries(state.vocabulary).map(([k, p]) => [k, { toLanguage: back(p.toLanguage), toEnglish: back(p.toEnglish) }]));
  return { ...state, lessons, writing, review, proofread, vocabulary };
}
