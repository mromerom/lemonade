import { language } from '../languages';
import type { LexiconEntry, Sense } from '../types';
import { parseLexicon } from './parse';

export { loadStory } from './story';

/** The lexicon of the language being learned (src/languages/<code>/content/lexicon.txt). */
const parsed = parseLexicon(language.content.lexicon, language);
if (parsed.errors.length && import.meta.env?.DEV) {
  console.warn('[lemonade] lexicon problems (run npm run check:content):', parsed.errors);
}

export const lexicon = parsed.lexicon;

export function lookupTerm(key: string): LexiconEntry | undefined {
  return lexicon[key];
}

/** The sense used in context, falling back to the default. */
export function senseOf(entry: LexiconEntry | undefined, senseId?: string): Sense | undefined {
  if (!entry) return undefined;
  return entry.senses.find((s) => s.id === (senseId ?? 'default')) ?? entry.senses[0];
}
