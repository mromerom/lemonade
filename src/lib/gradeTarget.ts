import type { Person, QuestionOption, Target } from '../types';
import { gradeAnswer, normalize, slipCategory, stripAccents, type Grade } from './grade';
import { plain } from './mixed';
import { language } from '../languages';

export interface TargetGrade extends Grade {
  /** For verb-form targets: the person whose form the learner typed instead */
  usedPerson?: Person;
  /** For verb-form targets: the tense or mood of a wrong form the learner typed */
  usedTense?: string;
  /** Explanation for a typed trap answer (a false friend, a look-alike) */
  trapNote?: string;
  /** Note for a correct variant answer (regional form, near-synonym) */
  variantNote?: string;
}

/** True when the normalized phrase appears in the answer as whole words. */
function containsPhrase(answerNorm: string, phrase: string, bare = false): boolean {
  const a = bare ? stripAccents(answerNorm) : answerNorm;
  const p = bare ? stripAccents(normalize(phrase)) : normalize(phrase);
  return ` ${a} `.includes(` ${p} `);
}

/**
 * Grade a typed answer for one target.
 *
 * For verb forms, another person's form of the same verb ("lleva" for "llevo")
 * is a grammar mistake, not a typo, so it's checked before spelling and typos.
 */
export function gradeTarget(target: Target, answer: string): TargetGrade {
  const typed = answer.trim();
  if (!typed) return { verdict: 'incorrect', confusions: [] };

  const norm = normalize(typed);
  // Accepted answers may be several words ("he decidido", "lanzarse a la piscina").
  if (target.post.accept.some((a) => containsPhrase(norm, a))) return { verdict: 'correct', confusions: [] };
  for (const [variant, note] of Object.entries(target.post.variants ?? {})) {
    if (containsPhrase(norm, variant)) return { verdict: 'correct', confusions: [], variantNote: note };
    if (containsPhrase(norm, variant, true)) return { verdict: 'accent', confusions: [], variantNote: note };
  }

  for (const [trap, note] of Object.entries(target.post.traps ?? {})) {
    if (containsPhrase(norm, trap, true)) return { verdict: 'incorrect', confusions: [], trapNote: note };
  }

  if (target.kind === 'form') {
    const others = (Object.entries(target.forms) as [Person, string][]).filter(
      ([person, form]) => person !== target.person && normalize(form) !== normalize(targetAnswer(target)),
    );
    const tenses = Object.entries(target.wrongForms ?? {});
    // Exact spelling first, so "armo" (present) isn't read as "armó" (él/ella);
    // then ignoring accents, so "armo" typed for "armó" still gets named.
    for (const bare of [false, true]) {
      for (const [person, form] of others) {
        if (containsPhrase(norm, form, bare)) return { verdict: 'form', confusions: [], usedPerson: person };
      }
      for (const [form, tense] of tenses) {
        if (containsPhrase(norm, form, bare)) return { verdict: 'form', confusions: [], usedTense: tense };
      }
    }
  }

  const lemma = target.kind === 'form' ? target.verb : target.word;
  const grade = gradeAnswer(
    typed,
    target.post.accept.map((a) => [a]),
    { lemma, area: target.area, endings: target.endings },
  );
  return grade.note ? { ...grade, variantNote: grade.note } : grade;
}

/**
 * What a wrong answer to a target is about, as an issue category. Another form
 * of the word counts against what the target practices, when it says;
 * `otherwise` is for a wrong word.
 */
export function targetCategory(target: Target, grade: TargetGrade, otherwise: string): string {
  switch (grade.verdict) {
    case 'form':
      return target.area ?? (grade.usedPerson ? 'person' : 'tense');
    case 'accent':
      return 'accent';
    case 'spelling':
    case 'typo':
      return slipCategory(grade);
    default:
      return otherwise;
  }
}

/** Short label for a target, e.g. "bufanda" or "ir · nosotros". */
export function targetLabel(target: Target): string {
  return target.kind === 'meaning' ? target.word : `${target.verb} · ${target.person}`;
}

/** The answer to show as correct. */
export function targetAnswer(target: Target): string {
  return target.post.accept[0];
}

/** Why the correct answer is right: the correct option's note, if it has one. */
export function correctNote(target: Target): { answer: string; note: string } | null {
  const option = target.pre.options.find((o) => o.id === target.pre.correctOptionId);
  return option?.note ? { answer: option.text, note: option.note } : null;
}

/** True for the correct option or any also-correct variant. */
export function isCorrectOption(target: Target, optionId: string | undefined): boolean {
  return optionId === target.pre.correctOptionId || Boolean(optionId && target.pre.alsoCorrect?.includes(optionId));
}

/** Language the before-reading options are written in. */
export function optionsLang(target: Target): string {
  const lang = target.pre.optionsLang ?? (target.kind === 'meaning' ? 'en' : 'language');
  return lang === 'en' ? 'en' : language.code;
}

/**
 * The picked option's own note: why a trap is wrong, or what to know about a
 * correct variant. (The correct option's note is shown as "why it's right".)
 */
export function distractorNote(target: Target, option: QuestionOption | undefined): string | null {
  if (!option || option.id === target.pre.correctOptionId) return null;
  return option.note ?? null;
}

/** For a wrong verb form picked before reading: which person or tense it is ("él/ella form", "present"). */
export function optionTag(target: Target, option: QuestionOption | undefined): string | null {
  if (!option || target.kind !== 'form' || isCorrectOption(target, option.id)) return null;
  const match = (Object.entries(target.forms) as [Person, string][]).find(
    ([, form]) => normalize(form) === normalize(option.text),
  );
  if (match) return `${match[0]} form`;
  const label = target.wrongForms?.[normalize(option.text)];
  return label ? plain(label) : null;
}
