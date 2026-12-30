import { curriculum, type Sheet, type Unit } from '../content/curriculum';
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
 * A sheet shows when its unit does: with the recommended order on, the units
 * it has opened; with it off, all of them.
 */
export function sheetShown(sheet: CheatSheet, state: LearnerState): boolean {
  return isVisible(sheet.unit, state);
}

export const sheetPath = (id: string) => `/resources/sheets/${id}`;
