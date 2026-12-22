import { lexicon } from '../content';
import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import type {
  LearnerState,
  LessonProgress,
  LessonStage,
  PathState,
  Placement,
  CheckAttempt,
  Settings,
  VocabDirection,
  ReadingCheck,
  ReviewItem,
  KeyWord,
  TranslationCheck,
  WordRecord,
  WordStatus,
  WritingSet,
} from '../types';
import { isRightTranslation } from '../lib/writing';
import { settingsOf } from '../lib/settings';
import { DEMO_CHECKPOINTS } from '../lib/path';
import { demoHistory, weekLaterExamples } from '../dev/demoHistory';
import { ageHistory } from '../dev/ageHistory';

const STORAGE_KEY = 'lemonade:learner:v2';
const DAY = 24 * 60 * 60 * 1000;

/**
 * The demo learner's word bank, so a reading looks like it would for a real
 * A2–B1 learner: mostly known words, some being learned, and the new ones
 * stand out. Words the readings teach (their targets) are left out on purpose.
 */
const DEMO_KNOWN = [
  // grammar words
  'a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'le', 'lo', 'me', 'mi', 'mis', 'se',
  'su', 'sus', 'un', 'una', 'unas', 'y', 'que', 'qué', 'no', 'si', 'por', 'para', 'pero',
  'porque', 'como', 'cómo', 'muy', 'más', 'también', 'todos', 'todas', 'mucho', 'muchos', 'yo', 'tú',
  'algo', 'nunca', 'ahora', 'hoy', 'primero', 'segundo',
  // common verbs
  'es', 'son', 'está', 'hay', 'tiene', 'tengo', 'vive', 'vivo', 'quiere', 'quiero', 'va', 'van',
  'trabaja', 'trabajando', 'comprar', 'vender', 'ayudar',
  // everyday nouns and adjectives
  'casa', 'años', 'mes', 'meses', 'semanas', 'domingo', 'sábados', 'dos', 'tres', 'treinta', 'treinta y dos', 'sol',
  'pan', 'café', 'amiga', 'abuelo', 'ciudad', 'idea', 'internet', 'software', 'proyecto',
  'productos', 'servicios', 'plataforma', 'frutas', 'flores', 'naranja', 'naranjas', 'limón', 'río',
  'grande', 'pequeña', 'kilo', 'kilos', 'euros', 'trabajo',
];

/** Words the demo learner has looked up before but is still learning (yellow). */
const DEMO_LEARNING = [
  'mercado', 'plaza', 'verduras', 'vecina', 'roja', 'amarillas', 'contenta', 'ofertas', 'empleo',
  'sueldo', 'compañeros', 'ingeniero', 'empresa', 'negocio', 'durante', 'mientras', 'mañana',
  'tardes', 'cientos', 'iguales', 'reuniones', 'pantallas', 'ofertas de empleo', 'sin embargo',
];

function createDemoState(): LearnerState {
  const now = Date.now();
  return {
    version: 2,
    profile: { name: 'Demo learner' },
    words: Object.fromEntries([
      // Stagger the added times a minute apart so "order added" has an order.
      ...DEMO_KNOWN.map((w, i) => [
        w,
        { status: 'known' as const, lookups: 0, updatedAt: now, addedAt: now - (DEMO_KNOWN.length + DEMO_LEARNING.length - i) * 60_000 },
      ]),
      ...DEMO_LEARNING.map((w, i) => [
        w,
        { status: 'learning' as const, lookups: 1, updatedAt: now, addedAt: now - (DEMO_LEARNING.length - i) * 60_000 },
      ]),
    ]),
    lessons: {},
    reviewQueue: [],
    ...demoHistory(now),
  };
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

function load(): LearnerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LearnerState;
      if (parsed.version === 2) return splitSenseStatus(pruneRemovedTerms(parsed));
    }
  } catch {
    // Storage blocked or corrupt: fall through to a fresh demo profile.
  }
  return createDemoState();
}

function save(state: LearnerState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore: the app still works for this session without persistence.
  }
}

type Action =
  | { type: 'lookupWord'; key: string; sense?: string }
  | { type: 'setWordStatus'; key: string; status: WordStatus; sense?: string }
  | { type: 'markKnown'; terms: { key: string; sense?: string }[] }
  | { type: 'startLesson'; textId: string }
  | { type: 'setStage'; textId: string; stage: LessonStage }
  | { type: 'setPreAnswer'; textId: string; targetId: string; optionId: string }
  | { type: 'setPostAnswer'; textId: string; targetId: string; answer: string }
  | { type: 'setCorrection'; textId: string; targetId: string; text: string }
  | { type: 'setReadingAnswer'; textId: string; questionId: string; answer: string }
  | { type: 'setReadingChecks'; textId: string; checks: Record<string, ReadingCheck> }
  | {
      type: 'completeLesson';
      textId: string;
      missedTargetIds: string[];
      /** Lexicon terms for the missed targets: they join the word bank as "learning" */
      missedTerms?: string[];
    }
  | { type: 'restartLesson'; textId: string }
  | { type: 'savePhrase'; key: string; text: string; gloss: string; words: string[] }
  | { type: 'startWritingSet'; set: WritingSet }
  | { type: 'setWritingEnglish'; setId: string; index: number; english: string }
  | { type: 'startTranslating'; setId: string }
  | { type: 'addTranslationAttempt'; setId: string; index: number; spanish: string }
  | { type: 'setTranslationCheck'; setId: string; index: number; check?: TranslationCheck; failed?: boolean }
  | { type: 'nextTranslation'; setId: string }
  | { type: 'skipToRetries'; setId: string }
  | { type: 'resolveProofread'; id: string }
  | { type: 'setKeywords'; setId: string; keywords: KeyWord[][] }
  | { type: 'addExerciseWord'; word: KeyWord; sentence: string }
  | { type: 'toggleTopic'; id: string }
  | { type: 'reviewAttempt'; id: string; correct: boolean; isMistake: boolean }
  | { type: 'setOnboarded'; done: boolean }
  | { type: 'setPlacement'; placement: Placement; checkpoints: string[]; claimed: string[] }
  | { type: 'changeSettings'; settings: Partial<Settings> }
  /** Testing tools: forget the starting point, touched-on units, the lock and unit scores */
  | { type: 'resetPlacement' }
  | { type: 'missProofread'; id: string }
  /** Vocabulary section: save a dictionary form to the word bank */
  | { type: 'addVocabWord'; key: string }
  /** A finished unit check or unlock assessment */
  | { type: 'recordUnitCheck'; unit: string; attempt: CheckAttempt }
  /** After completing a unit: its mistakes cleared for good, or sent to Limoncello Shots */
  | { type: 'settleMistakes'; ids: string[]; how: 'clear' | 'limoncello' }
  /** A finished vocabulary assessment: every answer, graded */
  | { type: 'recordVocabAssessment'; results: { key: string; direction: VocabDirection; correct: boolean }[] }
  /** Testing tools: add the demo's week-later examples to the current learner */
  | { type: 'addWeekLaterExamples' }
  /** Testing tools: move all history back, as if it happened that many days earlier */
  | { type: 'ageHistory'; days: number }
  /** Answers tied to units, counted for "keep it unlocked" */
  | { type: 'unitAnswers'; answers: { unit: string; correct: boolean }[] }
  | { type: 'setCurrentUnit'; id?: string }
  /** Placeholder for the mastery assessment: testing tools set these */
  | { type: 'setCheckpoints'; ids?: string[] }
  | { type: 'resetAll' };

function emptyPath(state: LearnerState): PathState {
  return state.path ?? { topics: [] };
}

function emptyLesson(): LessonProgress {
  return {
    stage: 'pre',
    preAnswers: {},
    postAnswers: {},
    corrections: {},
    readingAnswers: {},
    readingChecks: {},
    startedAt: Date.now(),
  };
}

function updateLesson(
  state: LearnerState,
  textId: string,
  fn: (l: LessonProgress) => LessonProgress,
): LearnerState {
  const current = state.lessons[textId] ?? emptyLesson();
  return { ...state, lessons: { ...state.lessons, [textId]: fn(current) } };
}

function senseStatusOf(record: WordRecord | undefined, sense: string): WordStatus {
  if (!record) return 'new';
  return sense === 'default' ? record.status : (record.senseStatus?.[sense] ?? 'new');
}

/** A word record with one meaning's status changed. */
function withStatus(prev: WordRecord | undefined, sense: string, status: WordStatus, now: number): WordRecord {
  const base: WordRecord = {
    ...prev,
    status: prev?.status ?? 'new',
    lookups: prev?.lookups ?? 0,
    updatedAt: now,
    addedAt: prev?.addedAt ?? now,
  };
  return sense === 'default'
    ? { ...base, status }
    : { ...base, senseStatus: { ...prev?.senseStatus, [sense]: status } };
}

function updateSet(state: LearnerState, setId: string, fn: (s: WritingSet) => WritingSet): LearnerState {
  const writing = state.writing ?? { sets: [], usedPrompts: [] };
  return { ...state, writing: { ...writing, sets: writing.sets.map((s) => (s.id === setId ? fn(s) : s)) } };
}

function reducer(state: LearnerState, action: Action): LearnerState {
  const now = Date.now();
  switch (action.type) {
    case 'lookupWord': {
      const prev = state.words[action.key];
      const sense = action.sense ?? 'default';
      const senses = prev?.senses?.includes(sense) ? prev.senses : [...(prev?.senses ?? []), sense];
      // Looking up a new meaning starts learning it (LingQ-style).
      const current = senseStatusOf(prev, sense);
      const next = withStatus(prev, sense, current === 'new' ? 'learning' : current, now);
      return {
        ...state,
        words: { ...state.words, [action.key]: { ...next, senses, lookups: (prev?.lookups ?? 0) + 1 } },
      };
    }
    case 'setWordStatus': {
      const prev = state.words[action.key];
      return {
        ...state,
        words: { ...state.words, [action.key]: withStatus(prev, action.sense ?? 'default', action.status, now) },
      };
    }
    case 'markKnown': {
      const words = { ...state.words };
      for (const t of action.terms) words[t.key] = withStatus(words[t.key], t.sense ?? 'default', 'known', now);
      return { ...state, words };
    }
    case 'startLesson':
      return state.lessons[action.textId] ? state : updateLesson(state, action.textId, (l) => l);
    case 'setStage':
      return updateLesson(state, action.textId, (l) => ({ ...l, stage: action.stage }));
    case 'setPreAnswer':
      return updateLesson(state, action.textId, (l) => ({
        ...l,
        preAnswers: { ...l.preAnswers, [action.targetId]: action.optionId },
      }));
    case 'setPostAnswer':
      return updateLesson(state, action.textId, (l) => ({
        ...l,
        postAnswers: { ...l.postAnswers, [action.targetId]: action.answer },
      }));
    case 'setCorrection':
      return updateLesson(state, action.textId, (l) => ({
        ...l,
        corrections: { ...l.corrections, [action.targetId]: action.text },
      }));
    case 'setReadingAnswer':
      return updateLesson(state, action.textId, (l) => ({
        ...l,
        readingAnswers: { ...l.readingAnswers, [action.questionId]: action.answer },
      }));
    case 'setReadingChecks':
      return updateLesson(state, action.textId, (l) => ({
        ...l,
        readingChecks: { ...l.readingChecks, ...action.checks },
      }));
    case 'completeLesson': {
      const fresh: ReviewItem[] = action.missedTargetIds.map((targetId) => ({
        id: `${action.textId}:${targetId}`,
        textId: action.textId,
        targetId,
        createdAt: now,
        dueAt: now + 2 * DAY,
      }));
      const kept = state.reviewQueue.filter((r) => !fresh.some((f) => f.id === r.id));
      const next = updateLesson(state, action.textId, (l) => ({
        ...l,
        stage: 'done',
        completedAt: now,
      }));
      // Missed words go into the word bank as "learning" (a known word drops back to learning).
      const words = { ...next.words };
      for (const key of action.missedTerms ?? []) {
        const prev = words[key];
        words[key] = {
          ...prev,
          status: 'learning',
          lookups: prev?.lookups ?? 0,
          updatedAt: now,
          addedAt: prev?.addedAt ?? now,
        };
      }
      return { ...next, words, reviewQueue: [...kept, ...fresh] };
    }
    case 'restartLesson':
      return { ...state, lessons: { ...state.lessons, [action.textId]: emptyLesson() } };
    case 'savePhrase': {
      const prev = state.words[action.key];
      return {
        ...state,
        userPhrases: {
          ...state.userPhrases,
          [action.key]: { text: action.text, gloss: action.gloss, words: action.words, createdAt: now },
        },
        words: {
          ...state.words,
          [action.key]: {
            ...prev,
            status: prev && prev.status !== 'new' ? prev.status : 'learning',
            lookups: (prev?.lookups ?? 0) + 1,
            updatedAt: now,
            addedAt: prev?.addedAt ?? now,
          },
        },
      };
    }
    case 'startWritingSet': {
      const writing = state.writing ?? { sets: [], usedPrompts: [] };
      return {
        ...state,
        writing: {
          sets: [...writing.sets, action.set],
          usedPrompts: [...new Set([...writing.usedPrompts, ...action.set.items.map((i) => i.prompt)])],
        },
      };
    }
    case 'setWritingEnglish':
      return updateSet(state, action.setId, (s) => ({
        ...s,
        items: s.items.map((it, i) => (i === action.index ? { ...it, english: action.english } : it)),
      }));
    case 'startTranslating':
      return updateSet(state, action.setId, (s) => ({ ...s, stage: 'translate', queue: s.items.map((_, i) => i), pos: 0 }));
    case 'addTranslationAttempt':
      return updateSet(state, action.setId, (s) => ({
        ...s,
        items: s.items.map((it, i) =>
          i === action.index ? { ...it, attempts: [...it.attempts, { spanish: action.spanish, at: now }] } : it,
        ),
      }));
    case 'setTranslationCheck':
      return updateSet(state, action.setId, (s) => {
        const item = s.items[action.index];
        const attempts = item.attempts.map((a, i) =>
          i === item.attempts.length - 1 ? { ...a, check: action.check, failed: action.failed } : a,
        );
        // A first attempt that went wrong comes back once, after the others.
        const retry = attempts.length === 1 && action.check && !isRightTranslation(action.check);
        return {
          ...s,
          items: s.items.map((it, i) => (i === action.index ? { ...it, attempts } : it)),
          queue: retry && !s.queue.slice(s.pos + 1).includes(action.index) ? [...s.queue, action.index] : s.queue,
        };
      });
    case 'nextTranslation':
      return updateSet(state, action.setId, (s) =>
        s.pos + 1 >= s.queue.length ? { ...s, pos: s.queue.length, stage: 'done', completedAt: now } : { ...s, pos: s.pos + 1 },
      );
    // Testing tools: jump past the remaining first tries to the second tries.
    case 'skipToRetries':
      return updateSet(state, action.setId, (s) =>
        s.queue.length > s.items.length && s.pos < s.items.length ? { ...s, pos: s.items.length } : s,
      );
    case 'toggleTopic': {
      const path = emptyPath(state);
      const topics = path.topics.includes(action.id) ? path.topics.filter((t) => t !== action.id) : [...path.topics, action.id];
      return { ...state, path: { ...path, topics } };
    }
    case 'reviewAttempt': {
      const review = state.review ?? { log: {}, extra: {} };
      const log = { ...review.log, [action.id]: [...(review.log[action.id] ?? []), { at: now, correct: action.correct }] };
      // A practice item that went wrong becomes a mistake, due in a few days.
      const extra = !action.isMistake && !action.correct ? { ...review.extra, [action.id]: now } : review.extra;
      return { ...state, review: { ...review, log: action.isMistake ? log : review.log, extra } };
    }
    case 'setPlacement':
      return {
        ...state,
        path: { ...emptyPath(state), placement: action.placement, checkpoints: action.checkpoints, claimed: action.claimed, current: undefined },
      };
    case 'ageHistory':
      return ageHistory(state, action.days);
    case 'addWeekLaterExamples': {
      const week = weekLaterExamples(Date.now());
      const proofread = state.proofread ?? { resolved: [] };
      const review = state.review ?? { log: {}, extra: {} };
      return {
        ...state,
        proofread: { ...proofread, missed: { ...proofread.missed, ...week.missed } },
        review: { ...review, log: { ...review.log, ...week.log } },
      };
    }
    case 'addVocabWord': {
      const prev = state.words[action.key];
      const status: WordStatus = prev && prev.status !== 'new' ? prev.status : 'learning';
      return {
        ...state,
        words: {
          ...state.words,
          [action.key]: { ...withStatus(prev, 'default', status, now), source: prev?.source ?? ('vocabulary' as const) },
        },
      };
    }
    case 'recordUnitCheck': {
      const prev = state.unitChecks?.[action.unit] ?? { attempts: [] };
      const { kind, passed } = action.attempt;
      const record = {
        ...prev,
        attempts: [...prev.attempts, action.attempt],
        completedAt: kind === 'check' && passed ? (prev.completedAt ?? now) : prev.completedAt,
        openedAt: kind === 'unlock' && passed ? (prev.openedAt ?? now) : prev.openedAt,
      };
      const path = emptyPath(state);
      // A completed unit is a checkpoint on the path (the demo's placeholder ones start the list).
      const completed = kind === 'check' && passed;
      const reached = new Set(path.checkpoints ?? DEMO_CHECKPOINTS);
      if (completed) reached.add(action.unit);
      return {
        ...state,
        unitChecks: { ...state.unitChecks, [action.unit]: record },
        path: completed ? { ...path, checkpoints: [...reached] } : path,
      };
    }
    case 'settleMistakes': {
      const review = state.review ?? { log: {}, extra: {} };
      const settled = { ...review.settled };
      for (const id of action.ids) settled[id] = { how: action.how, at: now };
      return { ...state, review: { ...review, settled } };
    }
    case 'recordVocabAssessment': {
      const vocabulary = { ...state.vocabulary };
      const words = { ...state.words };
      const extra = { ...state.review?.extra };
      for (const r of action.results) {
        const progress = { ...vocabulary[r.key] };
        // A wrong answer has to be shown right again, that way, to count.
        if (r.correct) progress[r.direction] = now;
        else delete progress[r.direction];
        vocabulary[r.key] = progress;
        // Wrong answers come back in The Squeeze, as practice for the next assessment.
        if (!r.correct) extra[`v:${r.key}`] = now;
      }
      // The word bank follows: right both ways is known; anything else is being learned.
      for (const key of new Set(action.results.map((r) => r.key))) {
        const p = vocabulary[key];
        const status: WordStatus = p.toSpanish && p.toEnglish ? 'known' : 'learning';
        const prev = words[key];
        words[key] = { ...withStatus(prev, 'default', status, now), source: prev?.source ?? ('vocabulary' as const) };
      }
      return { ...state, vocabulary, words, review: { log: {}, ...state.review, extra } };
    }
    case 'missProofread': {
      const proofread = state.proofread ?? { resolved: [] };
      // The first miss counts: when it was made decides when it comes back.
      if (proofread.missed?.[action.id]) return state;
      return { ...state, proofread: { ...proofread, missed: { ...proofread.missed, [action.id]: Date.now() } } };
    }
    case 'resetPlacement': {
      // The recommended order goes back to its default along with the starting point.
      const settings = { ...state.settings };
      delete settings.recommendedOrder;
      return {
        ...state,
        path: { topics: emptyPath(state).topics },
        review: state.review ? { ...state.review, unitAnswers: {} } : state.review,
        settings,
      };
    }
    case 'changeSettings':
      return {
        ...state,
        // The old place the recommended order was saved; settings replace it.
        path: { ...emptyPath(state), unlocked: undefined },
        settings: { ...settingsOf(state), ...action.settings },
      };
    case 'unitAnswers': {
      const review = state.review ?? { log: {}, extra: {} };
      const counts = { ...review.unitAnswers };
      for (const a of action.answers) {
        const c = counts[a.unit] ?? { correct: 0, total: 0 };
        counts[a.unit] = { correct: c.correct + (a.correct ? 1 : 0), total: c.total + 1, lastAt: now };
      }
      return { ...state, review: { ...review, unitAnswers: counts } };
    }
    case 'setOnboarded':
      return { ...state, onboarded: action.done };
    case 'setCurrentUnit':
      return { ...state, path: { ...emptyPath(state), current: action.id } };
    case 'setCheckpoints':
      return { ...state, path: { ...emptyPath(state), checkpoints: action.ids } };
    case 'resolveProofread': {
      const resolved = state.proofread?.resolved ?? [];
      return resolved.includes(action.id) ? state : { ...state, proofread: { resolved: [...resolved, action.id] } };
    }
    case 'setKeywords':
      return updateSet(state, action.setId, (s) => ({ ...s, keywords: action.keywords }));
    case 'addExerciseWord': {
      const { word } = action;
      const key = word.lexiconKey ?? word.es;
      const prev = state.words[key];
      const status: WordStatus = prev && prev.status !== 'new' ? prev.status : 'learning';
      const words = {
        ...state.words,
        [key]: { ...withStatus(prev, 'default', status, now), source: prev?.source ?? ('exercise' as const) },
      };
      if (word.lexiconKey) return { ...state, words };
      return {
        ...state,
        words,
        userWords: {
          ...state.userWords,
          [key]: { es: word.es, gloss: word.gloss, pos: word.pos, sentence: action.sentence, createdAt: now },
        },
      };
    }
    case 'resetAll':
      return { ...createDemoState(), settings: state.settings };
  }
}

interface Store {
  state: LearnerState;
  dispatch: React.Dispatch<Action>;
}

const LearnerContext = createContext<Store | null>(null);

export function LearnerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => save(state), [state]);
  return <LearnerContext.Provider value={{ state, dispatch }}>{children}</LearnerContext.Provider>;
}

export function useLearner(): Store {
  const store = useContext(LearnerContext);
  if (!store) throw new Error('useLearner must be used inside LearnerProvider');
  return store;
}

