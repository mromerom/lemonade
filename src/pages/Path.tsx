import { useEffect, useRef } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import Overview from '../components/curriculum/Overview';
import UnitList from '../components/curriculum/UnitList';
import UnitPage from '../components/curriculum/UnitPage';
import { curriculum } from '../content/curriculum';
import { unitPath } from '../lib/path';
import styles from '../components/curriculum/Curriculum.module.css';

/**
 * The curriculum: the list of units beside the Overview (/curriculum) or a
 * unit's page (/curriculum/unit/:unitId). On a phone the list and the
 * Overview stack, and a unit's page takes the whole screen.
 */
export default function Path() {
  const { unitId } = useParams();
  const [params] = useSearchParams();
  const unit = curriculum.units.find((u) => u.id === unitId);
  const pane = useRef<HTMLDivElement>(null);

  // A new unit chosen low in the list: bring its page into view.
  useEffect(() => {
    const top = pane.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 0) pane.current?.scrollIntoView({ block: 'start' });
  }, [unitId]);

  // Links from before unit pages: /curriculum?unit=a1-locative
  const old = params.get('unit');
  if (old) return <Navigate to={unitPath(old)} replace />;
  if (unitId && !unit) return <Navigate to="/curriculum" replace />;

  return (
    <div className={`${styles.layout} ${unit ? styles.unitOpen : ''}`}>
      <div className={styles.side}>
        <BackLink />
        <h1 className={styles.h1}>Curriculum</h1>
        <UnitList selected={unit} />
      </div>
      <div ref={pane} className={styles.pane}>
        {unit ? <UnitPage key={unit.id} unit={unit} /> : <Overview />}
      </div>
    </div>
  );
}
