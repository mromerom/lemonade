/**
 * Content for the exercises: writing prompts (prompts.txt), Proofread
 * sentences (proofread.txt) and the questions for each grammar unit's check
 * (unit-checks.txt). Parsed here, checked by scripts/check-content.ts.
 */
import promptsSource from './exercises/prompts.txt?raw';
import proofreadSource from './exercises/proofread.txt?raw';
import unitChecksSource from './exercises/unit-checks.txt?raw';
import { parsePrompts, parseProofread, parseUnitChecks } from './exercisesParse';

export * from './exercisesParse';

const prompts = parsePrompts(promptsSource);
const proofread = parseProofread(proofreadSource);
const unitChecks = parseUnitChecks(unitChecksSource);

export const topics = prompts.topics;
export const addons = prompts.addons;
export const proofreadSeeds = proofread.items;
export const unitCheckItems = unitChecks.items;

export const exerciseErrors = [...prompts.errors, ...proofread.errors, ...unitChecks.errors];
