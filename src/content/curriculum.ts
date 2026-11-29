import raw from './curriculum.txt?raw';
import { parseCurriculum } from './curriculumParse';

export * from './curriculumParse';

export const curriculum = parseCurriculum(raw);
if (curriculum.errors.length && import.meta.env?.DEV) {
  console.warn('[lemonade] curriculum problems (run npm run check:content):', curriculum.errors);
}
