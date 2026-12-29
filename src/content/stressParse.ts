/**
 * Parses a language's stress list (content/stress.txt): one word per line,
 * "word: the word with its stressed vowel marked", lines starting with # are
 * comments. Pure, so the content check can use it.
 *
 *   кава: ка́ва
 */
export interface StressList {
  /** Lowercase word, with ' for any apostrophe → where the mark goes: the index of the letter it follows */
  marks: ReadonlyMap<string, number>;
  errors: { line: number; message: string }[];
}

const MARK = '\u0301';

export function parseStress(raw: string): StressList {
  const marks = new Map<string, number>();
  const errors: StressList['errors'] = [];
  raw.split('\n').forEach((line, i) => {
    const text = line.trim();
    if (!text || text.startsWith('#')) return;
    const m = /^([^:]+):\s*(\S+)$/.exec(text);
    const at = m ? m[2].indexOf(MARK) : -1;
    if (!m || at < 1 || m[2].indexOf(MARK, at + 1) !== -1 || m[2].replace(MARK, '') !== m[1].trim()) {
      errors.push({ line: i + 1, message: 'should be "word: the word with one stress mark (U+0301) after its stressed vowel"' });
      return;
    }
    if (marks.has(m[1].trim())) errors.push({ line: i + 1, message: `"${m[1].trim()}" is listed twice` });
    marks.set(m[1].trim(), at);
  });
  return { marks, errors };
}
