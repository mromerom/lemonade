import { Link } from 'react-router-dom';
import Lang from '../../components/Lang';
import { curriculum } from '../../content/curriculum';
import { texts } from '../../content/texts';
import { useLearner } from '../../store/learnerStore';
import styles from './Resources.module.css';

const topicTitle = (id: string) => curriculum.topics.find((t) => t.id === id)?.title;

/** Texts: the readings the learner has finished, to read again without the questions. */
export default function Texts() {
  const { state } = useLearner();
  const finished = texts.filter((t) => state.lessons[t.id]?.stage === 'done');
  const more = texts.length - finished.length;
  return (
    <section aria-label="Texts" className={styles.section}>
      <p className={styles.lead}>The readings you’ve finished, without the questions. Look words up as usual; nothing here is graded.</p>
      {finished.length > 0 && (
        <ul className={styles.texts}>
          {finished.map((t) => (
            <li key={t.id} className={styles.card}>
              <span className={styles.meta}>
                <span className={styles.level}>{t.level}</span> {topicTitle(t.topic)}
              </span>
              <Lang as="h2" className={styles.textTitle}>
                {t.title}
              </Lang>
              <p className={styles.summary}>{t.summaryEn}</p>
              <Link to={`/read/${t.id}?view=text`} className={`btn ${styles.read}`}>
                Read
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <p className={styles.more}>
          {finished.length ? `${more} more ${more === 1 ? 'reading opens' : 'readings open'}` : 'Readings open'} here once you finish their
          lessons. <Link to="/">Go to the readings</Link>
        </p>
      )}
    </section>
  );
}
