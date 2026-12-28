import { Link } from 'react-router-dom';
import { curriculum, type Pointer } from '../../content/curriculum';
import { unitPath } from '../../lib/path';
import Mixed from '../Mixed';
import styles from './Curriculum.module.css';

/** Exceptions, or what a unit leaves out: each with a link to the unit that covers it, if one does. */
export default function Pointers({ items }: { items: Pointer[] }) {
  return (
    <ul className={styles.pointers}>
      {items.map((p) => {
        const unit = p.unit ? curriculum.units.find((u) => u.id === p.unit) : undefined;
        return (
          <li key={p.text}>
            <Mixed text={p.text} />
            {unit && (
              <>
                {' '}
                <span aria-hidden="true">→ </span>
                <Link to={unitPath(unit.id)} className={styles.pointerLink}>
                  <Mixed text={unit.title} /> ({unit.level})
                </Link>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
