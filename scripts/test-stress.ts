/**
 * Cases for stress marks (src/lib/stress.ts): where marks go, and that a
 * marked word still compares and grades as the plain one. Run with npm test.
 */
import { ukrainian } from '../src/languages/uk';
import { grade } from '../src/languages/uk/grade';
import { normalize } from '../src/lib/grade';
import { setTextRules } from '../src/lib/locale';
import { stressKey, withStress, withStressAll } from '../src/lib/stress';

setTextRules({ code: 'uk', wordJoiners: ukrainian.wordJoiners, readingMarks: ukrainian.readingMarks });
const marks = ukrainian.stress!.marks;

let failed = 0;
function t(label: string, got: unknown, want: unknown) {
  const ok = got === want;
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', label, '|', got, ok ? '' : `(wanted ${want})`);
}

// Where marks go
t('a known word', withStress('кава', marks), 'ка́ва');
t('capitals stay', withStress('Кава', marks), 'Ка́ва');
t('a sentence', withStress('Я живу в Києві.', marks), 'Я живу́ в Ки́єві.');
t('one syllable: no mark', withStress('кіт', marks), 'кіт');
t('either apostrophe', withStress('м’ясо', marks) === 'м’я́со' && withStress("м'ясо", marks) === "м'я́со", true);
t('already marked: left alone', withStress('ка́ва', marks), 'ка́ва');
t('unknown word: left alone', withStress('купуваю', marks), 'купуваю');
t('a decided homograph', withStress('книжки', marks), 'книжки́');
t('the key', stressKey('М’ЯСО'), "м'ясо");

// Choices: all marked, or none, so a mark never singles one out
const stress = ukrainian.stress!;
t('choices all known: marked', withStressAll(['кава', 'вода'], stress).join(' '), 'ка́ва вода́');
t('one unknown: none marked', withStressAll(['кава', 'купуваю'], stress).join(' '), 'кава купуваю');
t('one syllable needs no mark', withStressAll(['кава', 'кіт'], stress).join(' '), 'ка́ва кіт');

// A mark copied into an answer changes nothing
t('normalize drops the mark', normalize('Ка́ва!'), 'кава');
t('graded as correct', grade('ка́ва', ['кава'], { lemma: 'кава' }).verdict, 'correct');

console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
