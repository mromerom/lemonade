import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { setDevMode, useDevMode } from '../lib/devMode';
import { useLearner } from '../store/learnerStore';
import styles from './Layout.module.css';
import Welcome from './Welcome';

export default function Layout() {
  const { state, dispatch } = useLearner();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const dev = useDevMode();
  const [tour, setTour] = useState(false);
  const showWelcome = tour || !state.onboarded;

  function reset() {
    dispatch({ type: 'resetAll' });
    setConfirming(false);
    navigate('/');
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Lemonade, home">
          {/* Reznor Broken draws capital N as a mirrored lowercase n. */}
          <span aria-hidden="true">lemoNade</span>
        </Link>
        <div className={styles.right}>
          <NavLink to="/curriculum" className={({ isActive }) => `${styles.nav} ${isActive ? styles.navActive : ''}`}>
            Curriculum
          </NavLink>
          <NavLink to="/exercises" className={({ isActive }) => `${styles.nav} ${isActive ? styles.navActive : ''}`}>
            Exercises
          </NavLink>
          <NavLink to="/vocabulary" className={({ isActive }) => `${styles.nav} ${styles.wide} ${isActive ? styles.navActive : ''}`}>
            Vocabulary
          </NavLink>
          <NavLink to="/words" className={({ isActive }) => `${styles.nav} ${isActive ? styles.navActive : ''}`}>
            <span className={styles.long}>Word bank</span>
            <span className={styles.short}>Words</span>
          </NavLink>
          {confirming ? (
            <div className={styles.confirm} role="group" aria-label="Confirm reset">
              <span className={styles.confirmText}>Clear all progress?</span>
              <button type="button" className={`btn ${styles.danger}`} onClick={reset}>
                Reset
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              <span className={styles.profile}>{state.profile.name}</span>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirming(true)}>
                Reset<span className={styles.long}> demo</span>
              </button>
            </>
          )}
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <Welcome
        open={showWelcome}
        onClose={() => {
          setTour(false);
          if (!state.onboarded) dispatch({ type: 'setOnboarded', done: true });
        }}
      />
      <footer className={styles.footer}>
        <button type="button" className={styles.tourLink} onClick={() => setTour(true)}>
          How Lemonade works
        </button>
        {dev && (
          <button
            type="button"
            className={styles.tourLink}
            onClick={() => {
              dispatch({ type: 'resetPlacement' });
              dispatch({ type: 'setOnboarded', done: false });
            }}
          >
            Replay first visit
          </button>
        )}
        <label className={styles.devToggle}>
          <input type="checkbox" checked={dev} onChange={(e) => setDevMode(e.target.checked)} />
          Testing tools
        </label>
      </footer>
    </div>
  );
}
