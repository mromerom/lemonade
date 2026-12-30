import { Link, useParams } from 'react-router-dom';
import type { Sheet } from '../../content/curriculum';
import Mixed from '../../components/Mixed';
import { Explanation, Provenance } from '../../components/curriculum/Explanation';
import SheetTable from '../../components/resources/SheetTable';
import { unitPath } from '../../lib/path';
import { settingsOf } from '../../lib/settings';
import { cheatSheets, sheetLevel, sheetPath, sheetShown, shownRows, type CheatSheet } from '../../lib/sheets';
import { useLearner } from '../../store/learnerStore';
import styles from './Resources.module.css';

/**
 * Cheat sheets (/resources/sheets/:sheetId): the list beside the open sheet.
 * On a phone, the list and the sheet are separate pages.
 */
export default function Sheets() {
  const { state } = useLearner();
  const { sheetId } = useParams();
  const shown = cheatSheets.filter((s) => sheetShown(s, state));
  const asked = sheetId ? cheatSheets.find((s) => s.id === sheetId) : undefined;
  const open = sheetId ? shown.find((s) => s.id === sheetId) : shown[0];
  const lockOn = settingsOf(state).recommendedOrder;

  if (!shown.length) {
    return (
      <section aria-label="Cheat sheets" className={styles.section}>
        <p className={styles.more}>Cheat sheets appear here as units open.</p>
      </section>
    );
  }
  return (
    <section aria-label="Cheat sheets" className={`${styles.sheets} ${sheetId ? styles.sheetChosen : ''}`}>
      <nav aria-label="All cheat sheets" className={styles.sheetList}>
        <SheetGroup title="Reference" sheets={shown.filter((s) => s.kind === 'reference')} open={open} />
        <SheetGroup title="Units" sheets={shown.filter((s) => s.kind === 'unit')} open={open} />
        {lockOn && (
          <p className={styles.listNote}>
            With the recommended order on, you see the sheets for the units it has opened. <Link to="/settings">Turn it off</Link> to
            see them all.
          </p>
        )}
      </nav>
      <div className={styles.sheetPane}>
        <Link to="/resources/sheets" className={styles.backToList}>
          ‹ Cheat sheets
        </Link>
        {open ? (
          <SheetView sheet={open} />
        ) : (
          <p className={styles.more}>
            {asked ? 'This sheet opens with its unit.' : 'There’s no sheet here.'} <Link to="/resources/sheets">See the cheat sheets</Link>
          </p>
        )}
      </div>
    </section>
  );
}

function SheetGroup({ title, sheets, open }: { title: string; sheets: CheatSheet[]; open?: CheatSheet }) {
  if (!sheets.length) return null;
  return (
    <>
      <h2 className={styles.listTitle}>{title}</h2>
      <ul className={styles.sheetLinks}>
        {sheets.map((s) => (
          <li key={s.id}>
            <Link to={sheetPath(s.id)} className={styles.sheetLink} aria-current={s === open ? 'page' : undefined}>
              <span>
                <Mixed text={s.kind === 'reference' ? s.sheet.title : s.unit.title} />
              </span>
              <span className={styles.level}>{sheetLevel(s)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** One sheet: a reference table, or a unit's explanation and rules. */
function SheetView({ sheet }: { sheet: CheatSheet }) {
  const { unit } = sheet;
  const title = sheet.kind === 'reference' ? sheet.sheet.title : unit.title;
  return (
    <article className={styles.sheet} aria-labelledby="sheet-title">
      <div className={styles.sheetHead}>
        <div>
          <h2 id="sheet-title" className={styles.sheetTitle}>
            <Mixed text={title} />
          </h2>
          <p className={styles.sheetAbout}>
            <Mixed text={sheet.kind === 'reference' ? sheet.sheet.about : unit.about} />
          </p>
        </div>
        <button type="button" className={`btn ${styles.print}`} onClick={() => window.print()}>
          Print
        </button>
      </div>
      {sheet.kind === 'reference' ? (
        <>
          <ReferenceTable sheet={sheet.sheet} />
          {sheet.sheet.notes.map((n) => (
            <p key={n.title} className={styles.sheetNote}>
              <strong>
                <Mixed text={n.title} />
              </strong>{' '}
              <Mixed text={n.body} />
            </p>
          ))}
          <Provenance checked={sheet.sheet.checked} reviewed={sheet.sheet.reviewed} />
        </>
      ) : (
        <>
          <Explanation unit={unit} />
          {unit.rules.length > 0 && (
            <div>
              <h3 className={styles.rulesTitle}>In short</h3>
              <ul className={styles.rules}>
                {unit.rules.map((r) => (
                  <li key={r}>
                    <Mixed text={r} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Provenance checked={unit.checked} reviewed={unit.reviewed} />
        </>
      )}
      <p className={styles.fromUnit}>
        {sheet.kind === 'reference' ? (
          <>
            From the unit{' '}
            <Link to={unitPath(unit.id)}>
              <Mixed text={unit.title} />
            </Link>
          </>
        ) : (
          <Link to={unitPath(unit.id)}>Open the unit</Link>
        )}
      </p>
    </article>
  );
}

/** A reference sheet's table, as far as the units the learner has opened go. */
function ReferenceTable({ sheet }: { sheet: Sheet }) {
  const { state } = useLearner();
  const { groups, toCome } = shownRows(sheet, state);
  return (
    <>
      <SheetTable head={sheet.head} groups={groups} tags={sheet.tags} />
      {toCome > 0 && (
        <p className={styles.toCome}>
          {toCome} more {toCome === 1 ? 'use comes' : 'uses come'} with later units: the sheet grows as you go.
        </p>
      )}
    </>
  );
}
