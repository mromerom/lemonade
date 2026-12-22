import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDevMode } from '../lib/devMode';
import { useLearner } from '../store/learnerStore';
import styles from './Layout.module.css';
import Welcome from './Welcome';

export default function Layout() {
  const { state, dispatch } = useLearner();
  const dev = useDevMode();
  const [tour, setTour] = useState(false);
  const showWelcome = tour || !state.onboarded;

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
          <span className={styles.profile}>{state.profile.name}</span>
          <NavLink
            to="/settings"
            aria-label="Settings"
            className={({ isActive }) => `${styles.gear} ${isActive ? styles.navActive : ''}`}
          >
            <GearIcon />
            {/* Screen readers get the link's label; this is the hover hint for everyone else. */}
            <span className={styles.tooltip} aria-hidden="true">
              Settings
            </span>
          </NavLink>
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
      </footer>
    </div>
  );
}

/** A gear (Feather icons' "settings", MIT licence). */
function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
