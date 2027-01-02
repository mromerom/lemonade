/**
 * Cases for grouping English phrases in the writing exercise
 * (src/lib/englishPhrases.ts, src/lib/keywords.ts). Run with npm test.
 */
import { readFileSync } from 'node:fs';
import { findPhrases, parsePhrases } from '../src/lib/englishPhrases';
import { firstPass } from '../src/lib/keywords';

const table = parsePhrases(readFileSync('src/content/english-phrases.txt', 'utf8'));
const forms = (w: string) => {
  const l = w.toLowerCase();
  const out = [l];
  if (l === 'gave') out.push('give');
  if (l.endsWith('s')) out.push(l.slice(0, -1));
  if (l.endsWith('ed')) out.push(l.slice(0, -2));
  return out;
};

let failed = 0;
function groups(sentence: string, want: string[]) {
  const words = sentence.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const got = findPhrases(words, table, forms).map((m) => m.positions.map((p) => words[p]).join(' '));
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', sentence, '→', JSON.stringify(got));
}
groups('My living room is small but cozy.', ['living room']);
groups('My living rooms are small.', ['living rooms']);
groups('I gave up coffee.', ['gave up']);
groups('I pick it up every day.', ['pick up']);
// Found, but as a phrase that can be read literally, which the AI settles
groups('I love tree houses.', ['love tree']);
literal('love tree');
groups('I wait at the bus stop.', ['bus stop']);

function literal(phrase: string) {
  const ok = table.get(phrase.split(' ')[0])?.find((p) => p.words.join(' ') === phrase)?.kind === 'literal';
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', phrase, 'is literal');
}

function open(sentence: string, want: boolean) {
  const f = firstPass(sentence, table);
  const ok = f.open.length > 0 === want;
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', sentence, '→ open:', JSON.stringify(f.open));
}
// "cozy" isn't in the lexicon, and "look up" can be literal: the AI is asked.
open('My living room is small but cozy.', true);
open('I looked up at the sky.', true);
// Literal phrases aren't grouped before the AI answers: "love" and "tree" stay separate words.
const loveTree = firstPass('I love tree houses.', table).keywords.map((k) => k.text);
if (loveTree.some((t) => t.includes(' '))) failed++;
console.log(loveTree.some((t) => t.includes(' ')) ? 'FAIL' : 'ok  ', 'I love tree houses. → key words', JSON.stringify(loveTree));

console.log(failed ? `\n${failed} failed` : '\nAll passed');
if (failed) process.exitCode = 1;
