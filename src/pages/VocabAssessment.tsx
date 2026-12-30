import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Assessment from '../components/assessment/Assessment';
import WordPrompt from '../components/assessment/WordPrompt';
import BackLink from '../components/BackLink';
import Mixed from '../components/Mixed';
import { FIRST_GAP } from '../lib/review';
import {
  assessmentQuestions,
  assessmentWords,
  gradeWordQuestion,
  hasFilters,
  isFilled,
  displayForm,
  topicProgress,
  type AssessmentFilters,
  type StatusFilter,
  type WordGrade,
  type WordQuestion,
} from '../lib/vocabAssessment';
import { mainGloss, vocabGroup, WORD_TYPES, type VocabWord, type WordType } from '../lib/vocabulary';
import { useLearner } from '../store/learnerStore';
import styles from './VocabAssessment.module.css';
import { language } from '../languages';
import Lang from '../components/Lang';

/** Filters from the address: ?group=travel&types=noun,verb&status=learning */
function filtersFrom(params: URLSearchParams): AssessmentFilters {
  const list = (name: string) => params.get(name)?.split(',').filter(Boolean);
  return {
    group: params.get('group') ?? undefined,
    types: list('types') as WordType[] | undefined,
    status: list('status') as StatusFilter[] | undefined,
  };
}

const STATUS_LABEL: Record<StatusFilter, string> = { new: 'new', learning: 'learning', known: 'known' };

/** "Travel · nouns, verbs · learning", or "Picked for you" with no filters. */
function filtersLabel(f: AssessmentFilters): string {
  if (!hasFilters(f)) return 'Picked for you';
  const types = f.types?.map((t) => WORD_TYPES.find((w) => w.id === t)?.label.toLowerCase()).join(', ');
  const status = f.status?.map((s) => STATUS_LABEL[s]).join(', ');
  return [vocabGroup(f.group)?.title, types, status].filter(Boolean).join(' · ');
}

interface Graded {
  question: WordQuestion;
  answer: string;
  grade: WordGrade;
}

export default function VocabAssessment() {
  const { state, dispatch } = useLearner();
  const [params] = useSearchParams();
  const filters = filtersFrom(params);
  const [questions, setQuestions] = useState(() => assessmentQuestions(assessmentWords(state, filters)));
  const [graded, setGraded] = useState<Graded[]>();
  const back = filters.group ? `/resources/vocabulary?group=${filters.group}` : '/resources/vocabulary';

  function submit(answers: Record<string, string>) {
    const results = questions.map((question) => {
      const answer = answers[question.id] ?? '';
      return { question, answer, grade: gradeWordQuestion(question, answer) };
    });
    dispatch({
      type: 'recordVocabAssessment',
      results: results.map((r) => ({ key: r.question.word.key, direction: r.question.direction, correct: r.grade.correct })),
    });
    setGraded(results);
    window.scrollTo({ top: 0 });
  }

  function again() {
    setQuestions(assessmentQuestions(assessmentWords(state, filters)));
    setGraded(undefined);
  }

  const heading = (
    <>
      <BackLink to={back} label="Vocabulary" />
      <h1 className={styles.h1}>Vocabulary assessment</h1>
      <p className={styles.lead}>{filtersLabel(filters)}</p>
    </>
  );

  if (!questions.length) {
    return (
      <div className={styles.page}>
        {heading}
        <p>There are no words to ask about with these filters right now.</p>
        <Link to={back} className="btn">
          Back to the list
        </Link>
      </div>
    );
  }

  if (graded) return <Results graded={graded} filters={filters} back={back} heading={heading} onAgain={again} />;

  return (
    <div className={styles.page}>
      {heading}
      <p className={styles.about}>
        {questions.length / 2} words, each asked once in each direction. A word counts toward its topic once you’ve
        answered it right both ways, here or in a later assessment.
      </p>
      <Assessment<WordQuestion, string>
        questions={questions}
        isAnswered={(a) => !!a?.trim()}
        onSubmit={submit}
        renderQuestion={(q, answer, setAnswer) => <WordPrompt question={q} answer={answer ?? ''} onChange={setAnswer} />}
        fills={[
          { label: 'Fill all right', answers: () => Object.fromEntries(questions.map((q) => [q.id, rightAnswer(q)])) },
          {
            label: 'Fill with mistakes',
            answers: () => Object.fromEntries(questions.map((q, i) => [q.id, i % 3 === 0 ? wrongAnswer(q) : rightAnswer(q)])),
          },
        ]}
      />
    </div>
  );
}

/** Testing tools: the expected answer. */
function rightAnswer(q: WordQuestion): string {
  return q.direction === 'toLanguage' ? displayForm(q.word) : mainGloss(q.word);
}

/** Testing tools: a near miss (a noun without its marker, an article in Spanish), or a wrong word. */
function wrongAnswer(q: WordQuestion): string {
  if (q.direction === 'toLanguage') return q.word.pos === 'noun' && language.nouns.marked ? q.word.key : `${q.word.key}x`;
  return 'something else';
}

function Results({
  graded,
  filters,
  back,
  heading,
  onAgain,
}: {
  graded: Graded[];
  filters: AssessmentFilters;
  back: string;
  heading: React.ReactNode;
  onAgain: () => void;
}) {
  const { state } = useLearner();
  const right = graded.filter((g) => g.grade.correct).length;
  const words = [...new Set(graded.map((g) => g.question.word))];
  const missed = words.filter((w) => graded.some((g) => g.question.word === w && !g.grade.correct));
  const filled = words.filter((w) => isFilled(state, w.key));
  const group = vocabGroup(filters.group);
  const bar = group?.kind === 'topic' ? topicProgress(state, group.id) : undefined;

  return (
    <div className={styles.page}>
      {heading}
      <section className={styles.summary} aria-label="How it went">
        <p className={styles.score}>
          {right} of {graded.length} right
        </p>
        <p>
          {filled.length === words.length
            ? 'Every word now counts toward its topic: right both ways.'
            : `${filled.length} of ${words.length} words now count toward their topic: right both ways.`}
          {bar && ` ${group!.title}: ${bar.filled} of ${bar.total} words.`}
        </p>
        {missed.length > 0 && (
          <p>
            {missed.length === 1 ? 'One word comes' : `${missed.length} words come`} back in The Squeeze in{' '}
            {Math.round(FIRST_GAP / 86_400_000)} days, to practice before your next assessment. Practice there doesn’t
            count toward the topic; the next assessment does.
          </p>
        )}
      </section>

      <ul className={styles.words}>
        {words.map((w) => (
          <WordResult key={w.key} word={w} rows={graded.filter((g) => g.question.word === w)} />
        ))}
      </ul>

      <div className={styles.actions}>
        <Link to={back} className="btn btn-quiet">
          Back to the list
        </Link>
        <button type="button" className="btn btn-primary" onClick={onAgain}>
          Another assessment
        </button>
      </div>
    </div>
  );
}

function WordResult({ word, rows }: { word: VocabWord; rows: Graded[] }) {
  return (
    <li className={styles.word}>
      <p className={styles.wordHead}>
        <Lang className={styles.term}>
          {displayForm(word)}
        </Lang>{' '}
        · {mainGloss(word)}
      </p>
      <ul className={styles.rows}>
        {rows.map(({ question, answer, grade }) => (
          <li key={question.id} className={styles.row}>
            <span className={styles.direction}>{question.direction === 'toLanguage' ? `English → ${language.name}` : `${language.name} → English`}</span>
            <span className={grade.correct ? styles.good : styles.bad}>
              <span aria-hidden="true">{grade.correct ? '✓ ' : '✗ '}</span>
              {grade.correct ? 'Right' : 'Not quite'}
              {grade.verdict === 'accent' && ', but check the accent'}
            </span>
            <span className={styles.answer}>
              You wrote: <span lang={question.direction === 'toLanguage' ? language.code : 'en'}>{answer.trim() || '(no answer)'}</span>
              {(!grade.correct || grade.verdict === 'accent') && (
                <>
                  {' '}
                  · Answer: <span lang={question.direction === 'toLanguage' ? language.code : 'en'}>{grade.expected}</span>
                </>
              )}
            </span>
            {grade.note && (
              <span className={styles.note}>
                <Mixed text={grade.note} />
              </span>
            )}
          </li>
        ))}
      </ul>
      {word.note && (
        <p className={styles.wordNote}>
          <Mixed text={word.note} />
        </p>
      )}
    </li>
  );
}
