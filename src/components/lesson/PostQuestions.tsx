import { useState } from 'react';
import { useLearner } from '../../store/learnerStore';
import { asksForForm, blankWordEn } from '../../lib/targetWord';
import type { LessonProgress, Target, Text } from '../../types';
import TargetPrompt from './TargetPrompt';
import shared from './shared.module.css';
import { language } from '../../languages';

/**
 * How much English help the questions show, one step at a time: the word a
 * blank asks for ("cat"), then the whole sentence. Off by default, and per
 * visit, so recall is tested without it unless asked.
 */
type EnglishHelp = 'none' | 'word' | 'sentence';

const HELP_LABEL: Record<EnglishHelp, string> = { none: 'None', word: 'The word', sentence: 'The sentence' };

/**
 * The word step only helps prompts with a blank that doesn't name its word
 * already: "How do you say «cozy»?" does, and so does a question about a
 * form, whose answer box names it (see asksForForm).
 */
const wordStepHelps = (t: Target) => t.post.prompt.includes('___') && !asksForForm(t);

interface Props {
  text: Text;
  lesson: LessonProgress;
  onDone: () => void;
}

/**
 * Recall: the same words and verb forms, typed from memory with the text hidden.
 * Typing a word is harder than picking it from a list, which is the point.
 */
export default function PostQuestions({ text, lesson, onDone }: Props) {
  const { dispatch } = useLearner();
  const [help, setHelp] = useState<EnglishHelp>('none');
  const blank = text.targets.filter((t) => !lesson.postAnswers[t.id]?.trim()).length;

  return (
    <section className={shared.stack} aria-labelledby="post-heading">
      <h2 id="post-heading" className="visually-hidden">
        Recall from memory
      </h2>
      <div className={shared.note}>
        <div>
          <p className={shared.noteTitle}>Now type them from memory.</p>
          <p>
            The text is hidden on purpose: pulling a word out of memory makes it stick. Type the {language.name}{' '}
            word, or the form that fills the blank. If you can't remember, leave it blank.
          </p>
        </div>
      </div>

      <div className={shared.toolbar}>
        <fieldset className={shared.helpChoice}>
          <legend>English help</legend>
          {(Object.keys(HELP_LABEL) as EnglishHelp[]).map((step) => (
            <label key={step} className={shared.toggle}>
              <input type="radio" name="english-help" checked={help === step} onChange={() => setHelp(step)} />
              {HELP_LABEL[step]}
            </label>
          ))}
        </fieldset>
      </div>

      <ol className={shared.questions}>
        {text.targets.map((t, i) => (
          <li key={t.id} className={shared.question}>
            <label htmlFor={`post-${t.id}`}>
              <TargetPrompt target={t} part="post" index={i} showWordEn={help === 'word' && wordStepHelps(t)} />
            </label>
            {help === 'sentence' && t.post.promptEn && <p className={shared.promptEn}>{t.post.promptEn}</p>}
            <input
              id={`post-${t.id}`}
              className={shared.input}
              lang={language.code}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={asksForForm(t) ? blankWordEn(t) : undefined}
              value={lesson.postAnswers[t.id] ?? ''}
              onChange={(e) =>
                dispatch({ type: 'setPostAnswer', textId: text.id, targetId: t.id, answer: e.target.value })
              }
            />
          </li>
        ))}
      </ol>

      <div className={shared.actions}>
        <span className={shared.hint}>{blank > 0 ? `${blank} left blank` : 'All answered'}</span>
        <button type="button" className="btn btn-primary" onClick={onDone}>
          See how I did →
        </button>
      </div>
    </section>
  );
}
