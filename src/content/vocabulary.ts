import { language } from '../languages';
import { parseVocabulary } from './vocabularyParse';

export * from './vocabularyParse';

/** The Vocabulary section's lists for the language being learned. */
export const vocabulary = parseVocabulary(language.content.vocabulary);
