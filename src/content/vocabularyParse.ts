/** Parser for vocabulary.txt. No imports, so the content checker can use it. */

export interface VocabFunction {
  id: string;
  title: string;
  about: string;
  words: string[];
}

export interface Vocabulary {
  intro: string;
  functions: VocabFunction[];
  /** Curriculum topic id -> extra words beyond its readings */
  topicExtras: Record<string, string[]>;
  errors: { line: number; message: string }[];
}

export function parseVocabulary(source: string): Vocabulary {
  const out: Vocabulary = { intro: '', functions: [], topicExtras: {}, errors: [] };
  let section: { kind: 'intro' } | { kind: 'function'; fn: VocabFunction } | { kind: 'topic'; id: string } | null = null;
  const list = (value: string) => value.split(',').map((w) => w.trim()).filter(Boolean);

  source.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || (line.startsWith('#') && !line.startsWith('## '))) return;
    if (line === '## intro') {
      section = { kind: 'intro' };
      return;
    }
    const head = /^## (function|topic) ([a-z0-9-]+)$/.exec(line);
    if (head) {
      if (head[1] === 'function') {
        const fn: VocabFunction = { id: head[2], title: '', about: '', words: [] };
        out.functions.push(fn);
        section = { kind: 'function', fn };
      } else {
        out.topicExtras[head[2]] = out.topicExtras[head[2]] ?? [];
        section = { kind: 'topic', id: head[2] };
      }
      return;
    }
    const field = /^([a-z]+):\s*(.*)$/.exec(line);
    const s = section as typeof section;
    if (!s || !field) {
      out.errors.push({ line: n, message: `Can't read "${line}"` });
      return;
    }
    const [, name, value] = field;
    if (s.kind === 'intro' && name === 'text') out.intro = value;
    else if (s.kind === 'function' && (name === 'title' || name === 'about')) s.fn[name] = value;
    else if (s.kind === 'function' && name === 'words') s.fn.words = list(value);
    else if (s.kind === 'topic' && name === 'words') out.topicExtras[s.id].push(...list(value));
    else out.errors.push({ line: n, message: `Unknown field "${name}" here` });
  });
  return out;
}
