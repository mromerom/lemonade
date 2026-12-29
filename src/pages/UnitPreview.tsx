import { Link, Navigate, useParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Cited from '../components/Cited';
import Mixed from '../components/Mixed';
import { curriculum } from '../content/curriculum';
import { unitPath } from '../lib/path';
import { retryLabel, unitPassages, unlockAvailableAt, UNLOCK } from '../lib/unitCheck';
import { useLearner } from '../store/learnerStore';
import styles from './UnitPreview.module.css';
import Lang from '../components/Lang';

/**
 * Exploring a unit the recommended order keeps closed: what it covers, and
 * passages from the readings that use it. From here the learner can leave,
 * or take the short unlock assessment to open it.
 */
export default function UnitPreview() {
  const { unitId } = useParams();
  const { state } = useLearner();
  const unit = curriculum.units.find((u) => u.id === unitId);
  if (!unit) return <Navigate to="/curriculum" replace />;
  const passages = unitPassages(unit);
  const waitUntil = unlockAvailableAt(state, unit);
  const requires = unit.requires.map((id) => curriculum.units.find((u) => u.id === id)?.title).filter((t): t is string => !!t);

  return (
    <div className={styles.page}>
      <BackLink to={unitPath(unit.id)} label="Curriculum" />
      <header>
        <p className={styles.eyebrow}>Exploring · {unit.level}</p>
        <h1 className={styles.h1}>
          <Mixed text={unit.title} />
        </h1>
        <p className={styles.about}>
          <Mixed text={unit.about} />
        </p>
        {requires.length > 0 && (
          <p className={styles.hint}>
            In the recommended order, it comes after: <Mixed text={requires.join(', ')} />.
          </p>
        )}
      </header>

      <details className={styles.why}>
        <summary>Why it’s here</summary>
        <p>
          <Cited text={unit.why} />
        </p>
      </details>

      <section aria-labelledby="passages-title" className={styles.passages}>
        <h2 id="passages-title" className={styles.h2}>
          In the readings
        </h2>
        {passages.length ? (
          <ul className={styles.list}>
            {passages.map((p) => (
              <li key={p.text.id} className={styles.passage}>
                <p className={styles.from}>
                  <Lang>{p.text.title}</Lang> · {p.text.level}
                </p>
                <Lang as="p" className={styles.term}>
                  {p.pieces.map((piece, i) => (piece.mark ? <mark key={i}>{piece.text}</mark> : <span key={i}>{piece.text}</span>))}
                </Lang>
                <details className={styles.en}>
                  <summary>In English</summary>
                  {p.en}
                </details>
                <Link to={`/read/${p.text.id}`} className={styles.read}>
                  Read the whole story
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.hint}>No reading uses this unit yet.</p>
        )}
      </section>

      <section className={styles.unlock} aria-labelledby="unlock-title">
        <h2 id="unlock-title" className={styles.h2}>
          Ready for it?
        </h2>
        <p>
          A short assessment opens the unit for good: {UNLOCK.fill + UNLOCK.proofread} questions, fill in the blank and
          Proofread, mixed together; {UNLOCK.pass} right opens it. Your mistakes in it don’t go to The Squeeze.
        </p>
        <div className={styles.actions}>
          {waitUntil ? (
            <p className={styles.hint}>You can try the unlock assessment again {retryLabel(waitUntil)}.</p>
          ) : (
            <Link to={`/curriculum/unit/${unit.id}/unlock`} className="btn btn-primary">
              Unlock this unit
            </Link>
          )}
          <Link to={unitPath(unit.id)} className="btn btn-quiet">
            Leave for now
          </Link>
        </div>
      </section>
    </div>
  );
}
