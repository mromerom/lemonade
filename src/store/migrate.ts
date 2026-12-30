import { lexicon } from '../content';
import { DEMO_CHECKPOINTS } from '../lib/path';
import type { LearnerState } from '../types';

/**
 * What load() does to a learner saved by an older version of the app, so
 * nothing they've done is lost when the data model changes. Each step leaves
 * data that's already current as it is.
 */
export function migrate(state: LearnerState): LearnerState {
  return keepDemoProgress(splitSenseStatus(pruneRemovedTerms(renameSpanishFields(state))));
}

/**
 * Every first visit used to start as a demo learner: a word bank, a few days
 * of history and, by default, the A1 checkpoints. The words and history were
 * saved, so they stay; the checkpoints weren't, so save them, and they don't
 * disappear now that a first visit starts empty. The demo's name goes.
 */
function keepDemoProgress(state: LearnerState): LearnerState {
  const { profile, ...rest } = state as LearnerState & { profile?: unknown };
  // Only demo learners have a name: a first visit since then has neither.
  if (!profile) return state;
  const path = rest.path ?? { topics: [] };
  return { ...rest, path: { ...path, checkpoints: path.checkpoints ?? DEMO_CHECKPOINTS } };
}

/**
 * Drop saved words that no longer exist in the lexicon (an author renamed or
 * removed them, e.g. "le dice nada"). The learner's own phrases are kept.
 */
function pruneRemovedTerms(state: LearnerState): LearnerState {
  const words = Object.fromEntries(
    Object.entries(state.words).filter(([key]) => lexicon[key] || state.userPhrases?.[key] || state.userWords?.[key]),
  );
  return Object.keys(words).length === Object.keys(state.words).length ? state : { ...state, words };
}

/**
 * Before meanings had their own status, one status covered every meaning
 * looked up. Give each of those meanings that status.
 */
function splitSenseStatus(state: LearnerState): LearnerState {
  let changed = false;
  const words = Object.fromEntries(
    Object.entries(state.words).map(([key, r]) => {
      const others = (r.senses ?? []).filter((s) => s !== 'default' && !r.senseStatus?.[s]);
      if (!others.length || r.status === 'new') return [key, r];
      changed = true;
      return [key, { ...r, senseStatus: { ...r.senseStatus, ...Object.fromEntries(others.map((s) => [s, r.status])) } }];
    }),
  );
  return changed ? { ...state, words } : state;
}


/**
 * Before there could be other languages, a few saved fields were named for
 * Spanish: a translation attempt's "spanish", a key word's and the learner's
 * own word's "es", and a vocabulary assessment's "toSpanish".
 */
function renameSpanishFields(state: LearnerState): LearnerState {
  const rename = <T extends object>(value: T, from: string, to: string): T => {
    if (!(from in value)) return value;
    const { [from as keyof T]: old, ...rest } = value;
    return { ...rest, [to]: old } as T;
  };
  return {
    ...state,
    writing: state.writing && {
      ...state.writing,
      sets: state.writing.sets.map((set) => ({
        ...set,
        items: set.items.map((item) => ({ ...item, attempts: item.attempts.map((a) => rename(a, 'spanish', 'translation')) })),
        keywords: set.keywords?.map((list) => list.map((k) => rename(k, 'es', 'lemma'))),
      })),
    },
    userWords:
      state.userWords && Object.fromEntries(Object.entries(state.userWords).map(([key, w]) => [key, rename(w, 'es', 'term')])),
    vocabulary:
      state.vocabulary &&
      Object.fromEntries(Object.entries(state.vocabulary).map(([key, p]) => [key, rename(p, 'toSpanish', 'toLanguage')])),
  };
}
