/**
 * Saving progress to a file and loading it back: the learner's way to keep
 * it, move it to another browser or device, or restore it, while it lives
 * only in this browser's storage.
 *
 * A file holds every language's learner, as saved. Loading one replaces the
 * learners it holds and leaves the others; each is brought up to date
 * (store/migrate.ts) when its language next loads, as any saved learner is.
 */
import { LANGUAGES } from '../languages';
import { learnerKey } from '../store/storageKey';
import type { LearnerState } from '../types';

const FORMAT = 1;

export interface Backup {
  app: 'lemonade';
  format: number;
  /** ISO time the file was made */
  exportedAt: string;
  /** Each language's learner, by language code */
  learners: Record<string, LearnerState>;
}

/** What a file holds for one language, to show before loading it. */
export interface BackupLanguage {
  name: string;
  lessonsDone: number;
  words: number;
}

export type ReadBackup = { backup: Backup; languages: BackupLanguage[] } | { error: string };

/** Every language's learner: the one in use from memory (it may not have reached storage), the others as saved. */
export function createBackup(current: { code: string; state: LearnerState }): Backup {
  const learners: Record<string, LearnerState> = {};
  for (const { code } of LANGUAGES) {
    const state = code === current.code ? current.state : saved(code);
    if (state) learners[code] = state;
  }
  return { app: 'lemonade', format: FORMAT, exportedAt: new Date().toISOString(), learners };
}

function saved(code: string): LearnerState | undefined {
  try {
    const raw = localStorage.getItem(learnerKey(code));
    return raw ? (JSON.parse(raw) as LearnerState) : undefined;
  } catch {
    return undefined;
  }
}

/** Download the file: lemonade-progress-2026-12-31.json */
export function downloadBackup(backup: Backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // The learner's own date, not UTC's: en-CA writes it as 2026-12-31.
  link.download = `lemonade-progress-${new Date(backup.exportedAt).toLocaleDateString('en-CA')}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Read a file's text, and say what it holds, or what's wrong with it. */
export function readBackup(text: string): ReadBackup {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'This file isn’t a Lemonade progress file: it can’t be read.' };
  }
  if (data?.app !== 'lemonade' || typeof data.learners !== 'object' || data.learners === null) {
    return { error: 'This file isn’t a Lemonade progress file.' };
  }
  if (typeof data.format !== 'number' || data.format > FORMAT) {
    return { error: 'This file was made by a newer version of Lemonade. Reload the page and try again.' };
  }
  // Only the languages this version teaches, with a learner it can load.
  const learners: Record<string, LearnerState> = {};
  for (const [code, state] of Object.entries(data.learners)) {
    if (LANGUAGES.some((l) => l.code === code) && state?.version === 2) learners[code] = state;
  }
  if (!Object.keys(learners).length) return { error: 'This file has no progress in it that Lemonade can load.' };
  const backup = { ...(data as Backup), learners };
  const languages = Object.entries(learners).map(([code, state]) => ({
    name: LANGUAGES.find((l) => l.code === code)!.name,
    lessonsDone: Object.values(state.lessons ?? {}).filter((l) => l.stage === 'done').length,
    words: Object.keys(state.words ?? {}).length,
  }));
  return { backup, languages };
}

/** Replace the learners the file holds. Throws when storage can't be written. */
export function restoreBackup(backup: Backup) {
  for (const [code, state] of Object.entries(backup.learners)) {
    localStorage.setItem(learnerKey(code), JSON.stringify(state));
  }
}
