/**
 * Cases for Ukrainian grading (src/languages/uk/grade.ts), from the Ukrainian
 * beta. Run with npm test. Each line: what was typed, what's accepted, and
 * the verdict (and kind of spelling slip) it should get.
 */
import { grade } from '../src/languages/uk/grade';
import type { Endings } from '../src/types';

let failed = 0;
function t(typed: string, accepted: string[], lemma: string | undefined, want: string, slip?: string, endings?: Endings, area?: string) {
  const g = grade(typed, accepted, { lemma, endings, area });
  const loose = Boolean(g.note?.includes('isn’t graded'));
  const verdict = g.verdict === 'correct' && loose ? 'correct (loose)' : g.verdict;
  const ok = verdict === want && (!slip || g.confusions.some((c) => c.id === slip));
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', typed, '→', accepted[0], '|', verdict, g.confusions.map((c) => c.id).join(','), g.usedForm ?? '');
}

// Spelling, named by kind
t('українскій', ['український'], undefined, 'spelling', 'spelling-soft');
// A real form that's only an і/и slip away is the slip, unless the question practices a case
t('українській', ['український'], undefined, 'spelling', 'spelling-i');
t('украiнський', ['український'], undefined, 'spelling', 'spelling-i');
t('украйінський', ['український'], undefined, 'spelling', 'spelling-i');
t('новйи', ['новий'], undefined, 'spelling', 'spelling-i');
t('новй', ['новий'], undefined, 'spelling', 'spelling-i');
t('нови', ['новий'], undefined, 'spelling', 'spelling-i');
t('сінй', ['синій'], undefined, 'spelling', 'spelling-i');
t('ніч', ['ніч'], 'ніч', 'correct');
t('нічь', ['ніч'], 'ніч', 'spelling', 'spelling-soft');
t('ден', ['день'], 'день', 'spelling', 'spelling-soft');
t('читают', ['читають'], 'читати', 'spelling', 'spelling-soft');
t('читаєть', ['читає'], 'читати', 'spelling', 'spelling-soft');
t('кніги', ['книги'], 'книга', 'spelling', 'spelling-i');
t('пю', ["п'ю"], 'пити', 'spelling', 'spelling-apostrophe');
t('кит', ['кіт'], 'кіт', 'spelling', 'spelling-i');
t('Маріі', ['Марії'], 'Марія', 'spelling', 'spelling-i');
t('дорогі', ['дороги'], undefined, 'spelling', 'spelling-i');
t('холодний', ['голодний'], 'голодний', 'spelling', 'spelling');

// Another form of the right word
t('читає', ['читають'], 'читати', 'form');
t('книги', ['книгу'], 'книга', 'form');
t('у Київ', ['У Києві'], undefined, 'form');
t('куртка й сумка', ['Куртку й сумку'], undefined, 'form');
t('в школі', ['в школу'], undefined, 'form');
t('лікар', ['лікарем'], 'лікар', 'form');
t('Моє', ['Моя'], 'мій', 'form');
t('схода', ['сходи'], undefined, 'form');
t('голодно', ['голодний'], undefined, 'form');
t('голодна', ['голодний'], undefined, 'form');
t('голодній', ['голодний'], undefined, 'spelling', 'spelling-i');
t('голодній', ['голодний'], undefined, 'form', undefined, undefined, 'genitive');
t('голодній', ['голодний'], undefined, 'correct (loose)', undefined, 'any');
t('сусідко', ['сусідка'], undefined, 'form');

// Right: sound variants, apostrophes, Latin look-alikes
t('п’ю', ["п'ю"], 'пити', 'correct');
t('у Києві', ['В Києві'], undefined, 'correct');
t('вчора', ['учора'], undefined, 'correct');
t('йду', ['іду'], 'іти', 'correct');
t('Куртку і сумку', ['Куртку й сумку'], undefined, 'correct');
t('кoтa', ['кота'], 'кіт', 'correct');

// Wrong, and near misses that are spelling, not form
t('кава', ['чай'], 'чай', 'incorrect');
t('собака', ['сумка'], 'сумка', 'incorrect');
t('собака', ['сходи'], undefined, 'incorrect');
t('сході', ['сходи'], undefined, 'spelling');
t('голодни', ['голодний'], undefined, 'spelling');
t('халодний', ['голодний'], undefined, 'spelling');
t('на дівані', ['На дивані'], undefined, 'spelling');
t('завтро', ['завтра'], undefined, 'spelling');
t('лікарна', ['лікарня'], undefined, 'spelling');

// endings: 'any' — any form of the right word counts (A1)
t('кіт', ['кота'], 'кіт', 'correct (loose)', undefined, 'any');
t('кота', ['кота'], 'кіт', 'correct', undefined, 'any');
t('коту', ['кота'], 'кіт', 'correct (loose)', undefined, 'any');
t('кит', ['кота'], 'кіт', 'spelling', undefined, 'any');
t('собака', ['кота'], 'кіт', 'incorrect', undefined, 'any');
for (const [typed, want] of [['Київ', 'correct (loose)'], ['Києві', 'correct (loose)'], ['у Київ', 'correct (loose)'], ['Кїів', 'spelling'], ['собака', 'incorrect']]) {
  t(typed, ['У Києві.', 'Вона живе в Києві'], undefined, want, undefined, 'any');
}
for (const [typed, want] of [['поверхі', 'correct (loose)'], ['поверх', 'correct (loose)'], ['поверсі', 'correct'], ['поверг', 'spelling']]) {
  t(typed, ['поверсі'], 'поверх', want, undefined, 'any');
}

// endings: 'case' — the case ending doesn't count, other forms do
t('Андрій', ['Твій.', 'Андрія'], 'твій', 'correct (loose)', undefined, 'case');
t('Андрія', ['Твій.', 'Андрія'], 'твій', 'correct', undefined, 'case');
t('Твоя', ['Твій.', 'Андрія'], 'твій', 'form', undefined, 'case');
t('Андрійа', ['Твій.', 'Андрія'], 'твій', 'spelling', undefined, 'case');

// Sound variants: right either way, with a note when the other one is smoother
function sound(typed: string, accepted: string[], smoother: string | null) {
  const g = grade(typed, accepted, {});
  const ok = g.verdict === 'correct' && (smoother ? Boolean(g.note?.includes(`*${smoother}*`)) : !g.note);
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', typed, '|', g.verdict, g.note ?? '(no note)');
}
sound('Рибу і воду', ['Рибу й воду'], 'рибу й воду');
sound('Рибу й воду', ['Рибу і воду'], null);
sound('Брат і сестра', ['Брат і сестра'], null);
sound('Брат й сестра', ['Брат і сестра'], 'брат і сестра');
sound('Вона і Юрій', ['Вона і Юрій'], null);
sound('в мене', ['у мене'], 'у мене');
sound('Вона у місті', ['Вона в місті'], 'вона в місті');
sound('Вона у Львові', ['Вона у Львові'], null);
sound('Рибу, і воду', ['Рибу й воду'], null);

console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
