/** Parsers for the exercise content files. No imports, so the server can use them too. */

export interface WritingTopic {
  id: string;
  title: string;
  about: string;
  prompts: string[];
}

export interface WritingAddon {
  id: string;
  title: string;
  about: string;
  /** The line added under each prompt */
  twist: string;
}

export interface ProofreadSeed {
  id: string;
  sentence: string;
  /** Corrected versions; empty when the sentence has no mistake */
  fixes: string[];
  note: string;
  area?: string;
}

export interface ContentError {
  file: string;
  line: number;
  message: string;
}

/** Lines with their numbers, comments dropped. */
function lines(source: string) {
  return source
    .split('\n')
    .map((text, i) => ({ text: text.trim(), n: i + 1 }))
    .filter((l) => !l.text.startsWith('#') || l.text.startsWith('## '));
}

export function parsePrompts(source: string, file = 'exercises/prompts.txt') {
  const topics: WritingTopic[] = [];
  const addons: WritingAddon[] = [];
  const errors: ContentError[] = [];
  let current: { kind: 'topic'; v: WritingTopic } | { kind: 'addon'; v: WritingAddon } | null = null;

  for (const { text, n } of lines(source)) {
    if (!text) continue;
    const head = /^## (topic|addon) ([a-z-]+)$/.exec(text);
    if (head) {
      if (head[1] === 'topic') {
        const v: WritingTopic = { id: head[2], title: '', about: '', prompts: [] };
        topics.push(v);
        current = { kind: 'topic', v };
      } else {
        const v: WritingAddon = { id: head[2], title: '', about: '', twist: '' };
        addons.push(v);
        current = { kind: 'addon', v };
      }
      continue;
    }
    if (!current) {
      errors.push({ file, line: n, message: `Text before the first "## topic" or "## addon": ${text}` });
      continue;
    }
    if (text.startsWith('- ') && current.kind === 'topic') {
      current.v.prompts.push(text.slice(2).trim());
      continue;
    }
    const field = /^(title|about|twist):\s*(.*)$/.exec(text);
    if (field && !(field[1] === 'twist' && current.kind === 'topic')) {
      (current.v as unknown as Record<string, string>)[field[1]] = field[2];
      continue;
    }
    errors.push({ file, line: n, message: `Can't read "${text}"` });
  }

  for (const t of topics) {
    if (!t.title) errors.push({ file, line: 0, message: `Topic "${t.id}" has no title` });
    if (t.prompts.length < 5) errors.push({ file, line: 0, message: `Topic "${t.id}" needs at least 5 prompts` });
  }
  for (const a of addons) {
    if (!a.title || !a.twist) errors.push({ file, line: 0, message: `Add-on "${a.id}" needs a title and a twist` });
  }
  return { topics, addons, errors };
}

export function parseProofread(source: string, file = 'exercises/proofread.txt') {
  const items: ProofreadSeed[] = [];
  const errors: ContentError[] = [];
  const blocks: { n: number; lines: string[] }[] = [];
  let block: { n: number; lines: string[] } | null = null;
  for (const { text, n } of lines(source)) {
    if (!text) {
      block = null;
      continue;
    }
    if (!block) blocks.push((block = { n, lines: [] }));
    block.lines.push(text);
  }

  for (const b of blocks) {
    const [sentence, ...rest] = b.lines;
    const item: ProofreadSeed = { id: `seed-${items.length + 1}`, sentence, fixes: [], note: '' };
    let correct = false;
    for (const l of rest) {
      const field = /^(fix|note|area):\s*(.*)$/.exec(l);
      if (l === 'correct') correct = true;
      else if (field?.[1] === 'fix') item.fixes.push(field[2]);
      else if (field?.[1] === 'note') item.note = field[2];
      else if (field?.[1] === 'area') item.area = field[2];
      else errors.push({ file, line: b.n, message: `Can't read "${l}"` });
    }
    if (correct && item.fixes.length) errors.push({ file, line: b.n, message: 'A sentence is either "correct" or has fix: lines, not both' });
    if (!correct && !item.fixes.length) errors.push({ file, line: b.n, message: 'Add fix: lines, or "correct" if there is no mistake' });
    if (!item.note) errors.push({ file, line: b.n, message: 'Every sentence needs a note: explaining the mistake, or why it is right' });
    if (item.fixes.some((f) => f === sentence)) errors.push({ file, line: b.n, message: 'A fix is the same as the sentence' });
    items.push(item);
  }
  return { items, errors };
}

// ---------- Unit checks ----------

/** The three parts of a unit's check: fill in the blank, Proofread, and writing a sentence. */
export type CheckPart = 'fill' | 'proofread' | 'write';

export interface UnitCheckItem {
  /** "<unit>:<part>:<n>", e.g. "a2-preterite:fill:3" */
  id: string;
  unit: string;
  part: CheckPart;
  /** fill: the sentence, with ___ for the blank; proofread: the sentence(s) with mistakes; write: the prompt */
  text: string;
  /** fill: what goes in the blank; proofread: the corrected versions */
  answers: string[];
  /** fill: the English, with any hint */
  en?: string;
  /** write: what the sentence has to use, for the AI check ("the pretérito indefinido") */
  form?: string;
  /** Questions on the same point stand in for each other when a missed one comes back */
  point: string;
  note?: string;
  /** proofread: the Proofread area (for The Squeeze) */
  area?: string;
  /** B1 proofread: 1 one long sentence, 2 mistakes; 2 one long sentence, 3; 3 two sentences, 3 or more */
  step?: 1 | 2 | 3;
}

/**
 * unit-checks.txt: "## unit <id>", then blocks separated by blank lines,
 * each starting "fill:", "proofread:" or "write:" with fields under it.
 */
export function parseUnitChecks(source: string, file = 'exercises/unit-checks.txt') {
  const items: UnitCheckItem[] = [];
  const errors: ContentError[] = [];
  let unit = '';
  let item: UnitCheckItem | null = null;
  const count = new Map<string, number>();

  const finish = (n: number) => {
    if (!item) return;
    const where = { file, line: n };
    if (!item.point) errors.push({ ...where, message: `${item.part}: add a point: line` });
    if (item.part === 'fill' && item.text.split('___').length !== 2) errors.push({ ...where, message: 'A fill sentence needs exactly one ___' });
    if (item.part !== 'write' && !item.answers.length) errors.push({ ...where, message: `${item.part}: add an answer: / fix: line` });
    if (item.part === 'write' && !item.form) errors.push({ ...where, message: 'write: add a form: line (what the sentence has to use)' });
    if (item.part === 'proofread' && !item.area) errors.push({ ...where, message: 'proofread: add an area: line' });
    items.push(item);
    item = null;
  };

  let last = 0;
  for (const { text, n } of lines(source)) {
    last = n;
    if (!text) {
      finish(n);
      continue;
    }
    const head = /^## unit ([a-z0-9-]+)$/.exec(text);
    if (head) {
      finish(n);
      unit = head[1];
      continue;
    }
    const start = /^(fill|proofread|write):\s*(.+)$/.exec(text);
    if (start && !item) {
      if (!unit) errors.push({ file, line: n, message: 'Questions go under a "## unit <id>" heading' });
      const part = start[1] as CheckPart;
      const k = `${unit}:${part}`;
      count.set(k, (count.get(k) ?? 0) + 1);
      item = { id: `${k}:${count.get(k)}`, unit, part, text: start[2], answers: [], point: '' };
      continue;
    }
    const field = /^(answer|fix|en|form|point|note|area|step):\s*(.*)$/.exec(text);
    if (!item || !field) {
      errors.push({ file, line: n, message: `Can't read "${text}"` });
      continue;
    }
    const [, key, value] = field;
    if (key === 'answer' || key === 'fix') item.answers.push(...value.split('|').map((v) => v.trim()).filter(Boolean));
    else if (key === 'step') {
      if (value !== '1' && value !== '2' && value !== '3') errors.push({ file, line: n, message: 'step: is 1, 2 or 3' });
      else item.step = Number(value) as 1 | 2 | 3;
    } else (item as unknown as Record<string, string>)[key] = value;
  }
  finish(last);
  return { items, errors };
}
