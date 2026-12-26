import { language } from '../languages';
import { parseCurriculum } from './curriculumParse';

export * from './curriculumParse';

/** The curriculum of the language being learned. */
export const curriculum = parseCurriculum(language.content.curriculum);
if (curriculum.errors.length && import.meta.env?.DEV) {
  console.warn('[lemonade] curriculum problems (run npm run check:content):', curriculum.errors);
}
