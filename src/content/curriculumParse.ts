/** Parser for curriculum.txt. No imports, so scripts and the server can use it too. */

export type Level = 'A1' | 'A2' | 'B1';
export const LEVELS: Level[] = ['A1', 'A2', 'B1'];

export type Practice =
  | { kind: 'reading'; textId: string }
  | { kind: 'writing'; topic?: string; addon?: string }
  | { kind: 'proofread'; area: string };

/** A sentence that shows what a unit teaches: the language, with the part it's about ==highlighted==. */
export interface UnitExample {
  text: string;
  en: string;
  /** How the highlighted form comes about, in English with the language *marked*: "*Київ → у Києві*" */
  form?: string;
}

/** Something a unit points elsewhere for: an exception, or what it leaves out. */
export interface Pointer {
  /** English, with the language *marked* */
  text: string;
  /** The unit that covers it, if one does */
  unit?: string;
}

export interface Unit {
  id: string;
  level: Level;
  title: string;
  about: string;
  /** Why it's here, with {sourceKey} citations */
  why: string;
  requires: string[];
  practice: Practice[];
  /** What the learner will be able to do: "You'll be able to say where things are…" */
  can?: string;
  examples: UnitExample[];
  /** What it's about, in a paragraph or two; [[grammar case]] links to the glossary */
  intro: string[];
  /** How it works, as a table: the first row is the header */
  table: string[][];
  /** How it works, as short cards beside the table */
  notes: { title: string; body: string }[];
  /** The rules, as the conclusion sums them up */
  rules: string[];
  exceptions: Pointer[];
  /** What it leaves out, and where that's covered */
  later: Pointer[];
  /** What the content was checked against, with {sourceKey} citations */
  checked?: string;
  /** Who has reviewed the content as a native speaker, if anyone */
  reviewed?: string;
}

/**
 * A cheat sheet that isn't one unit's explanation: a reference table, like
 * prepositions and the cases they take. It shows with the unit it belongs to.
 */
export interface Sheet {
  id: string;
  title: string;
  about: string;
  /** The unit it belongs to, and that rows without one of their own come with */
  unit: string;
  /** Short labels used as table cells (Locative, Genitive…): shown as coloured tags, in this order */
  tags: string[];
  head: string[];
  /**
   * The table's rows, each with the unit that brings it, so the sheet grows as
   * units open. A row whose first cell is empty belongs to the row above it
   * (another use of the same preposition, say).
   */
  rows: SheetRow[];
  notes: { title: string; body: string }[];
  /** What the content was checked against, with {sourceKey} citations */
  checked?: string;
  /** Who has reviewed the content as a native speaker, if anyone */
  reviewed?: string;
}

export interface SheetRow {
  cells: string[];
  unit: string;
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
  sheets: Sheet[];
  topics: Topic[];
  /** key → APA reference */
  sources: Record<string, string>;
  /** Grammar terms a unit's intro can link to with [[term]]: term → what it means, in English */
  terms: Record<string, string>;
  errors: { line: number; message: string }[];
}

/** "a | b | c" → ["a", "b", "c"] */
const cells = (value: string) => value.split('|').map((c) => c.trim());

function parsePractice(item: string): Practice | string {
  const [kind, ...rest] = item.trim().split(/\s+/);
  const arg = rest.join(' ');
  if (kind === 'reading' && arg) return { kind: 'reading', textId: arg };
  if (kind === 'proofread' && arg) return { kind: 'proofread', area: arg };
  if (kind === 'writing') {
    // "topic=present", "addon=gender", or both: "topic=describe addon=gender"
    const pairs = rest.map((r) => /^(topic|addon)=([a-z-]+)$/.exec(r));
    if (pairs.length && pairs.every(Boolean)) {
      const get = (key: string) => pairs.find((m) => m![1] === key)?.[2];
      return { kind: 'writing', topic: get('topic'), addon: get('addon') };
    }
  }
  return `Can't read practice "${item.trim()}"`;
}

function parseSheetField(sheet: Sheet, name: string, value: string, unit: string | undefined, error: (message: string) => void) {
  if (unit && name !== 'table') return error(`Only table rows can name a unit ("table ${unit}: …")`);
  switch (name) {
    case 'title':
    case 'about':
    case 'unit':
    case 'checked':
    case 'reviewed':
      sheet[name] = value;
      break;
    case 'tags':
      sheet.tags = value.split(',').map((t) => t.trim()).filter(Boolean);
      break;
    case 'table':
      if (!sheet.head.length) {
        if (unit) error('The first table: line is the header, which needs no unit');
        sheet.head = cells(value);
      } else sheet.rows.push({ cells: cells(value), unit: unit ?? '' });
      break;
    case 'note': {
      const [title, body] = cells(value);
      if (!body) error('note: is "title | text"');
      else sheet.notes.push({ title, body });
      break;
    }
    default:
      error(`Unknown sheet field "${name}"`);
  }
}

export function parseCurriculum(source: string): Curriculum {
  const out: Curriculum = { intro: '', lock: '', units: [], sheets: [], topics: [], sources: {}, terms: {}, errors: [] };
  type Section =
    | { kind: 'unit'; unit: Unit }
    | { kind: 'topic'; topic: Topic }
    | { kind: 'sheet'; sheet: Sheet }
    | { kind: 'source' | 'term'; key: string }
    | { kind: 'intro' | 'lock' };
  let section: Section | null = null;

  source.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || (line.startsWith('#') && !line.startsWith('## '))) return;
    const term = /^## term ([\p{L} -]+)$/u.exec(line);
    if (term) {
      section = { kind: 'term', key: term[1].trim().toLowerCase() };
      return;
    }
    const head = /^## (unit|sheet|topic|source) ([a-z0-9-]+)$/.exec(line);
    if (head) {
      if (head[1] === 'unit') {
        const unit: Unit = {
          id: head[2],
          level: 'A1',
          title: '',
          about: '',
          why: '',
          requires: [],
          practice: [],
          examples: [],
          intro: [],
          table: [],
          notes: [],
          rules: [],
          exceptions: [],
          later: [],
        };
        out.units.push(unit);
        section = { kind: 'unit', unit };
      } else if (head[1] === 'sheet') {
        const sheet: Sheet = { id: head[2], title: '', about: '', unit: '', tags: [], head: [], rows: [], notes: [] };
        out.sheets.push(sheet);
        section = { kind: 'sheet', sheet };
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
    if (s.kind === 'source' || s.kind === 'term') {
      const into = s.kind === 'source' ? out.sources : out.terms;
      into[s.key] = into[s.key] ? `${into[s.key]} ${line}` : line;
      return;
    }
    if (s.kind === 'sheet') {
      // A sheet's table rows can name the unit that brings them: "table a1-locative: …"
      const field = /^([a-z]+)(?: ([a-z0-9-]+))?:\s*(.*)$/.exec(line);
      if (!field) return out.errors.push({ line: n, message: `Can't read "${line}"` }) && undefined;
      const [, name, unit, value] = field;
      parseSheetField(s.sheet, name, value, unit, (message) => out.errors.push({ line: n, message }));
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
      case 'can':
      case 'checked':
      case 'reviewed':
        u[name] = value;
        break;
      case 'intro':
        u.intro.push(value);
        break;
      case 'rule':
        u.rules.push(value);
        break;
      case 'example': {
        const [text, en, form] = cells(value);
        if (!text || !en) out.errors.push({ line: n, message: 'example: is "sentence | English", optionally "| how the form comes about"' });
        else u.examples.push({ text, en, ...(form && { form }) });
        break;
      }
      case 'table':
        u.table.push(cells(value));
        break;
      case 'note': {
        const [title, body] = cells(value);
        if (!body) out.errors.push({ line: n, message: 'note: is "title | text"' });
        else u.notes.push({ title, body });
        break;
      }
      case 'exception':
      case 'later': {
        const [text, unit] = cells(value);
        (name === 'exception' ? u.exceptions : u.later).push({ text, ...(unit && { unit }) });
        break;
      }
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
  for (const sheet of out.sheets) for (const row of sheet.rows) row.unit ||= sheet.unit;
  return out;
}

/** A piece of text: plain, or a link to a glossary term. */
export type TermPart = { text: string; term?: string };

/** Splits out [[term]] and [[shown|term]] links: [[grammar case]], [[cases|grammar case]]. */
export function termParts(text: string): TermPart[] {
  return text.split(/(\[\[[^\]]+\]\])/).map((part) => {
    const link = /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/.exec(part);
    return link ? { text: link[1], term: (link[2] ?? link[1]).trim().toLowerCase() } : { text: part };
  });
}

/** The glossary terms a text links to. */
export function termLinks(text: string): string[] {
  return termParts(text).flatMap((p) => (p.term ? [p.term] : []));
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
