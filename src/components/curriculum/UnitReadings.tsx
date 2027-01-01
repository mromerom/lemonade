import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { curriculum, type Topic, type Unit } from '../../content/curriculum';
import { isVisible, pathState, unitPractice, type PracticeItem } from '../../lib/path';
import { useLearner } from '../../store/learnerStore';
import Lang from '../Lang';
import styles from './Curriculum.module.css';

/** The choice that shows every topic's readings: first of the chips, and chosen until another is. */
const ALL: Pick<Topic, 'id' | 'title'> = { id: 'all', title: 'All' };

/**
 * A unit's readings to pick from, by topic: the ones at the unit's level (or,
 * without any, its others). The choice last made on this unit's page stays
 * made; otherwise All. With one topic, there's nothing to choose.
 */
export default function UnitReadings({ unit }: { unit: Unit }) {
  const { state, dispatch } = useLearner();
  if (!isVisible(unit, state)) return <LockedBlock unit={unit} />;

  const all = unitPractice(unit, state).filter((i): i is PracticeItem & { text: NonNullable<PracticeItem['text']> } => !!i.text);
  if (!all.length) return null;
  const atLevel = all.filter((r) => r.text.level === unit.level);
  const readings = atLevel.length ? atLevel : all;
  const topics = curriculum.topics.filter((t) => readings.some((r) => r.text.topic === t.id));
  const choices = [ALL, ...topics];
  const saved = pathState(state).readingTopic?.[unit.id];
  const topic = topics.length > 1 ? (choices.find((t) => t.id === saved) ?? ALL) : topics[0];
  const shown = topic === ALL ? readings : readings.filter((r) => r.text.topic === topic.id);
  const topicTitle = (id: string) => topics.find((t) => t.id === id)?.title;

  return (
    <section aria-labelledby="readings-title" className={styles.readings}>
      <h3 id="readings-title" className={styles.sectionTitle}>
        Pick a reading
      </h3>
      <div className={styles.readingsBar}>
        <p className={styles.hint}>Each one uses this unit’s grammar.</p>
        {topics.length > 1 && (
          <TopicChoice topics={choices} chosen={topic} onChoose={(t) => dispatch({ type: 'chooseReadingTopic', unit: unit.id, topic: t.id })} />
        )}
      </div>
      <p className={styles.hint}>
        {topic === ALL ? 'All topics' : topic.title}
        {atLevel.length ? ` · ${unit.level}` : ''}: {shown.length} {shown.length === 1 ? 'reading' : 'readings'}
      </p>
      <ul className={styles.readingRows}>
        {shown.map((r) => (
          <li key={r.text.id}>
            {/* A reading done before opens without its questions, so its scores stay those of the first read. */}
            <Link to={r.done ? `${r.to}?view=text` : r.to} className={styles.readingRow} onClick={() => dispatch({ type: 'workOnUnit', id: unit.id })}>
              <span className={styles.readingText}>
                <Lang className={styles.readingTitle}>{r.text.title}</Lang>
                <span className={styles.hint}>
                  {r.text.titleEn} · {r.text.summaryEn}
                </span>
              </span>
              <span className={styles.readingMeta}>
                <span className={styles.kindTag}>
                  {topicTitle(r.text.topic)} · {r.text.level}
                </span>
                <span className={r.done ? styles.lessonDone : styles.lessonTodo}>
                  {r.done ? '✓ Done' : r.started ? 'In progress' : 'Not started'}
                </span>
                {/* Something to do is yellow; reading again isn't */}
                <span className={`btn ${r.done ? '' : 'btn-primary'}`}>{r.done ? 'Read again' : r.started ? 'Continue' : 'Start'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The topics, All first, as buttons on one line, aligned right. Too many to fit, and the
 * line scrolls sideways, fading out at an edge with more past it.
 */
type TopicOption = Pick<Topic, 'id' | 'title'>;

function TopicChoice({ topics, chosen, onChoose }: { topics: TopicOption[]; chosen: TopicOption; onChoose: (t: TopicOption) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () =>
      setMore({ left: el.scrollLeft > 1, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      resize.disconnect();
    };
  }, []);
  return (
    <div
      ref={row}
      role="group"
      aria-label="Reading topic"
      className={`${styles.topicRow} ${more.left ? styles.moreLeft : ''} ${more.right ? styles.moreRight : ''}`}
    >
      {topics.map((t) => (
        <button key={t.id} type="button" className={styles.topicChip} aria-pressed={t === chosen} onClick={() => onChoose(t)}>
          {t.title}
        </button>
      ))}
    </div>
  );
}

/** A unit the recommended order hides: explore it first, or open it with a short assessment. */
export function LockedBlock({ unit }: { unit: Unit }) {
  return (
    <div className={styles.checkBlock}>
      <p>
        <strong>Locked by the recommended order.</strong> Explore it first: passages from the readings that use it. If
        you already know it, a short assessment there opens it.
      </p>
      <Link to={`/curriculum/unit/${unit.id}/preview`} className="btn">
        Explore this unit
      </Link>
    </div>
  );
}
