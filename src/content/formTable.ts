/**
 * The grammar of the lexicon's inflected forms, from the language's table of
 * every form (forms.txt for Ukrainian), so that each fact is written once.
 *
 * A form with a lemma (дає, from давати) takes its form: or case: from the
 * table. The lexicon writes one only to choose, when the table gives the form
 * more than one reading: парку can be the genitive, dative, locative or
 * vocative, and the lexicon says which the readings use. Dictionary forms
 * aren't filled in: their grammar is written only where it's needed (дати is
 * the infinitive).
 *
 * The English meaning of each form is written in the lexicon, not worked out
 * from the table: see "Meanings of forms" in src/languages/README.md.
 */
import type { CaseForm, FormReading, Lexicon, VerbForm } from '../types';
import type { ParseError } from './parse';

export type FormReadings = (lemma: string, form: string) => FormReading[] | undefined;

const verbLabel = (f: VerbForm) => [f.person, f.tense].filter(Boolean).join(', ');
const caseLabel = (c: CaseForm) => [c.case, ...c.features].join(', ');

/** Fill in each inflected form's grammar from the table, and report lines the table contradicts or makes unneeded. */
export function fillFromFormTable(lexicon: Lexicon, readingsOf: FormReadings, file: string): ParseError[] {
  const errors: ParseError[] = [];
  for (const entry of Object.values(lexicon)) {
    for (const sense of entry.senses) {
      if (!sense.lemma || sense.pos === 'phrase') continue;
      const readings = readingsOf(sense.lemma, entry.term);
      if (!readings) continue; // Not in the table: the lexicon's lines stand.
      const report = (message: string) => errors.push({ file, line: 0, message: `"${entry.term}": ${message}` });

      const verbs = readings.flatMap((r) => ('verb' in r ? [r.verb] : []));
      [sense.form] = settle(sense.form ? [sense.form] : [], verbs, 'form', verbLabel, report);
      const cases = readings.flatMap((r) => ('case' in r ? [r.case] : []));
      const used = settle(sense.cases ?? [], cases, 'case', caseLabel, report);
      sense.cases = used.length ? used : undefined;
    }
  }
  return errors;
}

/**
 * The readings a form uses: the ones the lexicon wrote, which have to be
 * among the table's, or else the table's only one. With none written and
 * several in the table, the lexicon has to choose.
 */
function settle<T>(written: T[], table: T[], field: 'form' | 'case', label: (x: T) => string, report: (message: string) => void): T[] {
  if (written.length) {
    const unknown = written.find((w) => !table.some((t) => label(t) === label(w)));
    if (unknown) report(`forms.txt doesn't have it as "${label(unknown)}"`);
    else if (table.length === 1) report(`forms.txt already says "${field}: ${label(table[0])}": remove the line`);
    return written;
  }
  if (table.length > 1) report(`say which ${field} this is, with ${field}: lines (${table.map(label).join('; ')})`);
  return table.length === 1 ? table : [];
}
