/** Parser for curriculum.txt. No imports, so scripts and the server can use it too. */

export type Level = 'A1' | 'A2' | 'B1';
export const LEVELS: Level[] = ['A1', 'A2', 'B1'];

export type Practice =
  | { kind: 'reading'; textId: string }
  | { kind: 'writing'; topic?: string; addon?: string }
  | { kind: 'proofread'; area: string };

export interface Unit {
  id: string;
  level: Level;
  title: string;
  about: string;
  /** Why it's here, with {sourceKey} citations */
  why: string;
  requires: string[];
  practice: Practice[];
}

export interface Topic {
  id: string;
  title: string;
  about: string;
}

export interface Curriculum {
  intro: string;
  /** What the recommended order (the lock) is based on */
  lock: string;
  units: Unit[];
  topics: Topic[];
  /** key → APA reference */
  sources: Record<string, string>;
  errors: { line: number; message: string }[];
}

function parsePractice(item: string): Practice | string {
  const [kind, ...rest] = item.trim().split(/\s+/);
  const arg = rest.join(' ');
  if (kind === 'reading' && arg) return { kind: 'reading', textId: arg };
  if (kind === 'proofread' && arg) return { kind: 'proofread', area: arg };
  if (kind === 'writing') {
    const m = /^(topic|addon)=([a-z-]+)$/.exec(arg);
    if (m) return m[1] === 'topic' ? { kind: 'writing', topic: m[2] } : { kind: 'writing', addon: m[2] };
  }
  return `Can't read practice "${item.trim()}"`;
}

export function parseCurriculum(source: string): Curriculum {
  const out: Curriculum = { intro: '', lock: '', units: [], topics: [], sources: {}, errors: [] };
  type Section = { kind: 'unit'; unit: Unit } | { kind: 'topic'; topic: Topic } | { kind: 'source'; key: string } | { kind: 'intro' | 'lock' };
  let section: Section | null = null;

  source.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || (line.startsWith('#') && !line.startsWith('## '))) return;
    const head = /^## (unit|topic|source) ([a-z0-9-]+)$/.exec(line);
    if (head) {
      if (head[1] === 'unit') {
        const unit: Unit = { id: head[2], level: 'A1', title: '', about: '', why: '', requires: [], practice: [] };
        out.units.push(unit);
        section = { kind: 'unit', unit };
      } else if (head[1] === 'topic') {
        const topic: Topic = { id: head[2], title: '', about: '' };
        out.topics.push(topic);
        section = { kind: 'topic', topic };
      } else section = { kind: 'source', key: head[2] };
      return;
    }
    if (line === '## intro' || line === '## lock') {
      section = { kind: line === '## intro' ? 'intro' : 'lock' };
      return;
    }
    const s = section as Section | null;
    if (!s) return out.errors.push({ line: n, message: `Text outside a section: ${line}` }) && undefined;
    if (s.kind === 'source') {
      out.sources[s.key] = out.sources[s.key] ? `${out.sources[s.key]} ${line}` : line;
      return;
    }
    const field = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!field) return out.errors.push({ line: n, message: `Can't read "${line}"` }) && undefined;
    const [, name, value] = field;
    if (s.kind !== 'unit' && s.kind !== 'topic') {
      if (name === 'text') out[s.kind] = value;
      else out.errors.push({ line: n, message: `Unknown ${s.kind} field "${name}"` });
      return;
    }
    if (s.kind === 'topic') {
      if (name === 'title' || name === 'about') s.topic[name] = value;
      else out.errors.push({ line: n, message: `Unknown topic field "${name}"` });
      return;
    }
    const u = s.unit;
    switch (name) {
      case 'level':
        if (value === 'A1' || value === 'A2' || value === 'B1') u.level = value;
        else out.errors.push({ line: n, message: `Level must be A1, A2 or B1, not "${value}"` });
        break;
      case 'title':
      case 'about':
      case 'why':
        u[name] = value;
        break;
      case 'requires':
        u.requires = value.split(',').map((x) => x.trim()).filter(Boolean);
        break;
      case 'practice':
        for (const item of value.split('|')) {
          const p = parsePractice(item);
          if (typeof p === 'string') out.errors.push({ line: n, message: p });
          else u.practice.push(p);
        }
        break;
      default:
        out.errors.push({ line: n, message: `Unknown unit field "${name}"` });
    }
  });
  return out;
}

/** The {key} citations in a text. */
export function citations(text: string): string[] {
  return [...text.matchAll(/\{([a-z0-9-]+)\}/g)].map((m) => m[1]);
}

/** "Savignon, S. J. (1997). …" → "Savignon, 1997"; two authors → "A & B, year"; more → "A et al., year". */
export function shortCite(reference: string): string {
  const year = /\((\d{4})\)/.exec(reference)?.[1] ?? 'n.d.';
  const authors = reference.slice(0, reference.indexOf('(')).trim();
  const surnames = authors
    .split(/,\s*(?:&\s*)?|\s*&\s*/)
    .filter((p) => p && !/^([A-Z]\.\s*)+$/.test(p.trim()))
    .map((p) => p.trim().replace(/\.$/, ''));
  const names = surnames.length > 2 ? `${surnames[0]} et al.` : surnames.join(' & ');
  return `${names}, ${year}`;
}
