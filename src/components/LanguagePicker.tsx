import { chooseLanguage, language, LANGUAGES } from '../languages';
import styles from './SettingSelect.module.css';

/** The language being learned. Each keeps its own progress; switching reloads the app in the other one. */
export default function LanguagePicker({ describedBy }: { describedBy?: string }) {
  return (
    <label className={styles.row}>
      <span className={styles.label}>Language</span>
      <select value={language.code} aria-describedby={describedBy} onChange={(e) => chooseLanguage(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.variety}
          </option>
        ))}
      </select>
    </label>
  );
}
