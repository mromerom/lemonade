import type { CSSProperties } from 'react';
import type { Sheet } from '../../content/curriculum';
import Mixed from '../Mixed';
import styles from './SheetTable.module.css';

/**
 * A reference sheet's table. Rows whose first cell is empty belong to the row
 * above, so an entry (a preposition, say) spans all its uses. On a phone the
 * table becomes a grid: the entry, then each use's tag and short cells on one
 * line, its last cell underneath; the tags line up down the page.
 */
export default function SheetTable({ sheet }: { sheet: Sheet }) {
  const [head, ...rows] = sheet.table;
  const groups = groupRows(rows);
  // On a phone: the entry, the cells on the first line, and the last cell below them
  const firstLine = orderForPhone(head.length, rows, sheet.tags);
  const phoneColumns = `max-content ${'max-content '.repeat(Math.max(0, firstLine.length - 1))}1fr`;
  const linesPerRow = firstLine.length < head.length - 1 ? 2 : 1;

  // The phone grid's first line for each group
  const starts = groups.map((_, g) => 1 + groups.slice(0, g).reduce((n, group) => n + group.length * linesPerRow, 0));
  return (
    <div className={styles.wrap}>
      <table className={styles.table} style={{ '--phone-columns': phoneColumns } as CSSProperties}>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">
                <Mixed text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group, g) => {
          const start = starts[g];
          return (
            <tbody key={g} className={styles.group}>
              {group.map((row, r) => {
                const line = start + r * linesPerRow;
                return (
                  <tr key={r} className={r === group.length - 1 ? styles.lastUse : undefined}>
                    {r === 0 && (
                      <th
                        scope="rowgroup"
                        rowSpan={group.length}
                        className={styles.entry}
                        style={place(start, 1, group.length * linesPerRow)}
                      >
                        <Mixed text={row[0]} />
                      </th>
                    )}
                    {row.slice(1).map((cell, c) => {
                      const column = c + 1;
                      const at = firstLine.indexOf(column);
                      const style = at >= 0 ? place(line, at + 2) : place(line + 1, '2 / -1');
                      return (
                        <td key={c} style={style} className={at < 0 ? styles.below : undefined}>
                          <Cell text={cell} tags={sheet.tags} />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

/** A cell: a tag, if its text is one of the sheet's tags; otherwise text. */
function Cell({ text, tags }: { text: string; tags: string[] }) {
  const tag = tags.indexOf(text);
  if (tag < 0) return <Mixed text={text} />;
  return (
    <span className={styles.tag} data-tag={tag % 5}>
      {text}
    </span>
  );
}

/** Rows under the entry that starts them: a row with an empty first cell joins the group above. */
function groupRows(rows: string[][]): string[][][] {
  const groups: string[][][] = [];
  for (const row of rows) {
    if (row[0] || !groups.length) groups.push([row]);
    else groups[groups.length - 1].push(row);
  }
  return groups;
}

/**
 * Which columns (after the entry) go on a phone's first line, in order: the
 * tag column first, then the others but the last, which goes underneath. A
 * table with only one column after the entry keeps it on the first line.
 */
function orderForPhone(width: number, rows: string[][], tags: string[]): number[] {
  const columns = Array.from({ length: width - 1 }, (_, i) => i + 1);
  if (columns.length === 1) return columns;
  const short = columns.slice(0, -1);
  const isTagColumn = (c: number) => rows.some((row) => tags.includes(row[c]));
  return [...short.filter(isTagColumn), ...short.filter((c) => !isTagColumn(c))];
}

/** Where a cell sits in the phone grid; ignored by the table layout. */
const place = (row: number, column: number | string, rows = 1) =>
  ({ '--row': `${row} / span ${rows}`, '--column': String(column) }) as CSSProperties;
