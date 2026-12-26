import { parseStory, type ParsedStory } from './parse';

/** Parse a reading's text file; problems are listed by npm run check:content. */
export function loadStory(raw: string, file: string): ParsedStory {
  const { story, errors } = parseStory(raw, file);
  if (errors.length && import.meta.env?.DEV) {
    console.warn(`[lemonade] problems in ${file} (run npm run check:content):`, errors);
  }
  if (!story) throw new Error(`Couldn't read ${file}`);
  return story;
}
