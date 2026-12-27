import raw from './content/forms.txt?raw';

/**
 * Every form of the words Lemonade Ukrainian uses (content/forms.txt): for
 * telling another form of the right word from a misspelling, and naming it.
 */

/** Part of speech, as forms.txt writes it */
export type FormPos = 'n' | 'v' | 'adj' | 'pron' | 'num' | 'name' | string;

export interface Paradigm {
  lemma: string;
  pos: FormPos;
  /** Form -> what it is: "accusative singular", "present, я"… */
  forms: Map<string, string[]>;
}

function parse(text: string): Paradigm[] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((line) => {
      const [head, ...parts] = line.split(' | ');
      const [lemma, pos] = head.trim().split(' ');
      const forms = new Map<string, string[]>();
      for (const part of parts) {
        const [form, tags] = part.split(': ');
        forms.set(form.trim(), tags.split(', ').map((t) => t.trim()).filter(Boolean));
      }
      return { lemma, pos, forms };
    });
}

export const PARADIGMS: readonly Paradigm[] = parse(raw);

const byForm = new Map<string, Paradigm[]>();
for (const p of PARADIGMS) {
  for (const form of p.forms.keys()) byForm.set(form, [...(byForm.get(form) ?? []), p]);
}

/** The words this form can belong to. */
export function paradigmsOf(form: string): Paradigm[] {
  return byForm.get(form.toLowerCase()) ?? [];
}

/** The word's own entry, by its dictionary form. */
export function paradigm(lemma: string): Paradigm | undefined {
  return PARADIGMS.find((p) => p.lemma.toLowerCase() === lemma.toLowerCase());
}
