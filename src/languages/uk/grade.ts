import type { Grade, GradeContext } from '../../types';
import type { NamedSlip } from '../../lib/spellingConfusions';
import { paradigm, paradigmsOf, type Paradigm } from './forms';
import { plain } from '../../lib/mixed';
import { rules } from './rules';

/**
 * Grading typed Ukrainian, in place of the core's (lib/grade.ts). From the
 * Ukrainian beta. There's no typo verdict: for this learner a misspelling is a
 * gap in knowledge, so every one is named by what was mixed up, and comes back.
 *
 *   correct   the word, spelled right, or an equally good sound variant (у/в, і/й, з/із/зі)
 *   form      the right word in another form: a real one the sentence doesn't need
 *             (книги for книгу), or its stem with an ending it doesn't take (схода for сходи)
 *   spelling  the right word and form, misspelled
 *   incorrect another word
 */

const LATIN: Record<string, string> = { a: 'а', e: 'е', i: 'і', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н', ï: 'ї' };

/** Lowercase, no stress marks or punctuation; Latin look-alike letters become Cyrillic when the word is Cyrillic. */
export function norm(s: string): string {
  let t = s
    .normalize('NFC')
    .replace(/\u0301/g, '')
    .toLocaleLowerCase('uk')
    .replace(/[’ʼ`´‘"“”«»]/g, (c) => ('’ʼ`´‘'.includes(c) ? "'" : ' '));
  if (/[а-яіїєґ]/.test(t)) t = t.replace(/[a-zï]/g, (c) => LATIN[c] ?? c);
  return t.replace(/[^\p{L}\p{N}'\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
}

const wordsOf = (s: string) => norm(s).split(' ').filter(Boolean);

const SAME: Record<string, string> = { у: 'в', й: 'і', та: 'і', із: 'з', зі: 'з', иньший: 'інший' };
const SOUND = ['чора', 'же', 'вечері', 'дома', 'ранці', 'читель', 'чителька', 'літку', 'сю', 'ся', 'весь', 'сі'];
/** Variants chosen for sound, not meaning, count as the same word: у/в, і/й, з/із/зі, учора/вчора, іду/йду. */
function canon(word: string): string {
  if (SAME[word]) return SAME[word];
  const m = /^[ув](.+)$/.exec(word);
  if (m && SOUND.some((x) => m[1].startsWith(x))) return `в${m[1]}`;
  return word.replace(/^й(?=[дшт])/, 'і');
}
const canonText = (s: string) => wordsOf(s).map(canon).join(' ');

// ---------- Sound variants: which one reads more smoothly ----------

const VOWELS = 'аеєиіїоуюя';
const IOTATED = 'йєїюя';
/** Before these, у whatever comes before (у Львові, у вікні). */
const U_ALWAYS = /^(в|ф|льв|зв|св|дв|тв|гв|хв)/;

/**
 * The variant the spelling rules prefer between two words, and why
 * (Український правопис 2019, §23–24), or undefined when they leave it open.
 * і/й: й after a vowel, і between consonants. у/в: в after a vowel, у
 * between consonants. `prev` is undefined at the start of the answer.
 */
function smoother(word: string, prev: string | undefined, next: string): { pick: string; why: string } | undefined {
  const last = prev?.at(-1) ?? '';
  const afterVowel = VOWELS.includes(last) && last !== '';
  const nextVowel = VOWELS.includes(next[0]);
  if (word === 'і' || word === 'й') {
    if (IOTATED.includes(next[0])) return { pick: 'і', why: `before *${next[0]}*` };
    if (!prev) return { pick: 'і', why: 'at the start' };
    if (IOTATED.includes(last)) return { pick: 'і', why: `after *${last}*` };
    if (afterVowel) return { pick: 'й', why: 'after a vowel' };
    return nextVowel ? undefined : { pick: 'і', why: 'between consonants' };
  }
  if (U_ALWAYS.test(next)) return { pick: 'у', why: `before *${next.match(U_ALWAYS)![0]}*` };
  if (afterVowel) return { pick: 'в', why: 'after a vowel' };
  if (nextVowel) return { pick: 'в', why: 'before a vowel' };
  return { pick: 'у', why: prev ? 'between consonants' : 'at the start, before a consonant' };
}

/**
 * For an answer that's right: a note when it uses і/й or у/в where the other
 * one reads more smoothly (рибу і воду, where рибу й воду is smoother). Both
 * count, so it's only a note, and hedged: і also marks a contrast (дні і ночі).
 */
function soundNote(answer: string): string | undefined {
  const tokens = answer.trim().split(/\s+/);
  for (let k = 0; k < tokens.length - 1; k++) {
    const word = norm(tokens[k]);
    if (!['і', 'й', 'у', 'в'].includes(word)) continue;
    const pause = k > 0 && /[,;:—–-]$/.test(tokens[k - 1]);
    const prev = k > 0 && !pause ? norm(tokens[k - 1]) : undefined;
    const next = norm(tokens[k + 1]);
    const better = next && smoother(word, prev, next);
    if (!better || better.pick === word) continue;
    const phrase = [prev, better.pick, next].filter(Boolean).join(' ');
    return `Right. *${better.pick[0].toLocaleUpperCase('uk')}* usually sounds smoother here, ${better.why}: *${phrase}*. *${word[0].toLocaleUpperCase('uk')}* isn’t wrong.`;
  }
  return undefined;
}

// ---------- Spelling: a letter-by-letter comparison, and its mix-ups named ----------

/** One letter of the comparison. bad: wrong letter; miss: left out; extra: shouldn't be there. */
interface Bit {
  c: string;
  s: 'ok' | 'bad' | 'miss' | 'extra';
  was?: string;
}

const EE = 'іиїй';

/** Letter-by-letter comparison: edit distance, with swapped neighbors as one edit. */
function diff(typed: string, right: string): { d: number; bits: Bit[] } {
  const a = [...typed];
  const b = [...right];
  const D = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  const swap = (i: number, j: number) =>
    i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && a[i - 1] !== a[i - 2] && EE.includes(a[i - 1]) === EE.includes(a[i - 2]);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (swap(i, j)) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
    }
  }
  const bits: Bit[] = [];
  let i = a.length;
  let j = b.length;
  while (i || j) {
    if (i && j && a[i - 1] === b[j - 1] && D[i][j] === D[i - 1][j - 1]) {
      bits.unshift({ c: b[j - 1], s: 'ok' });
      i--;
      j--;
    } else if (swap(i, j) && D[i][j] === D[i - 2][j - 2] + 1) {
      bits.unshift({ c: b[j - 2], s: 'bad', was: a[i - 2] }, { c: b[j - 1], s: 'bad', was: a[i - 1] });
      i -= 2;
      j -= 2;
    } else if (i && j && D[i][j] === D[i - 1][j - 1] + 1) {
      bits.unshift({ c: b[j - 1], s: 'bad', was: a[i - 1] });
      i--;
      j--;
    } else if (j && D[i][j] === D[i][j - 1] + 1) {
      bits.unshift({ c: b[j - 1], s: 'miss' });
      j--;
    } else {
      bits.unshift({ c: a[i - 1], s: 'extra' });
      i--;
    }
  }
  return { d: D[a.length][b.length], bits };
}

/** Sounds that are easy to mix up in writing, and why. */
const WHY: Record<string, string> = {
  еи: 'Unstressed *е* and *и* sound nearly the same, so this one has to be learned.',
  гх: '*Г* is voiced and breathy; *х* is the rougher one.',
  гґ: '*Ґ* is a hard g, and rare.',
  ао: 'Ukrainian keeps *о* clear even when it isn’t stressed.',
  шщ: '*Щ* is "shch": two sounds.',
  еє: '*Є* is "ye".',
  ую: '*Ю* is "yu", or *у* after a soft consonant.',
  ая: '*Я* is "ya", or *а* after a soft consonant.',
};

/** Name the mix-ups in a comparison: one slip for each tip, filed under its kind (і/и, soft sign, apostrophe, other). */
function explain(bits: Bit[]): NamedSlip[] {
  const slips: NamedSlip[] = [];
  const add = (id: string, explain: string) => {
    if (!slips.some((s) => s.explain === explain)) slips.push({ id, label: plain(rules.issues.categories[id].label), explain });
  };
  bits.forEach((b, k) => {
    if (b.s === 'ok') return;
    const next = bits[k + 1];
    const prev = bits[k - 1];
    const swapped =
      b.s === 'bad' &&
      ((next?.s === 'bad' && next.c === b.was && next.was === b.c) || (prev?.s === 'bad' && prev.c === b.was && prev.was === b.c));
    if (swapped && EE.includes(b.c) && EE.includes(b.was!)) {
      if (next?.was === b.c) add('spelling-i', `Right letters, wrong order: *${b.c}* comes before *${next.c}*.`);
      return;
    }
    if (swapped) {
      if (next?.was === b.c) add('spelling', `*${b.c}* and *${next.c}* are the other way round.`);
      return;
    }
    if (b.c === 'ь' || b.was === 'ь') {
      const before = prev?.c ?? '';
      if (b.s === 'miss' || (b.s === 'bad' && b.c === 'ь')) add('spelling-soft', `It needs a soft sign after *${before}*.`);
      else if (/[бпвмфр]/.test(before)) add('spelling-soft', `No soft sign after *${before}*: it never takes one at the end of a word.`);
      else if (/[жчшщ]/.test(before)) add('spelling-soft', `No soft sign after *${before}*.`);
      else add('spelling-soft', `No soft sign after *${before}* here.`);
      return;
    }
    if (b.c === "'" || b.was === "'") {
      add('spelling-apostrophe', b.s === 'extra' ? 'No apostrophe here.' : `An apostrophe keeps *${prev?.c ?? ''}* and *${next?.c ?? ''}* apart.`);
      return;
    }
    if (EE.includes(b.c) && (b.s !== 'bad' || EE.includes(b.was!))) {
      if (b.s === 'bad') add('spelling-i', `*${b.c}*, not *${b.was}*.`);
      else if (b.s === 'miss') {
        const pair = prev && EE.includes(prev.c) ? prev.c + b.c : next && EE.includes(next.c) ? b.c + next.c : null;
        add('spelling-i', pair ? `Two letters here, not one: *${pair}*.` : `*${b.c}* is missing.`);
      } else add('spelling-i', `One letter too many: no *${b.c}* here.`);
      return;
    }
    if (b.s === 'bad') {
      const why = WHY[[b.c, b.was!].sort().join('')];
      add('spelling', `*${b.c}*, not *${b.was}*.${why ? ` ${why}` : ''}`);
      return;
    }
    if (b.s === 'miss') add('spelling', prev?.c === b.c || next?.c === b.c ? `Double *${b.c}*.` : `*${b.c}* is missing.`);
    else add('spelling', `No *${b.c}* here.`);
  });
  return slips;
}

// ---------- Forms of a word ----------

const ENDINGS = ['', 'а', 'я', 'о', 'е', 'є', 'у', 'ю', 'и', 'і', 'ї', 'ий', 'ій', 'ої', 'ою', 'ею', 'єю', 'ого', 'ього', 'ому', 'ьому', 'им', 'ім', 'их', 'іх', 'ими', 'ом', 'ем', 'єм', 'ам', 'ям', 'ами', 'ями', 'ах', 'ях', 'ів', 'їв', 'ові', 'еві', 'єві', 'еш', 'єш', 'иш', 'їш', 'емо', 'ємо', 'имо', 'їмо', 'ете', 'єте', 'ите', 'їте', 'ить', 'їть', 'уть', 'ють', 'ать', 'ять'];
/** Endings that sound alike, or only mix up і, и, ї, й, е or a soft vowel: that's spelling, not another form. */
const flat = (e: string) => e.replace(/[ьй]/g, '').replace(/я/g, 'а').replace(/ю/g, 'у').replace(/[іїеє]/g, 'и');
/** Both words are one stem with two endings, which `differ` decides are different. */
const sameStem = (typed: string, right: string, differ = (a: string, b: string) => a !== b) =>
  ENDINGS.some((e) => {
    if (!right.endsWith(e)) return false;
    const stem = right.slice(0, right.length - e.length);
    return stem.length > 2 && typed.startsWith(stem) && ENDINGS.includes(typed.slice(stem.length)) && differ(typed.slice(stem.length), e);
  });

const INFLECTED = ['n', 'name', 'adj', 'v', 'pron', 'num'];

/** The right stem with an ending this word doesn't take, or null if that's not what happened. */
function madeUpEnding(typed: string, right: string): boolean {
  const entry = paradigmsOf(right).find((p) => INFLECTED.includes(p.pos));
  if (!entry || !sameStem(typed, right, (a, b) => flat(a) !== flat(b))) return false;
  if (entry.pos === 'adj' && /[ое]$/.test(typed)) return true; // the adverb, for the adjective
  return !paradigmsOf(typed).length; // a real form of something else is another word
}

/** The word two forms share, if any. `lemma` is a first guess: an answer can be built on another word. */
function shared(typed: string, right: string, lemma?: string): { word: Paradigm; used: string[]; needs: string[] } | null {
  const guess = lemma ? paradigm(lemma) : undefined;
  const candidates = guess?.forms.has(right) ? [guess] : paradigmsOf(right);
  for (const word of candidates) {
    const used = word.forms.get(typed);
    const needs = word.forms.get(right);
    if (used && needs) return { word, used, needs };
  }
  return null;
}

/**
 * "genitive singular" for книги: what a form is, leaving out the vocative
 * unless that's all it can be; when it can be the case asked about, that.
 */
function describe(tags: string[], area?: string): string {
  const asked = area ? tags.find((x) => x.startsWith(area)) : undefined;
  if (asked) return asked;
  const named = [...new Set(tags.filter((x) => !x.startsWith('vocative')))].slice(0, 2);
  return named.join(' or ') || tags[0] || 'another form';
}

/** The right noun in the right number, with only the case ending off. */
function caseOnly(typed: string, right: string): boolean {
  const a = wordsOf(typed);
  const b = wordsOf(right);
  if (a.length !== b.length) return false;
  const number = (tags: string[]) => tags.map((x) => x.split(' ').at(-1));
  return a.every((w, i) => {
    if (canon(w) === canon(b[i])) return true;
    const x = shared(w, b[i]);
    return Boolean(x && ['n', 'name'].includes(x.word.pos) && number(x.used).some((n) => number(x.needs).includes(n)));
  });
}

// ---------- Grading ----------

interface Graded extends Grade {
  /** The accepted answer closest to what was typed */
  target: string;
}

/** Two words that differ only in і, и, ї, й or е: the mix-up this grading expects most. */
const onlyEeApart = (typed: string, right: string) =>
  typed !== right && diff(typed, right).bits.every((b) => b.s === 'ok' || (b.s === 'bad' && `${EE}е`.includes(b.c) && `${EE}е`.includes(b.was!)));

/**
 * With `preferSlip`, a real form of the word that's only an і/и slip from the
 * answer (голодній for голодний) is graded as that slip, with a note naming
 * the form: for a question that doesn't practice a case, the slip is the
 * likelier mistake.
 */
function gradeStrict(typed: string, accepted: readonly string[], lemma?: string, preferSlip = false): Graded {
  const none = { confusions: [] };
  const t = norm(typed);
  if (!t) return { verdict: 'incorrect', target: accepted[0], ...none };
  for (const a of accepted) if (canonText(t) === canonText(a)) return { verdict: 'correct', target: a, ...none };

  // Another form of the same word: a grammar mistake, checked before spelling.
  const tw = wordsOf(t);
  for (const a of accepted) {
    const aw = wordsOf(a);
    if (aw.length !== tw.length) continue;
    const off = aw.map((w, i) => (canon(w) === canon(tw[i]) ? -1 : i)).filter((i) => i >= 0);
    const used = off.map((i) => shared(tw[i], aw[i], lemma)?.used);
    if (!off.length || !off.every((i, k) => used[k] || madeUpEnding(tw[i], aw[i]))) continue;
    if (preferSlip && used.every(Boolean) && off.every((i) => onlyEeApart(tw[i], aw[i]))) {
      const forms = off.map((i, k) => `*${tw[i]}* is also a word, the ${describe(used[k]!)}, but here it’s *${aw[i]}*.`);
      return { verdict: 'spelling', target: a, confusions: explain(diff(t, norm(a)).bits), note: forms.join(' ') };
    }
    return { verdict: 'form', target: a, ...none, usedForm: used[0] && describe(used[0]) };
  }

  // The closest accepted answer, letter by letter.
  const best = accepted
    .map((a) => ({ a, ...diff(canonText(t), canonText(a)) }))
    .sort((x, y) => x.d - y.d)[0];
  if (!best) return { verdict: 'incorrect', target: '', ...none };
  const len = norm(best.a).length;
  // Mixing up і, и, ї, й or dropping ь is cheap here: those are the expected mistakes.
  const hard = best.bits.filter((b) => b.s !== 'ok' && !`${EE}ь'`.includes(b.c)).length;
  const limit = len <= 3 ? 1 : len <= 6 ? 2 : 3;
  if (best.d <= limit && hard <= Math.max(1, Math.floor(len / 4)) && best.bits.some((b) => b.s === 'ok')) {
    return { verdict: 'spelling', target: best.a, confusions: explain(diff(t, norm(best.a)).bits) };
  }
  return { verdict: 'incorrect', target: best.a, ...none };
}

/** "In this sentence it's *у Києві*": the note for an answer that counts, though its ending isn't the one needed. */
function looseNote(target: string, area?: string): string {
  const last = wordsOf(target).at(-1) ?? '';
  const tags = paradigmsOf(last).flatMap((p) => p.forms.get(last) ?? []);
  const form = tags.length ? ` (${describe(tags, area)})` : '';
  return `Right word. In this sentence it’s *${target.replace(/[.!?]+$/, '')}*${form}. The ending isn’t graded yet.`;
}

/**
 * Grade a typed answer. With `endings: 'any'`, any form of the right word
 * counts (A1 readings, where case endings aren't graded yet); with 'case',
 * only the case ending doesn't count.
 */
export function grade(answer: string, accepted: readonly string[], context: GradeContext): Grade {
  const g = gradeByEndings(answer, accepted, context);
  if (g.verdict !== 'correct' || g.note) return g;
  const note = soundNote(answer);
  return note ? { ...g, note } : g;
}

function gradeByEndings(answer: string, accepted: readonly string[], { lemma, area, endings }: GradeContext): Grade {
  // A real form counts with endings 'any', so it's only read as a slip where endings are graded.
  const askedCase = area !== undefined && rules.grammar.cases.includes(area);
  const g = gradeStrict(answer, accepted, lemma, endings !== 'any' && !askedCase);
  const loose = (target: string): Grade => ({ verdict: 'correct', confusions: [], note: looseNote(target, area) });
  if (endings === 'case' && g.verdict === 'form') {
    const target = accepted.find((a) => caseOnly(answer, a));
    if (target) return loose(target);
  }
  if (endings !== 'any') return strip(g);
  if (g.verdict === 'form') return loose(g.target);
  if (g.verdict === 'correct') return strip(g);
  // "Where?" answered with the place alone, without its у or на.
  for (const a of accepted) {
    const m = /^(?:у|в|на)\s+(.+)$/u.exec(norm(a));
    if (!m || !norm(answer)) continue;
    const d = gradeStrict(answer, [m[1]], lemma);
    if (d.verdict === 'correct' || d.verdict === 'form') return loose(a);
    if (g.verdict === 'incorrect' && d.verdict === 'spelling') return strip(d);
  }
  // The word asked for: the one given, or the noun a short answer ends in.
  const word =
    lemma ??
    accepted
      .map(wordsOf)
      .filter((w) => w.length < 3)
      .map((w) => paradigmsOf(w.at(-1) ?? '').find((p) => ['n', 'name'].includes(p.pos))?.lemma)
      .find(Boolean);
  // An ending the word doesn't take, on its dictionary stem (поверхі for поверсі): endings aren't graded here.
  const typed = norm(answer);
  if (word && !/\s/.test(typed) && sameStem(typed, norm(word))) return loose(g.target);
  // The dictionary form can be further from the answer than a misspelling allows: compare with it too.
  if (word) {
    const d = gradeStrict(answer, [word]);
    if (d.verdict === 'correct') return loose(g.target);
    if (g.verdict === 'incorrect' && d.verdict === 'spelling') return strip(d);
  }
  return strip(g);
}

/** The grade without the internal `target`. */
const strip = ({ target: _target, ...grade }: Graded): Grade => grade;
