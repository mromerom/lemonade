import { NavLink, Outlet } from 'react-router-dom';
import styles from './resources/Resources.module.css';

const TABS = [
  { to: '/resources/texts', label: 'Texts' },
  { to: '/resources/sheets', label: 'Cheat sheets' },
  { to: '/resources/vocabulary', label: 'Vocabulary' },
];

/** Resources (/resources): what the learner can look back at, in three tabs. */
export default function Resources() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>Resources</h1>
        <p>What you’ve read and learned, to look back at.</p>
      </header>
      <nav aria-label="Resources" className={styles.tabs}>
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabOn : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
