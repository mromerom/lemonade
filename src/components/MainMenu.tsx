import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import styles from './MainMenu.module.css';

/** Below this width the header's links move into the menu (MainMenu.module.css, Layout.module.css). */
const PHONE = '(max-width: 760px)';

/**
 * The header's links on a phone: a Menu button that opens them in a panel
 * under the header, with the page dimmed below. Escape, a tap on the page, or
 * choosing a link closes it.
 */
export default function MainMenu({ links }: { links: { to: string; label: string }[] }) {
  const { pathname } = useLocation();
  // The page it was opened on: going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (o: boolean) => setOpenOn(o ? pathname : null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  // A window wide enough for the header's links closes it.
  useEffect(() => {
    const phone = window.matchMedia(PHONE);
    const onChange = () => !phone.matches && setOpenOn(null);
    phone.addEventListener('change', onChange);
    return () => phone.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector('a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    // The page behind stays put while the menu is open.
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        <span>{open ? 'Close' : 'Menu'}</span>
      </button>
      {open && (
        <>
          <div className={styles.backdrop} onClick={() => setOpen(false)} aria-hidden="true" />
          <nav id="main-menu" ref={panel} aria-label="Main" className={styles.panel}>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setOpenOn(null)}
                className={({ isActive }) => `${styles.link} ${isActive ? styles.linkOn : ''}`}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </>
      )}
    </>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
