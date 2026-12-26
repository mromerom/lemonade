/**
 * Content for the exercises, in the language being learned: writing prompts
 * (prompts.txt), Proofread sentences (proofread.txt) and the questions for
 * each grammar unit's check (unit-checks.txt). Parsed here, checked by
 * scripts/check-content.ts.
 */
import { language } from '../languages';
import { parsePrompts, parseProofread, parseUnitChecks } from './exercisesParse';

export * from './exercisesParse';

const prompts = parsePrompts(language.content.prompts);
const proofread = parseProofread(language.content.proofread);
const unitChecks = parseUnitChecks(language.content.unitChecks);

export const topics = prompts.topics;
export const addons = prompts.addons;
export const proofreadSeeds = proofread.items;
export const unitCheckItems = unitChecks.items;

export const exerciseErrors = [...prompts.errors, ...proofread.errors, ...unitChecks.errors];
