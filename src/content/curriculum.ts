import { language } from '../languages';
import { LEVELS, parseCurriculum } from './curriculumParse';

export * from './curriculumParse';

/** The curriculum of the language being learned. */
export const curriculum = parseCurriculum(language.content.curriculum);
if (curriculum.errors.length && import.meta.env?.DEV) {
  console.warn('[lemonade] curriculum problems (run npm run check:content):', curriculum.errors);
}

/** The levels this curriculum has units in, easiest first (Ukrainian stops at A2). */
export const levels = LEVELS.filter((level) => curriculum.units.some((u) => u.level === level));
