import { curriculum, LEVELS, type Sheet, type SheetRow, type Unit } from '../content/curriculum';
import type { LearnerState } from '../types';
import { isVisible } from './path';

/** A cheat sheet: a unit's own explanation, or a reference sheet that belongs to a unit. */
export type CheatSheet = { kind: 'unit'; id: string; unit: Unit } | { kind: 'reference'; id: string; unit: Unit; sheet: Sheet };

/** Units whose page explains how something works: a table, notes or rules to look back at. */
const explained = (u: Unit) => u.table.length > 0 || u.notes.length > 0 || u.rules.length > 0;

const unitById = new Map(curriculum.units.map((u) => [u.id, u]));

/** Every sheet, reference sheets first, then the units' in path order. */
export const cheatSheets: CheatSheet[] = [
  ...curriculum.sheets.flatMap((sheet): CheatSheet[] => {
    const unit = unitById.get(sheet.unit);
    return unit ? [{ kind: 'reference', id: sheet.id, unit, sheet }] : [];
  }),
  ...curriculum.units.filter(explained).map((unit): CheatSheet => ({ kind: 'unit', id: unit.id, unit })),
];

/**
 * With the recommended order on, the learner sees what the units it has
 * opened cover; with it off, everything. A unit's sheet shows with its unit;
 * a reference sheet as soon as one of its rows does.
 */
export function sheetShown(sheet: CheatSheet, state: LearnerState): boolean {
  if (sheet.kind === 'unit') return isVisible(sheet.unit, state);
  return sheet.sheet.rows.some((row) => rowShown(row, state));
}

const rowShown = (row: SheetRow, state: LearnerState) => {
  const unit = unitById.get(row.unit);
  return !!unit && isVisible(unit, state);
};

/** Rows under the entry that starts them: a row with an empty first cell joins the group above. */
export function groupRows<T extends { cells: string[] }>(rows: T[]): T[][] {
  const groups: T[][] = [];
  for (const row of rows) {
    if (row.cells[0] || !groups.length) groups.push([row]);
    else groups[groups.length - 1].push(row);
  }
  return groups;
}

/**
 * The rows of a reference sheet the learner sees, grouped by entry, and how
 * many are still to come. When an entry's first use isn't shown yet, its first
 * shown use carries the entry: "з" with "from" before "with".
 */
export function shownRows(sheet: Sheet, state: LearnerState): { groups: string[][][]; toCome: number } {
  const groups = groupRows(sheet.rows).flatMap((group) => {
    const shown = group.filter((row) => rowShown(row, state)).map((row) => row.cells);
    if (!shown.length) return [];
    return [[[group[0].cells[0], ...shown[0].slice(1)], ...shown.slice(1)]];
  });
  const total = sheet.rows.length;
  return { groups, toCome: total - groups.reduce((n, g) => n + g.length, 0) };
}

/** The level a sheet is for; a reference sheet whose rows span levels: "A1–A2". */
export function sheetLevel(sheet: CheatSheet): string {
  if (sheet.kind === 'unit') return sheet.unit.level;
  const levels = LEVELS.filter((l) => sheet.sheet.rows.some((row) => unitById.get(row.unit)?.level === l));
  return levels.length > 1 ? `${levels[0]}–${levels[levels.length - 1]}` : (levels[0] ?? sheet.unit.level);
}

export const sheetPath = (id: string) => `/resources/sheets/${id}`;
