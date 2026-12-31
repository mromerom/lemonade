import raw from './content/forms.txt?raw';
import type { FormReading } from '../../types';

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

/** forms.txt's names for the tenses that the lexicon names otherwise */
const TENSE_NAMES: Record<string, string> = { 'command form': 'imperative' };
const VERB_TAGS = ['infinitive', 'present', 'past', 'future', 'command form'];

/**
 * What a form of a word can be, as readings: "дає" of "давати" is the
 * present, він/вона. A form's tags list its readings one after another: a
 * case reading is one tag ("dative singular"), a verb reading is its tense
 * and then its person, except the infinitive ("present", "він/вона").
 */
export function readingsOf(lemma: string, form: string): FormReading[] | undefined {
  const tags = paradigm(lemma)?.forms.get(form.toLowerCase());
  if (!tags) return undefined;
  const readings: FormReading[] = [];
  for (let i = 0; i < tags.length; i++) {
    const tag = tags[i];
    if (!VERB_TAGS.includes(tag)) {
      const [name, ...features] = tag.split(' ');
      readings.push({ case: { case: name, features } });
    } else if (tag === 'infinitive') {
      readings.push({ verb: { tense: tag } });
    } else {
      readings.push({ verb: { tense: TENSE_NAMES[tag] ?? tag, person: tags[++i] } });
    }
  }
  return readings;
}
