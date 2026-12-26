// Generated from server/check.ts by npm run build:api. Don't edit this file.

// server/check.ts
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// src/content/exercisesParse.ts
function lines(source) {
  return source.split("\n").map((text, i) => ({ text: text.trim(), n: i + 1 })).filter((l) => !l.text.startsWith("#") || l.text.startsWith("## "));
}
function parsePrompts(source, file = "exercises/prompts.txt") {
  const topics = [];
  const addons = [];
  const errors = [];
  let current = null;
  for (const { text, n } of lines(source)) {
    if (!text) continue;
    const head = /^## (topic|addon) ([a-z-]+)$/.exec(text);
    if (head) {
      if (head[1] === "topic") {
        const v = { id: head[2], title: "", about: "", prompts: [] };
        topics.push(v);
        current = { kind: "topic", v };
      } else {
        const v = { id: head[2], title: "", about: "", twist: "" };
        addons.push(v);
        current = { kind: "addon", v };
      }
      continue;
    }
    if (!current) {
      errors.push({ file, line: n, message: `Text before the first "## topic" or "## addon": ${text}` });
      continue;
    }
    if (text.startsWith("- ") && current.kind === "topic") {
      current.v.prompts.push(text.slice(2).trim());
      continue;
    }
    const field = /^(title|about|twist):\s*(.*)$/.exec(text);
    if (field && !(field[1] === "twist" && current.kind === "topic")) {
      current.v[field[1]] = field[2];
      continue;
    }
    errors.push({ file, line: n, message: `Can't read "${text}"` });
  }
  for (const t of topics) {
    if (!t.title) errors.push({ file, line: 0, message: `Topic "${t.id}" has no title` });
    if (t.prompts.length < 5) errors.push({ file, line: 0, message: `Topic "${t.id}" needs at least 5 prompts` });
  }
  for (const a of addons) {
    if (!a.title || !a.twist) errors.push({ file, line: 0, message: `Add-on "${a.id}" needs a title and a twist` });
  }
  return { topics, addons, errors };
}
function parseUnitChecks(source, file = "exercises/unit-checks.txt") {
  const items = [];
  const errors = [];
  let unit = "";
  let item = null;
  const count = /* @__PURE__ */ new Map();
  const finish = (n) => {
    if (!item) return;
    const where = { file, line: n };
    if (!item.point) errors.push({ ...where, message: `${item.part}: add a point: line` });
    if (item.part === "fill" && item.text.split("___").length !== 2) errors.push({ ...where, message: "A fill sentence needs exactly one ___" });
    if (item.part !== "write" && !item.answers.length) errors.push({ ...where, message: `${item.part}: add an answer: / fix: line` });
    if (item.part === "write" && !item.form) errors.push({ ...where, message: "write: add a form: line (what the sentence has to use)" });
    if (item.part === "proofread" && !item.area) errors.push({ ...where, message: "proofread: add an area: line" });
    items.push(item);
    item = null;
  };
  let last = 0;
  for (const { text, n } of lines(source)) {
    last = n;
    if (!text) {
      finish(n);
      continue;
    }
    const head = /^## unit ([a-z0-9-]+)$/.exec(text);
    if (head) {
      finish(n);
      unit = head[1];
      continue;
    }
    const start = /^(fill|proofread|write):\s*(.+)$/.exec(text);
    if (start && !item) {
      if (!unit) errors.push({ file, line: n, message: 'Questions go under a "## unit <id>" heading' });
      const part = start[1];
      const k = `${unit}:${part}`;
      count.set(k, (count.get(k) ?? 0) + 1);
      item = { id: `${k}:${count.get(k)}`, unit, part, text: start[2], answers: [], point: "" };
      continue;
    }
    const field = /^(answer|fix|en|form|point|note|area|step):\s*(.*)$/.exec(text);
    if (!item || !field) {
      errors.push({ file, line: n, message: `Can't read "${text}"` });
      continue;
    }
    const [, key, value] = field;
    if (key === "answer" || key === "fix") item.answers.push(...value.split("|").map((v) => v.trim()).filter(Boolean));
    else if (key === "step") {
      if (value !== "1" && value !== "2" && value !== "3") errors.push({ file, line: n, message: "step: is 1, 2 or 3" });
      else item.step = Number(value);
    } else item[key] = value;
  }
  finish(last);
  return { items, errors };
}

// src/content/parse.ts
function blocks(lines2) {
  const out = [];
  let current = null;
  for (const { n, text } of lines2) {
    if (!text.trim()) {
      current = null;
      continue;
    }
    if (!current) {
      current = { line: n, lines: [] };
      out.push(current);
    }
    current.lines.push(text.trim());
  }
  return out;
}
function paragraph(block, id, file, errors) {
  const q = block.lines.findIndex((l) => /^Q:/.test(l));
  const body = q < 0 ? block.lines : block.lines.slice(0, q);
  const es = body.filter((l) => !l.startsWith(">")).join(" ");
  const en = body.filter((l) => l.startsWith(">")).map((l) => l.slice(1).trim()).join(" ");
  if (!es) errors.push({ file, line: block.line, message: "Paragraph has a translation but no text" });
  if (!en) errors.push({ file, line: block.line, message: 'Paragraph has no "> " translation' });
  const para = { text: es, en };
  if (q >= 0) {
    const question = readingQuestion(block.lines.slice(q), id, file, block.line, errors);
    if (question) para.question = question;
  }
  return para;
}
function readingQuestion(lines2, id, file, line, errors) {
  const part = (tag) => {
    const i = lines2.findIndex((l) => l.startsWith(`${tag}:`));
    if (i < 0) return null;
    const next = lines2[i + 1];
    if (!next?.startsWith(">")) errors.push({ file, line, message: `${tag}: line has no "> " translation after it` });
    return { text: lines2[i].slice(2).trim(), en: next?.startsWith(">") ? next.slice(1).trim() : "" };
  };
  const question = part("Q");
  const answer = part("A");
  if (!question || !answer) {
    errors.push({ file, line, message: "A paragraph question needs a Q: line and an A: line" });
    return null;
  }
  const acceptLine = lines2.find((l) => /^accept:/i.test(l));
  const accept = acceptLine ? acceptLine.slice(acceptLine.indexOf(":") + 1).split("|").map((s) => s.trim()).filter(Boolean) : [];
  for (const l of lines2) {
    if (!/^(Q:|A:|>|accept:)/i.test(l)) errors.push({ file, line, message: `Can't read "${l}" in the question` });
  }
  return { id, question, answer, accept };
}
var SECTIONS = { historia: "story", retelling: "retelling" };
function parseStory(raw, file) {
  const errors = [];
  const all = raw.split(/\r?\n/).map((text, i) => ({ n: i + 1, text }));
  const meta = {};
  let start = 0;
  if (all[0]?.text.trim() === "---") {
    const end = all.findIndex((l, i) => i > 0 && l.text.trim() === "---");
    if (end < 0) {
      errors.push({ file, line: 1, message: "Front matter starts with --- but never ends" });
      return { story: null, errors };
    }
    for (const { n, text } of all.slice(1, end)) {
      const m = /^(\w+)\s*:\s*(.*)$/.exec(text.trim());
      if (m) meta[m[1]] = m[2].trim();
      else if (text.trim()) errors.push({ file, line: n, message: `Can't read front matter line "${text}"` });
    }
    start = end + 1;
  }
  for (const key of ["id", "title", "titleEn", "level", "topic", "summary", "narrator"]) {
    if (!meta[key]) errors.push({ file, line: 1, message: `Front matter is missing "${key}"` });
  }
  const sections = {};
  let current = null;
  for (const l of all.slice(start)) {
    const t = l.text.trim();
    const heading = /^##\s+(.+)$/.exec(t);
    if (heading) {
      const name = heading[1].trim().toLowerCase();
      if (name === "preguntas") {
        errors.push({ file, line: l.n, message: "There is no Preguntas section any more: put a Q:/A: question under each paragraph." });
        current = null;
      } else if (!(name in SECTIONS)) {
        errors.push({ file, line: l.n, message: `Unknown section "${heading[1]}". Use Historia or Retelling.` });
        current = null;
      } else {
        current = SECTIONS[name];
        sections[current] = [];
      }
      continue;
    }
    if (t.startsWith("#")) continue;
    if (current) sections[current].push(l);
    else if (t) errors.push({ file, line: l.n, message: "Text outside any ## section" });
  }
  for (const s of Object.values(SECTIONS)) {
    if (!sections[s]) errors.push({ file, line: 0, message: `Missing section for ${s}` });
  }
  const story = blocks(sections.story ?? []).map((b, i) => paragraph(b, `story-${i}`, file, errors));
  const retold = blocks(sections.retelling ?? []).map((b, i) => paragraph(b, `retell-${i}`, file, errors));
  let example;
  if (meta.example) {
    const [a, b] = meta.example.split("=>").map((s) => s.trim());
    if (a && b) example = [a, b];
    else errors.push({ file, line: 1, message: 'example should look like "Luc\xEDa va => voy"' });
  }
  return {
    story: {
      id: meta.id ?? "",
      source: file,
      title: meta.title ?? "",
      titleEn: meta.titleEn ?? "",
      level: meta.level ?? "",
      topic: meta.topic ?? "",
      summaryEn: meta.summary ?? "",
      story,
      retelling: { narrator: meta.narrator ?? "", example, paragraphs: retold }
    },
    errors
  };
}

// src/lib/markup.ts
var BRACKET = /\[([^\]:]+)(?::([\w-]+))?\]/g;
function plainText(text) {
  return text.replace(BRACKET, "$1");
}

// src/lib/mixed.ts
function plain(text) {
  return text.replace(/\*([^*]+)\*/g, "$1");
}

// src/languages/es/ai.ts
var ai = {
  reading: ({ level, narrator }) => `You check answers written by learners of Castilian Spanish (Spain), level ${level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Spanish is grammatical. Be strict about those and nothing else.

Never report, correct or mention:
- capital letters (a sentence starting in lowercase is fine), punctuation, missing \xBF or \xA1, or a missing final full stop;
- Castilian usage, informal but correct Spanish, or style you would phrase differently;
- an answer being shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${narrator} asks about themself, so the learner should answer to them with t\xFA (te, tu, verbs ending in -s). Answering about them with \xE9l/ella is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Spanish. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun ("el piscina", "a el piscina", "un casa", "contento" for a woman). For gender, end the tip with a rule of thumb when it helps: most nouns ending in -a are feminine and most ending in -o are masculine; if the noun is an exception (el d\xEDa, el problema, el mapa, la mano, la foto), say so instead.
- "number": singular/plural mismatch. "agreement": other mismatches between words that go together.
- "person": the verb's person is wrong. "tense": the tense or mood is wrong. "ser/estar": ser where estar is needed, or the other way round.
- "preposition": a wrong, missing or extra preposition (a, en, de, con, por, para\u2026), including the one a verb takes: "pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sue\xF1o de" for "sue\xF1o con". Use it rather than "word choice" or "missing word" when the word involved is a preposition. Not for "a el" \u2192 "al" (that's gender or spelling).
- "word choice": a real word used with the wrong meaning. "word order", "missing word": as named.
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${level}.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use \xAB\xBB or quotation marks for Spanish.

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${level}. It must be clearly different from both the learner's answer and the model answer (not the same sentence with small changes), one short clause, no semicolons. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`,
  translation: ({ topic, addon }) => `You check a translation into Castilian Spanish (Spain). A learner of Spanish wrote a sentence about their own life in English, then translated it. You check whether the Spanish says what the English says, and whether it is grammatical. Be strict about those and nothing else.
${topic ? `
This set practices ${plain(topic.title)}: ${topic.about} Look closely at that, but report every real mistake.` : ""}${addon ? `
It also practices ${plain(addon.title)}: ${addon.about}` : ""}

Never report, correct or mention: capital letters, punctuation, missing \xBF or \xA1, or a missing final full stop; Castilian usage, informal but correct Spanish, or style you would phrase differently. The English may be informal or slightly ungrammatical; translate its intended meaning and never correct the English.

meaning:
- "correct": the Spanish says what the English means, even if it's not word for word.
- "partly": most of it, but part of the meaning is missing, changed or unclear.
- "incorrect": it says something different, or can't be understood.

issues: only real mistakes in the Spanish. Categories:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun. End the tip with the -a/-o rule of thumb when it helps, or name the exception (el d\xEDa, el problema, la mano).
- "number", "agreement", "person", "tense" (tense or mood, including si + imperfect subjunctive), "ser/estar", "word choice" (a real word with the wrong meaning, or an English word or false friend), "word order", "missing word".
- "preposition": a wrong, missing or extra preposition, including the one a verb takes ("pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sue\xF1o de" for "sue\xF1o con"). Use it rather than "word choice" or "missing word" when the word involved is a preposition.
- "meaning": a part of the English that the Spanish leaves out or changes. Use it only when the grammar is fine but the meaning isn't.
For each issue, "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, in plain English, at most 20 words.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use \xAB\xBB or quotation marks for Spanish.

corrected: the learner's Spanish with the smallest fixes for the issues, keeping their words. Empty when there are no issues.
alternative: a natural Castilian translation of the English, clearly different from the learner's and from corrected. Empty if the learner's is already the most natural way.
comment: at most 20 words of English to the learner as "you": what they did well or the main thing to fix. Specific, never just "Great job".

The learner gets a second try at wrong translations, guided only by hints, so the hints must make them think, never hand them the answer:
- hint (each issue): at most 25 words of English that point at the problem without giving the fix. Never write the right word, form or ending, and never write "use \u2026" followed by the answer. Name what's wrong and what to think about. For a tense issue, say which tense they used and roughly what it means in English ("*iba* is the *imperfecto*, roughly 'was going' or 'used to go'"), and why that doesn't fit; the tense they need is shown separately. For gender: which noun to check, and how to tell its gender. For ser/estar: what kind of thing is being said (a location, a state, a characteristic).
- tense (each issue): for a tense issue, the tense the sentence needs; otherwise "". 
- verb (each issue): for a tense issue, the infinitive of the verb that needs to change (estar, ir\u2026); otherwise "".
- forms (each issue): for a tense issue, that verb in that tense for yo, t\xFA, \xE9l/ella, nosotros, vosotros, ellos/ellas (Castilian, vosotros included); otherwise leave every person "".
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "definite article + noun + adjective + verb + preposition + place", or "for where something is: estar + en + place". Empty if the structure isn't the problem.`,
  writingPrompts: (topic) => `You write short writing prompts, in English, for an adult learning Spanish. The learner answers each prompt with one sentence about their own life in English, then translates it into Spanish. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life, and is different from the examples and from every prompt in the avoid list.`,
  keywords: `A learner of Castilian Spanish wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence (a phrasal verb like "set up" or "pick up" counts as one word)
- lemma: the Spanish dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), the singular for nouns without an article, the masculine singular for adjectives. Castilian usage (m\xF3vil, ordenador, coche).
- pos: noun, verb, adjective or adverb
- gloss: its English meaning in this sentence, at most 5 words ("to go", "mountain", "messy")
Return one list per sentence, in order.`,
  sentences: `You check sentences a learner of Castilian Spanish (Spain) wrote in a grammar check. Each one answers a prompt and must use a given form. Be strict about that form and about real mistakes, and nothing else.

Never report, correct or mention: capital letters, punctuation, missing \xBF or \xA1, or a missing final full stop; Castilian usage, informal but correct Spanish, or style you would phrase differently. A short or simple sentence is fine.

For each sentence:
- onPrompt: true if it answers the prompt in some way, even loosely.
- usesForm: true only if it uses the required form at least once, correctly formed and correctly used. A different tense or structure, or the form spelled wrong, is false.
- issues: every real mistake in the Spanish, with categories:
  "spelling" (letters inside a word), "accent" (only a written accent), "gender", "number", "agreement", "person", "tense", "ser/estar", "preposition", "word choice", "word order", "missing word", "meaning", "other".
  "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, at most 20 words of English, with Spanish words between single asterisks like *estar*.
  onFocus: true if the mistake is in what the required form is about (the verb in a tense unit, the article in a gender unit, the preposition in a prepositions unit); false for a slip in some other word.
- corrected: the sentence with the smallest fixes; empty if there are no issues.
- comment: at most 20 words of English to the learner as "you", about how they used the form. Spanish between single asterisks.
Return one result per sentence, in order.`
};

// src/languages/es/spelling.ts
var FRONT_VOWEL = "(?=[ei\xE9\xED])";
var VOWEL = "(?=[aeiou\xE1\xE9\xED\xF3\xFA])";
var SPELLING_CONFUSIONS = [
  {
    id: "b-for-v",
    label: "b / v",
    explain: "B and V sound the same in Spanish. This word is spelled with V.",
    site: /v/g,
    replaceWith: "b"
  },
  {
    id: "v-for-b",
    label: "b / v",
    explain: "B and V sound the same in Spanish. This word is spelled with B.",
    site: /b/g,
    replaceWith: "v"
  },
  {
    id: "y-for-ll",
    label: "ll / y",
    explain: "LL and Y sound the same in most of the Spanish-speaking world. This word is spelled with LL.",
    site: /ll/g,
    replaceWith: "y"
  },
  {
    id: "ll-for-y",
    label: "ll / y",
    explain: "LL and Y sound the same in most of the Spanish-speaking world. This word is spelled with Y.",
    site: new RegExp(`y${VOWEL}`, "g"),
    replaceWith: "ll"
  },
  {
    // English often doubles L after a vowel for the same sound (last / ballast),
    // so English speakers write "abuello" or "pastell". Only flag L after a
    // vowel, before another vowel or at the end of the word: the places
    // English would double it. Word-initial L or L next to a consonant
    // (plaza, alto) isn't this mistake.
    id: "ll-for-l",
    label: "l / ll",
    explain: "Unlike English (last, ballast), Spanish doesn't double L for the L sound. LL is a different sound, so this word has a single L.",
    site: /(?<=[aeiouáéíóúü])l(?![l])(?=[aeiouáéíóú]|$)/g,
    replaceWith: "ll"
  },
  {
    id: "z-for-c",
    label: "c / z",
    explain: "Before E and I, Spanish writes the sound with C, not Z.",
    site: new RegExp(`c${FRONT_VOWEL}`, "g"),
    replaceWith: "z"
  },
  {
    // H is silent, so learners drop it (arto for harto, ablar for hablar).
    // Not the H of CH, which is a sound of its own.
    id: "missing-h",
    label: "h",
    explain: "H is silent in Spanish, but it's still written. This word has an H.",
    site: /(?<!c)h/g,
    replaceWith: ""
  },
  {
    // …or add one where there's none (hera for era). Only at the start of a word.
    id: "extra-h",
    label: "h",
    explain: "H is silent in Spanish, so it\u2019s easy to add one by mistake. This word has no H.",
    site: /(?<=^|\s)(?=[aeiouáéíóú])/g,
    replaceWith: "h"
  },
  {
    id: "missing-dieresis",
    label: "\xFC",
    explain: "This word needs \xFC so the U is pronounced between G and E or I (as in ping\xFCino).",
    site: /ü/g,
    replaceWith: "u"
  },
  {
    id: "extra-dieresis",
    label: "\xFC",
    explain: "The U here is silent, so it takes no \xFC.",
    site: new RegExp(`(?<=g)u${FRONT_VOWEL}`, "g"),
    replaceWith: "\xFC"
  }
];

// src/languages/es/rules.ts
var HINT_TENSES = {
  present: { native: "presente", en: "present", roughly: "I do, I\u2019m doing" },
  preterite: { native: "pret\xE9rito indefinido", en: "preterite", roughly: "I did (a finished action, at a point in time)" },
  imperfect: { native: "pret\xE9rito imperfecto", en: "imperfect", roughly: "I was doing, I used to do" },
  "present perfect": { native: "pret\xE9rito perfecto", en: "present perfect", roughly: "I have done (or I did, today)" },
  pluperfect: { native: "pluscuamperfecto", en: "pluperfect", roughly: "I had done" },
  future: { native: "futuro", en: "future", roughly: "I will do" },
  conditional: { native: "condicional", en: "conditional", roughly: "I would do" },
  "present subjunctive": {
    native: "presente de subjuntivo",
    en: "present subjunctive",
    roughly: "(that) I do: after wishes, doubts, or cuando about the future"
  },
  "imperfect subjunctive": {
    native: "imperfecto de subjuntivo",
    en: "imperfect subjunctive",
    roughly: "(if) I did: after si in hypotheticals"
  },
  imperative: { native: "imperativo", en: "imperative", roughly: "do! (an order or request)" }
};
var PERSONS = ["yo", "t\xFA", "\xE9l/ella", "nosotros", "vosotros", "ellos/ellas"];
var TENSES = [
  "present",
  "present subjunctive",
  "imperfect subjunctive",
  "imperfect",
  "preterite",
  "present perfect",
  "future",
  "conditional",
  "infinitive",
  "gerund",
  "participle"
];
var NOT_FEMININE = ["d\xEDa", "mapa", "problema", "idioma", "sistema", "tema", "planeta", "clima", "programa"];
var NOT_MASCULINE = ["mano", "foto", "moto", "radio"];
var GENDER_PAIRS = [
  ["el", "la"],
  ["un", "una"],
  ["los", "las"],
  ["unos", "unas"]
];
var NUMBER_PAIRS = [
  ["el", "los"],
  ["la", "las"],
  ["un", "unos"],
  ["una", "unas"]
];
var pairIn = (pairs, a, b) => pairs.some(([x, y]) => a === x && b === y || a === y && b === x);
function inflectionSlip(typed, right) {
  if (pairIn(GENDER_PAIRS, typed, right)) return "gender";
  if (pairIn(NUMBER_PAIRS, typed, right)) return "number";
  const split = (w) => {
    const m = /^(.*?)([oa]?)(s?)$/.exec(w);
    return { stem: m[1], vowel: m[2], plural: m[3] };
  };
  const a = split(typed);
  const b = split(right);
  if (a.stem !== b.stem || a.stem.length < 2) return null;
  if (a.vowel !== b.vowel && a.vowel && b.vowel) return "gender";
  if (a.plural !== b.plural && a.vowel === b.vowel) return "number";
  return null;
}
function nounHint(noun) {
  if (!noun) return "";
  const n = noun.replace(/s$/, "");
  if (NOT_FEMININE.includes(n)) return ` *${n}* ends in *-a* but is masculine: one of the exceptions.`;
  if (NOT_MASCULINE.includes(n)) return ` *${n}* ends in *-o* but is feminine: one of the exceptions.`;
  if (n.endsWith("a")) return " Rule of thumb: nouns ending in *-a* are almost always feminine.";
  if (n.endsWith("o")) return " Rule of thumb: nouns ending in *-o* are almost always masculine.";
  return "";
}
var DEFINITE = { m: ["el", "los"], f: ["la", "las"] };
var INDEFINITE = { m: ["un", "unos"], f: ["una", "unas"] };
var gendersOf = (gender) => gender === "m/f" ? ["m", "f"] : [gender];
var rules = {
  code: "es",
  name: "Spanish",
  variety: "Castilian Spanish (Spain)",
  wordJoiners: "",
  grammar: {
    persons: PERSONS,
    // "él", "ella", "usted" all mean él/ella in the lexicon.
    personAliases: { \u00E9l: "\xE9l/ella", ella: "\xE9l/ella", usted: "\xE9l/ella", ellos: "ellos/ellas", ellas: "ellos/ellas", ustedes: "ellos/ellas" },
    tenses: TENSES,
    personless: ["infinitive", "gerund", "participle"],
    hintTenses: HINT_TENSES,
    tenseLabels: {
      preterite: "preterite (indefinido)",
      imperfect: "imperfect (imperfecto)",
      "present perfect": "present perfect (pret\xE9rito perfecto)",
      "present subjunctive": "present subjunctive (subjuntivo)",
      "imperfect subjunctive": "imperfect subjunctive (imperfecto de subjuntivo)"
    }
  },
  issues: {
    // In the order the AI is told about them; each label names it for the learner,
    // and its hint is the general one for a second try (when the AI's is missing or gives the fix away).
    categories: {
      person: { label: "Person (who does it)", hint: "Who is doing the action? Check the verb ending for that person." },
      tense: { label: "Tenses", hint: "Think about when this happens, and whether it\u2019s finished, ongoing or habitual." },
      "ser/estar": { label: "*Ser* and *estar*", hint: "Is this what something is like, or where or how it is right now?" },
      gender: { label: "Gender", hint: "Check the gender of the noun here, and make the article or adjective match it." },
      number: { label: "Singular and plural", hint: "Check singular and plural: do the words that go together match?" },
      agreement: { label: "Agreement", hint: "Check that the words that go together agree in gender and number." },
      spelling: { label: "Spelling", hint: "One word is spelled wrong: read it letter by letter." },
      accent: { label: "Accents", hint: "A word is missing an accent, or has one it shouldn\u2019t." },
      preposition: { label: "Prepositions", hint: "Check the small linking word here: some verbs take their own preposition, different from English." },
      "word choice": { label: "Word choice", hint: "One word doesn\u2019t mean what you want here." },
      "word order": { label: "Word order", hint: "Look at the order of the words." },
      "missing word": { label: "Missing words", hint: "A small word is missing." },
      meaning: { label: "Meaning", hint: "Part of your English sentence is missing or changed in the Spanish." },
      other: { label: "Other", hint: "Read this part again carefully." }
    },
    slips: ["spelling", "accent"]
  },
  // A noun on its own shows its gender with an article: el or un, la or una.
  nouns: {
    genders: ["m", "f", "m/f"],
    markerName: "article",
    // "amiga" (lemma "amigo") is a feminine headword, not a plural.
    isPlural: (word, lemma) => word === `${lemma}s` || word === `${lemma}es`,
    markers: ["el", "la", "los", "las", "un", "una", "unos", "unas"],
    fitting: (gender, plural) => gendersOf(gender).flatMap((g) => [DEFINITE[g][plural ? 1 : 0], INDEFINITE[g][plural ? 1 : 0]]),
    shown: (gender, plural) => gendersOf(gender).map((g) => DEFINITE[g][plural ? 1 : 0]).join("/"),
    genderName: (gender) => gender === "m" ? "masculine" : "feminine",
    hint: nounHint,
    slip: inflectionSlip,
    genderWords: ["el", "la", "los", "las", "un", "una", "unos", "unas", "al", "del", "lo"],
    explainsGender: /-a\b|-o\b|rule of thumb|exception/i
  },
  spelling: {
    confusions: SPELLING_CONFUSIONS,
    // Every mark counts as an accent slip (á, ñ, ü), but the spelling check keeps ü,
    // so a missing or extra ü is named as a spelling confusion of its own.
    accentMarks: new RegExp("\\p{Diacritic}", "gu"),
    keepMarks: "\xFC"
  },
  ai
};

// src/languages/rules.ts
var LANGUAGE_RULES = [rules];
var DEFAULT_LANGUAGE = "es";
function rulesFor(code) {
  return LANGUAGE_RULES.find((r) => r.code === code) ?? LANGUAGE_RULES.find((r) => r.code === DEFAULT_LANGUAGE);
}

// server/check.ts
var MODEL = "claude-haiku-5-5";
var MAX_ANSWER = 200;
var contentPath = (rules2, ...path) => join(process.cwd(), "src/languages", rules2.code, "content", ...path);
function cached(load) {
  const byLanguage = /* @__PURE__ */ new Map();
  return (rules2) => {
    if (!byLanguage.has(rules2.code)) byLanguage.set(rules2.code, load(rules2));
    return byLanguage.get(rules2.code);
  };
}
var loadStories = cached((rules2) => {
  const stories = /* @__PURE__ */ new Map();
  for (const file of readdirSync(contentPath(rules2, "texts")).filter((f) => f.endsWith(".txt"))) {
    const { story } = parseStory(readFileSync(contentPath(rules2, "texts", file), "utf8"), `texts/${file}`);
    if (story) stories.set(story.id, story);
  }
  return stories;
});
var loadWriting = cached((rules2) => parsePrompts(readFileSync(contentPath(rules2, "exercises", "prompts.txt"), "utf8")));
var loadUnitChecks = cached(
  (rules2) => parseUnitChecks(readFileSync(contentPath(rules2, "exercises", "unit-checks.txt"), "utf8")).items
);
function itemsFor(story, answers) {
  const parts = [
    ["story", story.story],
    ["retelling", story.retelling.paragraphs]
  ];
  return parts.flatMap(
    ([part, paragraphs]) => paragraphs.flatMap((p) => {
      const q = p.question;
      const answer = q && answers[q.id]?.trim().slice(0, MAX_ANSWER);
      if (!q || !answer) return [];
      return [{ id: q.id, part, paragraph: plainText(p.text), question: q.question.text, model: q.answer.text, answer }];
    })
  );
}
function userPrompt(items) {
  return items.map(
    (i) => `<item id="${i.id}" part="${i.part}">
<paragraph>${i.paragraph}</paragraph>
<question>${i.question}</question>
<model_answer>${i.model}</model_answer>
<learner_answer>${i.answer.replace(/</g, "\u2039")}</learner_answer>
</item>`
  ).join("\n");
}
var categoryEnum = (rules2) => ({ type: "string", enum: Object.keys(rules2.issues.categories) });
var readingTool = (rules2) => ({
  name: "report_checks",
  description: "Report the check of every learner answer.",
  input_schema: {
    type: "object",
    properties: {
      checks: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            meaning: { type: "string", enum: ["correct", "partly", "incorrect"] },
            issues: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: categoryEnum(rules2),
                  wrong: { type: "string" },
                  right: { type: "string" },
                  tip: { type: "string" }
                },
                required: ["category", "wrong", "right", "tip"]
              }
            },
            corrected: { type: "string" },
            alternative: { type: "string" },
            comment: { type: "string" }
          },
          required: ["id", "meaning", "issues", "corrected", "alternative", "comment"]
        }
      }
    },
    required: ["checks"]
  }
});
var CHECK_VERSION = 2;
var bare = (s, rules2) => s.toLocaleLowerCase(rules2.code).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
function genderOnly(wrong, right, rules2) {
  const w = bare(wrong, rules2).split(" ");
  const r = bare(right, rules2).split(" ");
  const diff = (a, b) => a.filter((x) => !b.includes(x));
  const changed = [...diff(w, r), ...diff(r, w)];
  return changed.length > 0 && changed.every((x) => rules2.nouns.genderWords.includes(x));
}
function cleanChecks(raw, items, rules2, options = {}) {
  const list = raw?.checks ?? [];
  const bareText = (s) => bare(s, rules2);
  const out = {};
  for (const c of list) {
    const item = items.find((i) => i.id === c.id);
    if (!item || !["correct", "partly", "incorrect"].includes(c.meaning)) continue;
    const issues = (c.issues ?? []).filter((i) => Object.hasOwn(rules2.issues.categories, i.category) && (options.keepMeaning || i.category !== "meaning")).filter((i) => bareText(i.wrong) !== bareText(i.right)).map((i) => {
      const category = i.category === "spelling" && genderOnly(i.wrong, i.right, rules2) ? "gender" : i.category;
      const noun = bareText(i.right).split(" ").pop();
      const tip = category === "gender" && !rules2.nouns.explainsGender.test(i.tip) ? `${i.tip.trim()}${rules2.nouns.hint(noun)}` : i.tip;
      return { category, wrong: i.wrong, right: i.right, tip: tip.slice(0, 260) };
    }).slice(0, 4);
    const corrected = issues.length && c.corrected && bareText(c.corrected) !== bareText(item.answer) ? c.corrected : void 0;
    const alternative = (c.meaning === "correct" || options.keepMeaning) && c.alternative && ![item.answer, item.model, corrected ?? ""].some((s) => bareText(s) === bareText(c.alternative)) ? c.alternative : void 0;
    out[c.id] = {
      meaning: c.meaning,
      issues,
      corrected: corrected?.slice(0, 300),
      alternative: alternative?.slice(0, 200),
      comment: c.comment?.slice(0, 200) || void 0,
      v: CHECK_VERSION
    };
  }
  return out;
}
var json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
async function callClaude(key, system, user, tool, maxTokens) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      tools: [tool],
      tool_choice: { type: "tool", name: tool.name },
      messages: [{ role: "user", content: user }]
    })
  });
  if (!res.ok) {
    console.error("Anthropic API error", res.status, await res.text());
    throw json({ error: "The AI check failed." }, 502);
  }
  const data = await res.json();
  return data.content.find((c) => c.type === "tool_use")?.input;
}
async function POST(request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: "The AI check is not set up (no ANTHROPIC_API_KEY)." }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Send JSON." }, 400);
  }
  const rules2 = rulesFor(body.language);
  try {
    if (body.mode === "translation") return await checkTranslation(key, body, rules2);
    if (body.mode === "prompts") return await writePrompts(key, body, rules2);
    if (body.mode === "keywords") return await findKeywords(key, body, rules2);
    if (body.mode === "sentences") return await checkSentences(key, body, rules2);
    return await checkReading(key, body, rules2);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
}
async function checkReading(key, body, rules2) {
  const story = body.textId ? loadStories(rules2).get(body.textId) : void 0;
  if (!story || typeof body.answers !== "object" || !body.answers) return json({ error: "Unknown text." }, 400);
  const items = itemsFor(story, body.answers);
  if (!items.length) return json({ checks: {} });
  const system = rules2.ai.reading({ level: story.level, narrator: story.retelling.narrator });
  const input = await callClaude(key, system, userPrompt(items), readingTool(rules2), 400 + 250 * items.length);
  return json({ checks: cleanChecks(input, items, rules2) });
}
var translationTool = (rules2) => ({
  name: "report_translation",
  description: "Report the check of the translation.",
  input_schema: {
    type: "object",
    properties: {
      meaning: { type: "string", enum: ["correct", "partly", "incorrect"] },
      issues: {
        type: "array",
        items: {
          type: "object",
          properties: {
            category: categoryEnum(rules2),
            wrong: { type: "string" },
            right: { type: "string" },
            tip: { type: "string" },
            hint: { type: "string" },
            tense: { type: "string", enum: ["", ...Object.keys(rules2.grammar.hintTenses)] },
            verb: { type: "string" },
            forms: {
              type: "object",
              properties: Object.fromEntries(rules2.grammar.persons.map((p) => [p, { type: "string" }])),
              required: [...rules2.grammar.persons]
            }
          },
          required: ["category", "wrong", "right", "tip", "hint", "tense", "verb", "forms"]
        }
      },
      corrected: { type: "string" },
      alternative: { type: "string" },
      comment: { type: "string" },
      pattern: { type: "string" }
    },
    required: ["meaning", "issues", "corrected", "alternative", "comment", "pattern"]
  }
});
function cleanHints(raw, kept, rules2) {
  const { persons, hintTenses } = rules2.grammar;
  const rights = (raw.issues ?? []).map((i) => bare(i.right, rules2)).filter((r) => r.length >= 2);
  const givesAway = (s) => rights.some((r) => ` ${bare(s, rules2)} `.includes(` ${r} `));
  const hints = kept.map((k) => {
    const src = (raw.issues ?? []).find((i) => i.wrong === k.wrong && i.right === k.right);
    if (!src) return {};
    const hint = src.hint && !givesAway(src.hint) ? src.hint.slice(0, 220) : void 0;
    const tense = src.tense && Object.hasOwn(hintTenses, src.tense) ? src.tense : void 0;
    const forms = src.forms && persons.every((p) => typeof src.forms[p] === "string" && src.forms[p].trim()) ? src.forms : void 0;
    const conjugation = tense && src.verb && forms ? { verb: src.verb.trim().toLocaleLowerCase(rules2.code).slice(0, 30), tense, forms } : void 0;
    return { hint, tense, conjugation };
  });
  const pattern = raw.pattern && !givesAway(raw.pattern) ? raw.pattern.slice(0, 200) : void 0;
  return { hints, pattern };
}
async function checkTranslation(key, body, rules2) {
  const english = body.english?.trim().slice(0, 240);
  const translation = body.translation?.trim().slice(0, 300);
  if (!english || !translation) return json({ error: "Send english and translation." }, 400);
  const { topics, addons } = loadWriting(rules2);
  const topic = topics.find((t) => t.id === body.topic);
  const addon = addons.find((a) => a.id === body.addon);
  const tag = rules2.name.toLowerCase();
  const input = await callClaude(
    key,
    rules2.ai.translation({ topic, addon }),
    `<english>${english.replace(/</g, "\u2039")}</english>
<${tag}>${translation.replace(/</g, "\u2039")}</${tag}>`,
    translationTool(rules2),
    900
  );
  const item = { id: "t", part: "story", paragraph: "", question: "", model: "", answer: translation };
  const cleaned = cleanChecks({ checks: input ? [{ ...input, id: "t" }] : [] }, [item], rules2, { keepMeaning: true }).t;
  if (!cleaned) return json({ error: "The AI check failed." }, 502);
  const { hints, pattern } = cleanHints(input, cleaned.issues, rules2);
  return json({
    check: { ...cleaned, issues: cleaned.issues.map((i, k) => ({ ...i, ...hints[k] })), pattern }
  });
}
var PROMPTS_TOOL = {
  name: "write_prompts",
  description: "Return the new writing prompts.",
  input_schema: {
    type: "object",
    properties: { prompts: { type: "array", items: { type: "string" } } },
    required: ["prompts"]
  }
};
async function writePrompts(key, body, rules2) {
  const topic = loadWriting(rules2).topics.find((t) => t.id === body.topic);
  if (!topic) return json({ error: "Unknown topic." }, 400);
  const count = Math.min(Math.max(body.count ?? 5, 1), 5);
  const avoid = (body.avoid ?? []).slice(0, 60).map((s) => String(s).slice(0, 160));
  const input = await callClaude(
    key,
    rules2.ai.writingPrompts(topic),
    `Examples:
${topic.prompts.map((p) => `- ${p}`).join("\n")}

Avoid:
${avoid.map((p) => `- ${p}`).join("\n") || "(none)"}

Write ${count} new prompts.`,
    PROMPTS_TOOL,
    600
  );
  const prompts = (Array.isArray(input?.prompts) ? input.prompts : []).filter((p) => typeof p === "string" && /^Write about /.test(p) && p.length <= 140).filter((p) => !avoid.includes(p) && !topic.prompts.includes(p)).slice(0, count);
  return json({ prompts });
}
var keywordsTool = (rules2) => ({
  name: "report_keywords",
  description: `Report the key words of each sentence with their ${rules2.name} dictionary form.`,
  input_schema: {
    type: "object",
    properties: {
      sentences: {
        type: "array",
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string" },
              lemma: { type: "string" },
              pos: { type: "string", enum: ["noun", "verb", "adjective", "adverb"] },
              gloss: { type: "string" }
            },
            required: ["text", "lemma", "pos", "gloss"]
          }
        }
      }
    },
    required: ["sentences"]
  }
});
async function findKeywords(key, body, rules2) {
  const sentences = (body.sentences ?? []).slice(0, 5).map((s) => String(s).trim().slice(0, 240));
  if (!sentences.length || sentences.some((s) => !s)) return json({ error: "Send sentences." }, 400);
  const input = await callClaude(
    key,
    rules2.ai.keywords,
    sentences.map((s, i) => `<sentence n="${i + 1}">${s.replace(/</g, "\u2039")}</sentence>`).join("\n"),
    keywordsTool(rules2),
    250 + 220 * sentences.length
  );
  const keywords = sentences.map(
    (s, i) => (input?.sentences?.[i] ?? []).filter((k) => k && typeof k.text === "string" && typeof k.lemma === "string" && k.lemma.trim()).filter((k) => s.toLocaleLowerCase("en").includes(k.text.toLocaleLowerCase("en").trim())).filter((k) => ["noun", "verb", "adjective", "adverb"].includes(k.pos)).slice(0, 8).map((k) => ({
      text: k.text.trim().slice(0, 40),
      lemma: k.lemma.trim().toLocaleLowerCase(rules2.code).slice(0, 40),
      pos: k.pos,
      gloss: String(k.gloss ?? "").slice(0, 60)
    }))
  );
  return json({ keywords });
}
var sentencesTool = (rules2) => ({
  name: "report_sentences",
  description: "Report the check of each sentence.",
  input_schema: {
    type: "object",
    properties: {
      sentences: {
        type: "array",
        items: {
          type: "object",
          properties: {
            onPrompt: { type: "boolean" },
            usesForm: { type: "boolean" },
            issues: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: categoryEnum(rules2),
                  wrong: { type: "string" },
                  right: { type: "string" },
                  tip: { type: "string" },
                  onFocus: { type: "boolean" }
                },
                required: ["category", "wrong", "right", "tip", "onFocus"]
              }
            },
            corrected: { type: "string" },
            comment: { type: "string" }
          },
          required: ["onPrompt", "usesForm", "issues", "corrected", "comment"]
        }
      }
    },
    required: ["sentences"]
  }
});
async function checkSentences(key, body, rules2) {
  const all = loadUnitChecks(rules2);
  const items = (body.items ?? []).slice(0, 8).map((i) => ({ item: all.find((x) => x.id === i.id && x.part === "write"), sentence: String(i.sentence ?? "").trim().slice(0, 300) })).filter((i) => !!i.item && !!i.sentence);
  if (!items.length) return json({ checks: [] });
  const input = await callClaude(
    key,
    rules2.ai.sentences,
    items.map(
      (i, n) => `<item n="${n + 1}"><prompt>${i.item.text}</prompt><form>${i.item.form}</form><sentence>${i.sentence.replace(/</g, "\u2039")}</sentence></item>`
    ).join("\n"),
    sentencesTool(rules2),
    300 + 300 * items.length
  );
  const results = Array.isArray(input?.sentences) ? input.sentences : [];
  const checks = items.map((i, n) => {
    const r = results[n] ?? {};
    const issues = (Array.isArray(r.issues) ? r.issues : []).filter((x) => !!x && typeof x === "object").filter((x) => Object.hasOwn(rules2.issues.categories, String(x.category))).slice(0, 6).map((x) => ({
      category: String(x.category),
      wrong: String(x.wrong ?? "").slice(0, 80),
      right: String(x.right ?? "").slice(0, 80),
      tip: String(x.tip ?? "").slice(0, 200),
      onFocus: x.onFocus === true
    }));
    return {
      id: body.items.find((b) => b.id === i.item.id).id,
      onPrompt: r.onPrompt !== false,
      usesForm: r.usesForm === true,
      issues,
      corrected: String(r.corrected ?? "").slice(0, 300),
      comment: String(r.comment ?? "").slice(0, 200)
    };
  });
  return json({ checks });
}
export {
  CHECK_VERSION,
  POST,
  cleanChecks,
  cleanHints,
  itemsFor,
  userPrompt
};
