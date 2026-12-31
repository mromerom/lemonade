/**
 * The grammar of the lexicon's forms, from the language's table of every
 * form (forms.txt for Ukrainian), so that each fact is written once.
 *
 * A form with a lemma (дає, from давати) takes its form: or case: from the
 * table. The lexicon writes one only to choose, when the table gives the form
 * more than one reading: парку can be the genitive, dative, locative or
 * vocative, and the lexicon says which the readings use.
 *
 * A dictionary form takes only what tells it apart from the word's other
 * forms: an adjective or pronoun that agrees in gender is shown in the
 * language's dictionaryCase, with its gender (твій: nominative masculine,
 * next to твоя, nominative feminine). Other dictionary forms write their own
 * grammar where it's needed (дати is the infinitive).
 *
 * The English meaning of each form is written in the lexicon, not worked out
 * from the table: see "Meanings of forms" in src/languages/README.md.
 */
import type { LanguageRules } from '../languages/types';
import type { CaseForm, FormReading, Lexicon, Sense, VerbForm } from '../types';
import type { ParseError } from './parse';

export type FormReadings = (lemma: string, form: string) => FormReading[] | undefined;

type Report = (message: string) => void;

const verbLabel = (f: VerbForm) => [f.person, f.tense].filter(Boolean).join(', ');
const caseLabel = (c: CaseForm) => [c.case, ...c.features].join(', ');
const verbsOf = (readings: FormReading[]) => readings.flatMap((r) => ('verb' in r ? [r.verb] : []));
const casesOf = (readings: FormReading[]) => readings.flatMap((r) => ('case' in r ? [r.case] : []));

/** Fill in each form's grammar from the table, and report lines the table contradicts or makes unneeded. */
export function fillFromFormTable(lexicon: Lexicon, readingsOf: FormReadings, grammar: LanguageRules['grammar'], file: string): ParseError[] {
  const errors: ParseError[] = [];
  for (const entry of Object.values(lexicon)) {
    for (const sense of entry.senses) {
      if (sense.pos === 'phrase') continue;
      const readings = readingsOf(sense.lemma ?? entry.term, entry.term);
      if (!readings) continue; // Not in the table: the lexicon's lines stand.
      const report: Report = (message) => errors.push({ file, line: 0, message: `"${entry.term}": ${message}` });
      if (sense.lemma) fillForm(sense, readings, report);
      else fillDictionaryForm(sense, casesOf(readings), grammar, report);
    }
  }
  return errors;
}

function fillForm(sense: Sense, readings: FormReading[], report: Report) {
  const verbs = verbsOf(readings);
  [sense.form] = settle(sense.form ? [sense.form] : [], verbs, verbs, 'form', verbLabel, report);
  const cases = casesOf(readings);
  sense.cases = orNone(settle(sense.cases ?? [], cases, cases, 'case', caseLabel, report));
}

/** An adjective's or pronoun's dictionary form: the dictionary case, in the gender it agrees in. */
function fillDictionaryForm(sense: Sense, table: CaseForm[], grammar: LanguageRules['grammar'], report: Report) {
  if (sense.pos !== 'adjective' && sense.pos !== 'pronoun') return;
  const agrees = (c: CaseForm) => c.case === grammar.dictionaryCase && c.features.some((f) => grammar.agreement.includes(f));
  const shown = table.filter(agrees);
  if (shown.length) sense.cases = orNone(settle(sense.cases ?? [], table, shown, 'case', caseLabel, report));
}

const orNone = <T>(list: T[]) => (list.length ? list : undefined);

/**
 * The readings a form uses: the ones the lexicon wrote, which have to be
 * among the table's, or else the one the table implies. With none written
 * and several implied, the lexicon has to choose.
 */
function settle<T>(written: T[], table: T[], implied: T[], field: 'form' | 'case', label: (x: T) => string, report: Report): T[] {
  if (written.length) {
    const unknown = written.find((w) => !table.some((t) => label(t) === label(w)));
    const same = written.length === implied.length && written.every((w) => implied.some((t) => label(t) === label(w)));
    if (unknown) report(`forms.txt doesn't have it as "${label(unknown)}"`);
    else if (same && implied.length === 1) report(`forms.txt already says "${field}: ${label(implied[0])}": remove the line`);
    return written;
  }
  if (implied.length > 1) report(`say which ${field} this is, with ${field}: lines (${implied.map(label).join('; ')})`);
  return implied.length === 1 ? implied : [];
}
