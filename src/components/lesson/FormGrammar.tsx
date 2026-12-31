import { language } from '../../languages';
import { formLabel, nounGender } from '../../lib/grammar';
import type { CaseForm, Sense } from '../../types';
import GrammarTag from '../GrammarTag';

/**
 * A form's grammar, inline: its verb form ("він/вона · present"), or its case
 * as a tag ("[Accusative] singular"), and a noun's gender. A form with more
 * than one reading shows them all: "[Genitive] or [Locative] singular".
 */
export default function FormGrammar({ sense }: { sense: Sense }) {
  const gender = nounGender(sense);
  return (
    <>
      {sense.form && formLabel(sense.form)}
      {sense.cases && <CaseReadings cases={sense.cases} />}
      {gender && `${sense.cases ? ' · ' : ''}${language.nouns.genderName(gender)} noun`}
    </>
  );
}

function CaseReadings({ cases }: { cases: CaseForm[] }) {
  // Readings that differ only in case share their number or gender.
  const groups = new Map<string, string[]>();
  for (const c of cases) {
    const features = c.features.join(' ');
    groups.set(features, [...(groups.get(features) ?? []), c.case]);
  }
  return [...groups].map(([features, names], g) => (
    <span key={features}>
      {g > 0 && '; '}
      {names.map((name, i) => (
        <span key={name}>
          {i > 0 && ' or '}
          <GrammarTag label={name[0].toLocaleUpperCase('en') + name.slice(1)} />
        </span>
      ))}
      {features && ` ${features}`}
    </span>
  ));
}
