import { useCallback } from 'react';
import { language } from '../languages';
import { useLearner } from '../store/learnerStore';
import { settingsOf } from './settings';
import { withStress, withStressAll } from './stress';

/**
 * How to show text in the language: with stress marks if the language has a
 * stress list and the learner has "Show stress marks" on, otherwise as it is.
 */
export function useStressMarks(): (text: string) => string {
  const { state } = useLearner();
  const { stress } = language;
  const on = !!stress && settingsOf(state).stressMarks;
  return useCallback((text: string) => (on && stress ? withStress(text, stress.marks) : text), [on, stress]);
}

/** Choices to pick from, all marked or none (see withStressAll), so a mark never tells one apart. */
export function useStressMarkedChoices(choices: readonly string[]): readonly string[] {
  const { state } = useLearner();
  const { stress } = language;
  return stress && settingsOf(state).stressMarks ? withStressAll(choices, stress) : choices;
}
