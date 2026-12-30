import { citations, curriculum, type Unit } from '../../content/curriculum';
import Cited from '../Cited';
import Mixed from '../Mixed';
import Pointers from './Pointers';
import styles from './Curriculum.module.css';

/** How the unit's grammar works: a table of forms, short notes, and what to watch out for. */
export function Explanation({ unit }: { unit: Unit }) {
  const [head, ...rows] = unit.table;
  if (!head && !unit.notes.length && !unit.exceptions.length) return null;
  return (
    <section className={styles.how} aria-label="How it works">
      {head && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {head.map((cell) => (
                  <th key={cell} scope="col">
                    <Mixed text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, i) => (
                    <td key={i}>
                      <Mixed text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {unit.notes.length > 0 && (
        <div className={styles.notes}>
          {unit.notes.map((n) => (
            <section key={n.title} className={styles.note}>
              <h3 className={styles.listTitle}>
                <Mixed text={n.title} />
              </h3>
              <p>
                <Mixed text={n.body} />
              </p>
            </section>
          ))}
        </div>
      )}
      {unit.exceptions.length > 0 && (
        <div>
          <h3 className={styles.listTitle}>Watch out for</h3>
          <Pointers items={unit.exceptions} />
        </div>
      )}
    </section>
  );
}

/**
 * Where an explanation comes from, and whether a native speaker has reviewed
 * it, so a learner knows how far to trust it.
 */
export function Provenance({ checked, reviewed }: { checked?: string; reviewed?: string }) {
  return (
    <aside className={styles.provenance} aria-label="Where this comes from">
      <p>
        {checked ? <Cited text={checked} /> : 'Not yet checked against a published grammar.'}{' '}
        {reviewed ? `Reviewed by ${reviewed}.` : 'Not yet reviewed by a native speaker.'}
      </p>
      {checked && citations(checked).length > 0 && (
        <ul className={styles.whySources}>
          {[...new Set(citations(checked))].map((key) => (
            <li key={key} id={`ref-${key}`} tabIndex={-1}>
              {curriculum.sources[key]}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
