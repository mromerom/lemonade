import { roundSizeLabel, settingsOf, SQUEEZE_ROUND_SIZES } from '../lib/settings';
import { useLearner } from '../store/learnerStore';
import type { SqueezeRoundSize } from '../types';
import styles from './SettingSelect.module.css';

/** How many items a round of The Squeeze has: the same setting wherever it's shown. */
export default function RoundLength({ describedBy }: { describedBy?: string }) {
  const { state, dispatch } = useLearner();
  const size = settingsOf(state).squeezeRound;
  return (
    <label className={styles.row}>
      <span className={styles.label}>Round length</span>
      <select
        value={String(size)}
        aria-describedby={describedBy}
        onChange={(e) => {
          const squeezeRound = (e.target.value === 'all' ? 'all' : Number(e.target.value)) as SqueezeRoundSize;
          dispatch({ type: 'changeSettings', settings: { squeezeRound } });
        }}
      >
        {SQUEEZE_ROUND_SIZES.map((s) => (
          <option key={s} value={String(s)}>
            {roundSizeLabel(s)}
          </option>
        ))}
      </select>
    </label>
  );
}
