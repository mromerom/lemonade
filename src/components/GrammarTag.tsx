import { caseSlot } from '../lib/grammar';
import styles from './GrammarTag.module.css';

/** Tag colours there are (--tag-N- in index.css) */
const SLOTS = 7;

/**
 * A grammar label as a coloured tag: a case keeps its own colour everywhere
 * (language.caseColors); any other label takes the slot it's given. The text
 * is always there, so the colour is never all that tells them apart.
 */
export default function GrammarTag({ label, slot }: { label: string; slot?: number }) {
  return (
    <span className={styles.tag} data-tag={(caseSlot(label) ?? slot ?? 0) % SLOTS}>
      {label}
    </span>
  );
}
