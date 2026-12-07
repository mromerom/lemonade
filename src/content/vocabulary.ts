import raw from './vocabulary.txt?raw';
import { parseVocabulary } from './vocabularyParse';

export * from './vocabularyParse';

export const vocabulary = parseVocabulary(raw);
