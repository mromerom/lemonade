import { Link } from 'react-router-dom';
import type { PracticeItem } from '../../lib/path';
import { language } from '../../languages';
import Mixed from '../Mixed';
import styles from './Curriculum.module.css';

/** A lesson's name, and what kind of lesson it is. */
export function LessonLine({ item }: { item: PracticeItem }) {
  return (
    <span className={styles.lessonLine}>
      <span lang={item.text ? language.code : undefined} className={styles.lessonName}>
        {item.text ? item.label : <Mixed text={item.label} />}
      </span>
      <span className={styles.lessonKind}>{item.text ? `Reading at ${item.text.level}` : item.kind}</span>
    </span>
  );
}

/** A unit's readings or exercises, each marked done or not. */
export function LessonList({ title, items }: { title: string; items: PracticeItem[] }) {
  return (
    <div>
      <h3 className={styles.listTitle}>{title}</h3>
      <ul className={styles.lessons}>
        {items.map((item) => (
          <li key={item.to + item.label}>
            <Link to={item.to} className={styles.lesson}>
              <LessonLine item={item} />
              <span className={item.done ? styles.lessonDone : styles.lessonTodo}>{item.done ? '✓ Done' : 'Not done'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
