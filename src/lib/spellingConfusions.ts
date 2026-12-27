/**
 * Spelling confusions: the learner knows the word but writes a letter that
 * sounds the same, or is easy to mix up. Each language pack lists its own
 * (src/languages/<code>/spelling.ts); this finds which ones explain a slip.
 *
 * Each rule finds sites in the CORRECT word and says what a learner might
 * write there instead.
 */
/** A spelling mistake with a name: what the learner is told. */
export interface NamedSlip {
  id: string;
  /** Short name shown to the learner */
  label: string;
  /** One-line explanation shown to the learner */
  explain: string;
}

export interface SpellingConfusion extends NamedSlip {
  /** Where the mix-up can happen in the correct word (must be global) */
  site: RegExp;
  /** What the learner writes instead */
  replaceWith: string;
}

interface Site {
  start: number;
  end: number;
  rule: SpellingConfusion;
}

const MAX_SITES = 12;

/**
 * If `written` is `correct` with one or more common confusions applied,
 * returns the confusions involved; otherwise null.
 */
export function findConfusions(
  written: string,
  correct: string,
  rules: readonly SpellingConfusion[],
): SpellingConfusion[] | null {
  if (written === correct) return null;

  // Collect non-overlapping sites across all rules.
  const sites: Site[] = [];
  for (const rule of rules) {
    for (const m of correct.matchAll(rule.site)) {
      const start = m.index;
      const end = start + m[0].length;
      if (!sites.some((s) => start < s.end && s.start < end)) sites.push({ start, end, rule });
    }
  }
  if (sites.length === 0 || sites.length > MAX_SITES) return null;
  sites.sort((a, b) => a.start - b.start);

  // Try every combination of sites (2^n, n is small for a single word).
  for (let mask = 1; mask < 1 << sites.length; mask++) {
    let out = '';
    let pos = 0;
    const used: SpellingConfusion[] = [];
    sites.forEach((s, i) => {
      if (!(mask & (1 << i))) return;
      out += correct.slice(pos, s.start) + s.rule.replaceWith;
      pos = s.end;
      used.push(s.rule);
    });
    out += correct.slice(pos);
    if (out === written) return used;
  }
  return null;
}
