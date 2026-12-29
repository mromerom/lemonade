import type { LearnerState, Settings, SqueezeRoundSize } from '../types';

/** What a learner gets before changing anything. */
export const DEFAULT_SETTINGS: Settings = {
  recommendedOrder: true,
  earnedOpensNext: false,
  squeezeRound: 8,
  stressMarks: true,
};

/** The round lengths the learner can pick for The Squeeze. */
export const SQUEEZE_ROUND_SIZES: SqueezeRoundSize[] = [5, 8, 12, 20, 'all'];

/** The learner's settings, with defaults for anything they haven't changed. */
export function settingsOf(state: LearnerState): Settings {
  // Before settings existed, turning the recommended order off was saved on the path.
  const legacyOrder = state.path?.unlocked === undefined ? {} : { recommendedOrder: !state.path.unlocked };
  return { ...DEFAULT_SETTINGS, ...legacyOrder, ...state.settings };
}

/** How a round length reads in the interface. */
export function roundSizeLabel(size: SqueezeRoundSize): string {
  return size === 'all' ? 'Everything due' : `${size} items`;
}
