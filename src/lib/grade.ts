import { language } from '../languages';
import { findConfusions, type SpellingConfusion } from './spellingConfusions';
import { lower } from './locale';

/**
 * Grading for typed comprehension answers.
 *
 * Verdicts separate "wrong answer" from smaller slips, so feedback can
 * tell a learner who misremembered from one who misspelled:
 *   correct   – every keyword present, spelled correctly
 *   accent    – right word, missing or wrong accent marks
 *   spelling  – right word, with one of the language's spelling confusions (Spanish b/v, ll/y, …)
 *   typo      – right word, off by one letter
 *   form      – a real form of the verb, but for the wrong subject (set by gradeTarget)
 *   incorrect – the keyword isn't there
 */
export type Verdict = 'correct' | 'accent' | 'spelling' | 'typo' | 'form' | 'incorrect';

export interface Grade {
  verdict: Verdict;
  /** Confusions found, when verdict is 'spelling' */
  confusions: SpellingConfusion[];
}

const RANK: Record<Verdict, number> = { correct: 5, accent: 4, spelling: 3, typo: 2, form: 1, incorrect: 0 };

export function isSlip(v: Verdict): boolean {
  return v === 'accent' || v === 'spelling' || v === 'typo';
}

export function normalize(s: string): string {
  return lower(s)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const { accentMarks, keepMarks, confusions } = language.spelling;
const KEEP = [...keepMarks];

/** The word without its accents, by the language's idea of an accent (in Spanish, any mark: á, ñ, ü…). */
export function stripAccents(s: string): string {
  return s.normalize('NFD').replace(accentMarks, '').normalize('NFC');
}

/** Without accents, but keeping marks that are spelling (Spanish ü), so those mix-ups stay detectable. */
function stripAccentsOnly(s: string): string {
  const hidden = KEEP.reduce((t, ch, i) => t.replaceAll(ch, String.fromCharCode(0xe000 + i)), s);
  return stripAccents(hidden).replace(/[\ue000-\ue0ff]/g, (c) => KEEP[c.charCodeAt(0) - 0xe000]);
}

/** Edit distance counting insertions, deletions, substitutions and adjacent swaps. */
export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      // Swapped neighbors ("abeulo") count as one edit.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}


function gradeWord(keyword: string, tokens: string[]): Grade {
  const kw = normalize(keyword);
  if (tokens.includes(kw)) return { verdict: 'correct', confusions: [] };

  // Spelling confusions are checked before accents so a missing ü is named as such.
  for (const t of tokens) {
    const found = findConfusions(t, kw, confusions);
    if (found) return { verdict: 'spelling', confusions: found };
  }

  const bare = stripAccents(kw);
  const bareTokens = tokens.map(stripAccents);
  if (bareTokens.includes(bare)) return { verdict: 'accent', confusions: [] };

  // A confusion with accents also missing, e.g. "limon" written as "llimon".
  const looseKw = stripAccentsOnly(kw);
  for (const t of tokens) {
    const found = findConfusions(stripAccentsOnly(t), looseKw, confusions);
    if (found) return { verdict: 'spelling', confusions: found };
  }

  if (bare.length >= 4 && bareTokens.some((t) => editDistance(t, bare) === 1)) {
    return { verdict: 'typo', confusions: [] };
  }
  return { verdict: 'incorrect', confusions: [] };
}

export function gradeAnswer(answer: string, keywordSets: string[][]): Grade {
  const tokens = normalize(answer).split(' ').filter(Boolean);
  let best: Grade = { verdict: 'incorrect', confusions: [] };
  for (const set of keywordSets) {
    // A set's verdict is its weakest word; the answer's verdict is the best set.
    const words = set.flatMap((k) => normalize(k).split(' '));
    const grades = words.map((w) => gradeWord(w, tokens));
    const worst = grades.reduce((a, g) => (RANK[g.verdict] < RANK[a.verdict] ? g : a), {
      verdict: 'correct' as Verdict,
      confusions: [] as SpellingConfusion[],
    });
    const confusions = grades.flatMap((g) => g.confusions);
    if (RANK[worst.verdict] > RANK[best.verdict]) best = { verdict: worst.verdict, confusions };
  }
  return best;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  correct: 'Correct',
  accent: 'Check the accents',
  spelling: 'Common spelling mix-up',
  typo: 'Looks like a typo',
  form: 'Wrong verb form',
  incorrect: 'Not quite',
};
