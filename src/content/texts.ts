import { language } from '../languages';
import type { Text } from '../types';

/** The readings of the language being learned. */
export const texts: readonly Text[] = language.texts;

export function getText(id: string): Text | undefined {
  return texts.find((t) => t.id === id);
}
