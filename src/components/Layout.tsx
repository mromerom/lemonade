import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDevMode } from '../lib/devMode';
import { useLearner } from '../store/learnerStore';
import MainMenu from './MainMenu';
import styles from './Layout.module.css';
import Welcome from './Welcome';

/** The header's links; on a phone they're in the menu, with Settings. */
const MAIN_LINKS = [
  { to: '/curriculum', label: 'Curriculum' },
  { to: '/exercises', label: 'Exercises' },
  { to: '/resources', label: 'Resources' },
  { to: '/words', label: 'Word bank' },
];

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
        <nav aria-label="Main" className={styles.right}>
          {MAIN_LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `${styles.nav} ${isActive ? styles.navActive : ''}`}>
              {l.label}
            </NavLink>
          ))}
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
        </nav>
        <MainMenu links={[...MAIN_LINKS, { to: '/settings', label: 'Settings' }]} />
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
        {/* CC BY 4.0 asks for this: the writing exercise groups English phrases with it */}
        <p className={styles.credit}>
          English phrases from{' '}
          <a href="https://en-word.net" target="_blank" rel="noreferrer">
            Open English WordNet
          </a>{' '}
          (CC BY 4.0), based on Princeton WordNet.
        </p>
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
