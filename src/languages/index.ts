import { spanish } from './es';
import { ukrainian } from './uk';
import { setTextRules } from '../lib/locale';
import { DEFAULT_LANGUAGE } from './rules';
import type { LanguagePack } from './types';

/**
 * The languages Lemonade teaches, and the one in use. Add a language's pack
 * here (and its rules in ./rules.ts); see ./README.md.
 *
 * The language is chosen once, when the app starts: everything else reads
 * `language` and never names one. Switching saves the choice and reloads.
 */
export const LANGUAGES: readonly LanguagePack[] = [spanish, ukrainian];

const CHOICE_KEY = 'lemonade:language';

/** ?lang=<code> in the address, saved as the choice; otherwise the saved choice. */
function chosen(): string {
  try {
    const fromUrl = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : null;
    if (fromUrl && LANGUAGES.some((l) => l.code === fromUrl)) localStorage.setItem(CHOICE_KEY, fromUrl);
    return localStorage.getItem(CHOICE_KEY) ?? DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/** The language being learned. */
export const language: LanguagePack =
  LANGUAGES.find((l) => l.code === chosen()) ?? LANGUAGES.find((l) => l.code === DEFAULT_LANGUAGE)!;

// Lowercasing, sorting and word splitting follow the language from here on.
setTextRules({ code: language.code, wordJoiners: language.wordJoiners, readingMarks: language.readingMarks });

/** The languages to offer: the listed ones, and the one in use even if it isn't listed yet. */
export const OFFERED: readonly LanguagePack[] = LANGUAGES.filter((l) => l.listed || l === language);

/** Switch to another language: each keeps its own progress. */
export function chooseLanguage(code: string) {
  try {
    localStorage.setItem(CHOICE_KEY, code);
  } catch {
    // Storage unavailable: the choice lasts until the page reloads.
  }
  // A ?lang= in the address would choose again on reload, so drop it.
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    location.replace(url.toString());
  } else {
    location.reload();
  }
}

export type * from './types';
