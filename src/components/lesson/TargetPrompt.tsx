import type { Target } from '../../types';
import { lookupTerm } from '../../content';
import shared from './shared.module.css';
import { language } from '../../languages';
import { plain } from '../../lib/mixed';
import Mixed from '../Mixed';
import { useStressMarks } from '../../lib/useStressMarks';

const KIND_LABEL = { meaning: 'New word', form: 'Verb form' } as const;

/**
 * What kind of question it is. A form target that says what it practices is
 * named for that ("Genitive"); one whose ending isn't graded is about the word.
 */
function kindLabel(target: Target): string {
  if (target.kind === 'form' && target.endings === 'any') return KIND_LABEL.meaning;
  const area = target.kind === 'form' && target.area ? language.issues.categories[target.area]?.label : undefined;
  return area ? plain(area) : KIND_LABEL[target.kind];
}

/**
 * The English of the word a blank asks for, in its dictionary form: "cat"
 * for кота. It says which word, and leaves its form to the learner.
 */
function blankWordEn(target: Target): string | undefined {
  if (target.kind === 'meaning') return target.gloss;
  return lookupTerm(target.verb.toLocaleLowerCase(language.code))?.senses[0]?.gloss;
}

interface Props {
  target: Target;
  part: 'pre' | 'post';
  index: number;
  /** Show the English of the word each blank asks for, next to it */
  showWordEn?: boolean;
}

/** A target's prompt, before or after reading, with "___" drawn as a blank, plus a small kind label. */
export default function TargetPrompt({ target, part, index, showWordEn = false }: Props) {
  const prompt = target[part].prompt;
  const mark = useStressMarks();
  // An English prompt marks the language *like this* (Ukrainian: *«Сьогодні неділя.»* What day is it?)
  const english = part === 'pre' && target.pre.promptLang === 'en';
  const parts = prompt.split('___');
  const wordEn = showWordEn ? blankWordEn(target) : undefined;
  return (
    <>
      <span className={shared.kind}>{kindLabel(target)}</span>
      <span className={shared.prompt} lang={english ? 'en' : language.code}>
        <span className={shared.number}>{index + 1}.</span>
        {parts.map((text, i) => (
          <span key={i}>
            {english ? <Mixed text={text} /> : mark(text)}
            {i < parts.length - 1 && (
              <>
                <span className={shared.blank} aria-label="blank">
                  ＿＿＿
                </span>
                {wordEn && (
                  <span className={shared.blankEn} lang="en">
                    {wordEn}
                  </span>
                )}
              </>
            )}
          </span>
        ))}
      </span>
    </>
  );
}
