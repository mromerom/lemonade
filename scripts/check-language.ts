/**
 * Checks one language's content: every reading, the lexicon, the curriculum,
 * the vocabulary lists and the exercises, then prints each reading's terms.
 * Run by scripts/check-content.ts, once per language, with its code:
 *   tsx --import ./scripts/register-raw.mjs scripts/check-language.ts es
 *
 * Errors stop the build. Warnings don't. File names are relative to the
 * language's content folder, src/languages/<code>/content.
 */
import './choose-language';
import { readFileSync } from 'node:fs';
import { language } from '../src/languages';
import { parseLexicon, parseStory } from '../src/content/parse';
import { texts } from '../src/content/texts';
import { parseMarkup, plainText } from '../src/lib/markup';
import { lower } from '../src/lib/locale';
import { findEvidence, readingStrings, sentences } from '../src/lib/textWords';
import { tokenize } from '../src/lib/tokenize';
import { addons, exerciseErrors, proofreadSeeds, topics, unitCheckItems } from '../src/content/exercises';
import { citations, parseCurriculum, termLinks } from '../src/content/curriculumParse';
import { parseVocabulary } from '../src/content/vocabularyParse';
import { vocabWords } from '../src/lib/vocabulary';
import { mixedParts } from '../src/lib/mixed';
import { parseStress } from '../src/content/stressParse';
import { stressKey } from '../src/lib/stress';

const errors: string[] = [];
const warnings: string[] = [];

const contentFile = (path: string) => readFileSync(new URL(`../src/languages/${language.code}/content/${path}`, import.meta.url), 'utf8');

const { lexicon, errors: lexErrors } = parseLexicon(language.content.lexicon, language);
for (const e of lexErrors) errors.push(`lexicon.txt:${e.line}  ${e.message}`);

// Phrase entries: each word must exist, with the named sense.
// ---------- Exercises ----------
for (const e of exerciseErrors) errors.push(`${e.file}${e.line ? `:${e.line}` : ''}  ${e.message}`);
const seen = new Set<string>();
for (const p of proofreadSeeds) {
  if (seen.has(p.sentence)) errors.push(`exercises/proofread.txt  "${p.sentence}" appears twice`);
  seen.add(p.sentence);
}

for (const entry of Object.values(lexicon)) {
  for (const w of entry.words ?? []) {
    const part = lexicon[w.word];
    if (!part) errors.push(`lexicon.txt  "${entry.term}" lists "${w.word}", which isn't in the lexicon`);
    else if (w.sense && !part.senses.some((s) => s.id === w.sense)) {
      errors.push(`lexicon.txt  "${entry.term}" uses "${w.word}:${w.sense}", but "${w.word}" has no sense "${w.sense}"`);
    }
  }
}

for (const entry of Object.values(lexicon)) {
  if (!entry.senses[0]?.pos) errors.push(`lexicon.txt  "${entry.term}" has no pos: line`);
  for (const s of entry.senses) {
    const where = s.id === 'default' ? `"${entry.term}"` : `"${entry.term}" sense ${s.id}`;
    // Verbs need a form so the word bank can show which conjugation it is.
    if (s.pos === 'verb' && !s.form) errors.push(`lexicon.txt  ${where} is a verb but has no form: line`);
    // The word bank groups forms under their lemma, so it needs an entry.
    if (s.lemma && (s.pos === 'verb' || s.pos === 'phrase') && !lexicon[s.lemma]) {
      errors.push(`lexicon.txt  ${where} has lemma "${s.lemma}", which isn't in the lexicon`);
    }
    // A conjugated form means something of its own: "gives", not "to give".
    const lemmaGloss = s.lemma ? lexicon[s.lemma]?.senses[0]?.gloss : undefined;
    if (s.pos === 'verb' && s.form?.tense !== 'infinitive' && s.gloss === lemmaGloss) {
      errors.push(`lexicon.txt  ${where} has its dictionary form's gloss, "${s.gloss}": write what this form means`);
    }
  }
}

// Each grammar unit's check needs enough questions, with spares for the ones that come back.
{
  const units = parseCurriculum(language.content.curriculum).units;
  const need = (level: string) =>
    level === 'B1' ? { fill: 5, proofread: 4, write: 5 } : { fill: 7, proofread: 3, write: 4 };
  for (const unit of units) {
    const items = unitCheckItems.filter((i) => i.unit === unit.id);
    for (const [part, n] of Object.entries(need(unit.level))) {
      const have = items.filter((i) => i.part === part).length;
      if (have < n) warnings.push(`exercises/unit-checks.txt  unit "${unit.id}": ${have} ${part} questions; the check needs ${n} (with spares)`);
    }
    if (unit.level === 'B1' && items.some((i) => i.part === 'proofread' && !i.step)) {
      errors.push(`exercises/unit-checks.txt  unit "${unit.id}": B1 proofread questions need a step: line`);
    }
  }
  for (const i of unitCheckItems) {
    if (!units.some((u) => u.id === i.unit)) {
      errors.push(`exercises/unit-checks.txt  "${i.unit}" isn't a unit in curriculum.txt`);
    }
  }
}

// The vocabulary assessment asks for nouns with their marker (an article in Spanish), so it needs their gender.
for (const w of vocabWords) {
  if (w.pos === 'noun' && !lexicon[w.key]?.senses[0]?.gender) {
    errors.push(
      `lexicon.txt  "${w.key}" is a noun in the Vocabulary section but has no gender: line (${language.nouns.genders.join(', ')})`,
    );
  }
}

/** Dictionary forms other entries point to count as used. */
const lemmas = new Set(Object.values(lexicon).flatMap((e) => e.senses.map((s) => s.lemma).filter(Boolean)));

const used = new Set<string>();

for (const text of texts) {
  const file = text.source;

  // Re-parse the source for line-level errors (the app only warns).
  const src = contentFile(text.source);
  for (const e of parseStory(src, file).errors) errors.push(`${file}:${e.line}  ${e.message}`);

  const phrases = new Map<string, number>();
  const senseUses = new Map<string, number>();
  const unknown = new Set<string>();

  for (const s of readingStrings(text)) {
    if (/\[[^\]]*$|^[^[]*\]/.test(s)) errors.push(`${file}  Unbalanced bracket in "${s}"`);
    for (const seg of parseMarkup(s)) {
      if (seg.kind !== 'term') continue;
      used.add(seg.key);
      const entry = lexicon[seg.key];
      if (!entry) {
        unknown.add(seg.key);
        continue;
      }
      for (const w of entry.words ?? []) used.add(w.word);
      if (seg.phrase) phrases.set(seg.key, (phrases.get(seg.key) ?? 0) + 1);
      if (seg.sense) {
        if (!entry.senses.some((x) => x.id === seg.sense)) {
          errors.push(`${file}  [${seg.text}:${seg.sense}]: "${seg.key}" has no sense "${seg.sense}"`);
        }
        const k = `${seg.key}:${seg.sense}`;
        senseUses.set(k, (senseUses.get(k) ?? 0) + 1);
      }
    }
  }
  for (const k of unknown) errors.push(`${file}  "${k}" isn't in lexicon.txt`);

  // Retelling must line up with the story.
  if (text.story.length !== text.retelling.paragraphs.length) {
    errors.push(`${file}  Story has ${text.story.length} paragraphs, retelling has ${text.retelling.paragraphs.length}`);
  } else {
    text.story.forEach((p, i) => {
      const a = sentences(p.text).length;
      const b = sentences(text.retelling.paragraphs[i].text).length;
      // Sentences are shown side by side; one without a partner is shown on its own.
      if (a !== b) warnings.push(`${file}  Paragraph ${i + 1}: story has ${a} sentences, retelling has ${b}`);
    });
  }

  // Every paragraph has one question; beginner answers are a word or two.
  const beginner = text.level.startsWith('A');
  [...text.story, ...text.retelling.paragraphs].forEach((p, i) => {
    const where = i < text.story.length ? `Story paragraph ${i + 1}` : `Retelling paragraph ${i - text.story.length + 1}`;
    if (!p.question) {
      errors.push(`${file}  ${where} has no question (Q:/A: lines under its translation)`);
      return;
    }
    const words = plainText(p.question.answer.text).split(/\s+/).filter(Boolean).length;
    if (beginner && words > 3) {
      warnings.push(`${file}  ${where}: beginner answers should be a word or two ("${p.question.answer.text}")`);
    }
    if (!beginner && words > 16) {
      warnings.push(`${file}  ${where}: keep the model answer to one short sentence (${words} words)`);
    }
  });

  // Targets must point at something in the text.
  const plainWords = new Set(
    readingStrings(text).flatMap((s) =>
      tokenize(plainText(s))
        .filter((t) => t.kind === 'word')
        .map((t) => t.key),
    ),
  );
  for (const t of text.targets) {
    if (!t.pre.options.some((o) => o.id === t.pre.correctOptionId)) {
      errors.push(`${file}  target "${t.id}": correctOptionId "${t.pre.correctOptionId}" isn't an option`);
    }
    if (!t.post.accept.length) errors.push(`${file}  target "${t.id}" has no accepted answers`);
    const correct = t.pre.options.find((o) => o.id === t.pre.correctOptionId);
    if (correct && !correct.note) warnings.push(`${file}  target "${t.id}": the correct option has no note explaining why it's right`);
    if (t.evidenceHint && !findEvidence(text, t.match, t.evidenceHint)) {
      errors.push(`${file}  target "${t.id}": no story sentence has both ${JSON.stringify(t.match)} and "${t.evidenceHint}"`);
    }
    const missing = t.match.filter((m) => !plainWords.has(lower(m)));
    if (missing.length === t.match.length) {
      errors.push(`${file}  target "${t.id}": none of ${JSON.stringify(t.match)} appear in the text`);
    } else if (missing.length) {
      warnings.push(`${file}  target "${t.id}": ${JSON.stringify(missing)} don't appear in the text`);
    }
  }

  // Summary for the author
  console.log(`\n${text.title}  (${text.id})`);
  console.log(`  ${phrases.size} phrases: ${[...phrases].map(([k, n]) => `[${k}]×${n}`).join(', ') || 'none'}`);
  console.log(`  senses used: ${[...senseUses].map(([k, n]) => `${k}×${n}`).join(', ') || 'none'}`);
  console.log(`  ${text.targets.length} targets: ${text.targets.map((t) => t.id).join(', ')}`);
}

// ---------- Curriculum ----------
{
  const file = 'curriculum.txt';
  const cur = parseCurriculum(language.content.curriculum);
  for (const e of cur.errors) errors.push(`${file}:${e.line}  ${e.message}`);
  const unitIds = new Set<string>();
  const used = new Set<string>();
  const cited = new Set([...citations(cur.intro), ...citations(cur.lock), ...citations(parseVocabulary(language.content.vocabulary).intro)]);
  const areas = new Set(proofreadSeeds.map((p) => p.area).filter(Boolean));
  cur.units.forEach((u, i) => {
    if (unitIds.has(u.id)) errors.push(`${file}  unit "${u.id}" appears twice`);
    for (const r of u.requires) {
      if (!unitIds.has(r)) errors.push(`${file}  unit "${u.id}" requires "${r}", which isn't an earlier unit`);
    }
    unitIds.add(u.id);
    for (const key of ['title', 'about', 'why'] as const) if (!u[key]) errors.push(`${file}  unit "${u.id}" has no ${key}`);
    if (!citations(u.why).length) warnings.push(`${file}  unit "${u.id}": the why cites no source`);
    citations(u.why).forEach((c) => cited.add(c));
    citations(u.checked ?? '').forEach((c) => cited.add(c));
    const written = u.intro.length > 0 || u.table.length > 0 || u.rules.length > 0;
    if (written && !u.checked) warnings.push(`${file}  unit "${u.id}": its page isn't checked against any source yet (checked:)`);
    if (!u.practice.length) warnings.push(`${file}  unit "${u.id}" has nowhere to practice`);
    for (const p of u.practice) {
      if (p.kind === 'reading' && !texts.some((t) => t.id === p.textId)) errors.push(`${file}  unit "${u.id}": no reading "${p.textId}"`);
      if (p.kind === 'writing' && p.topic && !topics.some((t) => t.id === p.topic)) errors.push(`${file}  unit "${u.id}": no writing topic "${p.topic}"`);
      if (p.kind === 'writing' && p.addon && !addons.some((a) => a.id === p.addon)) errors.push(`${file}  unit "${u.id}": no writing add-on "${p.addon}"`);
      if (p.kind === 'proofread' && !areas.has(p.area)) errors.push(`${file}  unit "${u.id}": no proofread sentences have area "${p.area}"`);
    }
    // What a unit points to: other units, and the glossary
    for (const p of [...u.exceptions, ...u.later]) {
      if (p.unit && !cur.units.some((other) => other.id === p.unit)) errors.push(`${file}  unit "${u.id}" points to "${p.unit}", which isn't a unit`);
    }
    for (const t of [...u.intro, u.can ?? ''].flatMap(termLinks)) {
      if (!cur.terms[t]) errors.push(`${file}  unit "${u.id}" links to the term "${t}", which has no ## term section`);
      used.add(t);
    }
    for (const e of u.examples) {
      if (!/==.+==/.test(e.text)) warnings.push(`${file}  unit "${u.id}": example "${e.text}" highlights nothing (mark it ==like this==)`);
    }
    if (u.table.some((row) => row.length !== u.table[0].length)) {
      errors.push(`${file}  unit "${u.id}": every table: row needs ${u.table[0].length} cells, like its first (header) row`);
    }
    if (i > 0 && 'A1A2B1'.indexOf(u.level) < 'A1A2B1'.indexOf(cur.units[i - 1].level)) {
      errors.push(`${file}  unit "${u.id}" (${u.level}) comes after a ${cur.units[i - 1].level} unit`);
    }
  });
  // Cheat sheets that aren't a unit's own explanation
  const sheetIds = new Set<string>();
  for (const sh of cur.sheets) {
    const where = `${file}  sheet "${sh.id}"`;
    if (sheetIds.has(sh.id) || unitIds.has(sh.id)) errors.push(`${where}: the id is already a sheet's or a unit's (they share links)`);
    sheetIds.add(sh.id);
    if (!sh.title || !sh.rows.length) errors.push(`${where} needs a title and a table`);
    if (!unitIds.has(sh.unit)) errors.push(`${where} belongs to unit "${sh.unit}", which isn't a unit (unit:)`);
    const { head, rows } = sh;
    if (rows.some((row) => row.cells.length !== head.length)) errors.push(`${where}: every table: row needs ${head.length} cells, like its header`);
    if (rows[0] && !rows[0].cells[0]) errors.push(`${where}: the first row after the header can't start empty (an empty first cell continues the row above)`);
    for (const row of rows) if (!unitIds.has(row.unit)) errors.push(`${where}: a row comes with "${row.unit}", which isn't a unit`);
    for (const tag of sh.tags) if (!rows.some((row) => row.cells.includes(tag))) warnings.push(`${where}: the tag "${tag}" isn't in the table`);
    if (!sh.checked) warnings.push(`${where} isn't checked against any source yet (checked:)`);
    citations(sh.checked ?? '').forEach((c) => cited.add(c));
  }
  for (const c of cited) if (!cur.sources[c]) errors.push(`${file}  {${c}} is cited but has no source`);
  for (const k of Object.keys(cur.sources)) if (!cited.has(k)) warnings.push(`${file}  source "${k}" isn't cited`);
  for (const t of Object.keys(cur.terms)) if (!used.has(t)) warnings.push(`${file}  term "${t}" isn't linked from any unit`);
  for (const text of texts) {
    if (!cur.topics.some((t) => t.id === text.topic)) errors.push(`${text.source}  topic "${text.topic}" isn't in curriculum.txt`);
  }
  for (const t of cur.topics) {
    if (!texts.some((x) => x.topic === t.id)) warnings.push(`${file}  topic "${t.id}" has no readings`);
  }
}

// ---------- Vocabulary lists ----------
const vocabListed = new Set<string>();
{
  const file = 'vocabulary.txt';
  const voc = parseVocabulary(language.content.vocabulary);
  const cur = parseCurriculum(language.content.curriculum);
  for (const e of voc.errors) errors.push(`${file}:${e.line}  ${e.message}`);
  for (const c of citations(voc.intro)) if (!cur.sources[c]) errors.push(`${file}  {${c}} is cited but has no source in curriculum.txt`);
  const ids = new Set<string>();
  for (const fn of voc.functions) {
    if (ids.has(fn.id)) errors.push(`${file}  function "${fn.id}" appears twice`);
    ids.add(fn.id);
    if (!fn.title || !fn.words.length) errors.push(`${file}  function "${fn.id}" needs a title and words`);
    for (const w of fn.words) {
      if (!lexicon[w]) errors.push(`${file}  "${w}" (function ${fn.id}) isn't in lexicon.txt`);
      vocabListed.add(w);
    }
  }
  for (const [topic, words] of Object.entries(voc.topicExtras)) {
    if (!cur.topics.some((t) => t.id === topic)) errors.push(`${file}  topic "${topic}" isn't in curriculum.txt`);
    for (const w of words) {
      if (!lexicon[w]) errors.push(`${file}  "${w}" (topic ${topic}) isn't in lexicon.txt`);
      vocabListed.add(w);
    }
  }
}

for (const term of Object.keys(lexicon)) {
  if (!used.has(term) && !lemmas.has(term) && !vocabListed.has(term)) warnings.push(`lexicon.txt  "${term}" isn't used by any reading or vocabulary list`);
}

// ---------- Stress marks ----------
// Every word of more than one syllable in a reading should have a stress, so
// the marks don't stop halfway through a text. Elsewhere, misses are expected
// (Proofread's deliberate mistakes, endings like -ювати), so they're counted.
if (language.stress) {
  const file = 'stress.txt';
  const { vowels, marks } = language.stress;
  for (const e of parseStress(contentFile(file)).errors) errors.push(`${file}:${e.line}  ${e.message}`);
  const syllables = new RegExp(`[${vowels}]`, 'gu');
  const unmarked = (text: string) =>
    tokenize(text)
      .filter((t) => t.kind === 'word' && (lower(t.text).match(syllables)?.length ?? 0) > 1 && !marks.has(stressKey(t.text)))
      .map((t) => stressKey(t.text));
  for (const t of texts) {
    const missing = [...new Set(readingStrings(t).flatMap(unmarked))];
    if (missing.length) warnings.push(`${file}  no stress for ${missing.length} word(s) in "${t.id}": ${missing.join(', ')}`);
  }
  // Unit pages: the examples are all in the language; everything else is English with it *marked*.
  const marked = (english: string) => mixedParts(english).filter((_, i) => i % 2);
  const elsewhere = new Set(
    parseCurriculum(language.content.curriculum).units.flatMap((u) => [
      ...u.examples.flatMap((e) => unmarked(e.text.replaceAll('==', ''))),
      ...[u.title, u.about, u.can ?? '', ...u.intro, ...u.rules, ...u.table.flat()]
        .concat(u.notes.flatMap((n) => [n.title, n.body]), [...u.exceptions, ...u.later].map((p) => p.text))
        .flatMap(marked)
        .flatMap(unmarked),
    ]),
  );
  if (elsewhere.size) warnings.push(`${file}  ${elsewhere.size} word(s) on unit pages have no stress: ${[...elsewhere].join(', ')}`);
  const onSheets = new Set(
    parseCurriculum(language.content.curriculum).sheets.flatMap((sh) => [sh.about, ...sh.head, ...sh.rows.flatMap((r) => r.cells), ...sh.notes.flatMap((n) => [n.title, n.body])].flatMap(marked).flatMap(unmarked)),
  );
  if (onSheets.size) warnings.push(`${file}  ${onSheets.size} word(s) on cheat sheets have no stress: ${[...onSheets].join(', ')}`);
}

console.log('');
for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`error    ${e}`);
console.log(`\n${language.name}: ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);

