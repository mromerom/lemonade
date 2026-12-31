import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import { CurriculumHead, References, WhereYouAre } from '../components/curriculum/PathHead';
import { SqueezeCompact } from '../components/curriculum/SqueezeSection';
import UnitList from '../components/curriculum/UnitList';
import UnitPage from '../components/curriculum/UnitPage';
import { curriculum } from '../content/curriculum';
import { currentUnit, unitPath, type UnitNavState } from '../lib/path';
import { useLearner } from '../store/learnerStore';
import styles from '../components/curriculum/Curriculum.module.css';

/**
 * The curriculum (/curriculum, /curriculum/unit/:unitId): its title and the
 * checkpoints, the list of units beside the unit open (the current one, unless
 * the address names another), and the references. On a phone the list is one
 * page and a unit another.
 */
export default function Path() {
  const { state } = useLearner();
  const { unitId } = useParams();
  const [params] = useSearchParams();
  const stepped = (useLocation().state as UnitNavState | null)?.stepped ?? false;
  const named = curriculum.units.find((u) => u.id === unitId);
  const unit = named ?? currentUnit(state) ?? curriculum.units[curriculum.units.length - 1];
  const pane = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Another unit chosen in the list: scroll so its card is at the top of the window, under the
  // header. Not when stepped to with the card's arrows: the card is in view already.
  // On a phone the unit is a page of its own, which starts at its top.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (stepped) return;
    if (!window.matchMedia('(min-width: 821px)').matches) {
      window.scrollTo(0, 0);
      return;
    }
    const card = pane.current?.querySelector<HTMLElement>(`.${styles.unitStepper}`);
    if (!card) return;
    const margin = parseFloat(getComputedStyle(card).scrollMarginTop) || 0;
    if (Math.abs(card.getBoundingClientRect().top - margin) < 2) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }, [unitId, stepped]);

  // Links from before unit pages (?unit=a1-locative), and to The Squeeze when it was here (?section=review)
  const old = params.get('unit');
  if (old) return <Navigate to={unitPath(old)} replace />;
  if (params.get('section') === 'review') return <Navigate to="/exercises?section=review" replace />;
  if (unitId && !named) return <Navigate to="/curriculum" replace />;

  return (
    <div className={`${styles.layout} ${named ? styles.unitOpen : ''}`}>
      <div className={styles.back}>
        <BackLink />
      </div>
      <div className={styles.headArea}>
        <CurriculumHead />
        <WhereYouAre />
      </div>
      <div className={styles.side}>
        <UnitList selected={unit} />
        <SqueezeCompact />
      </div>
      <div ref={pane} className={styles.pane}>
        <UnitPage key={unit.id} unit={unit} />
        <References />
      </div>
    </div>
  );
}
