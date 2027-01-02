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
    if (tag === "Q" && !next?.startsWith(">")) errors.push({ file, line, message: 'Q: line has no "> " translation after it' });
    return { text: lines2[i].slice(2).trim(), en: next?.startsWith(">") ? next.slice(1).trim() : "" };
  };
  const field = (name) => {
    const l = lines2.find((x) => x.toLowerCase().startsWith(`${name}:`));
    return l?.slice(l.indexOf(":") + 1).trim();
  };
  const question = part("Q");
  const answer = part("A");
  if (!question || !answer) {
    errors.push({ file, line, message: "A paragraph question needs a Q: line and an A: line" });
    return null;
  }
  const accept = (field("accept") ?? "").split("|").map((s) => s.trim()).filter(Boolean);
  const area = field("area");
  const endings = field("endings");
  if (endings && endings !== "any" && endings !== "case") {
    errors.push({ file, line, message: `endings: is "any" or "case", not "${endings}"` });
  }
  for (const l of lines2) {
    if (!/^(Q:|A:|>|accept:|area:|endings:)/i.test(l)) errors.push({ file, line, message: `Can't read "${l}" in the question` });
  }
  return {
    id,
    question,
    answer,
    accept,
    ...area && { area },
    ...(endings === "any" || endings === "case") && { endings }
  };
}
var SECTIONS = { story: "story", historia: "story", retelling: "retelling" };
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
        errors.push({ file, line: l.n, message: `Unknown section "${heading[1]}". Use Story (or Historia) and Retelling.` });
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
      ...meta.notice && { notice: { title: meta.noticeTitle ?? "A closer look", paragraphs: meta.notice.split(" / ").map((s) => s.trim()) } },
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
- text: the word exactly as written in the sentence. Words that mean one thing together count as one key word, with one lemma: a phrasal verb ("set up", "pick up"), a compound noun ("living room" is *sal\xF3n*, "ice cream", "post office") or a fixed expression ("on foot"). Never split them into their parts.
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
  readingMarks: "",
  grammar: {
    cases: [],
    caseFeatures: [],
    persons: PERSONS,
    // "él", "ella", "usted" all mean él/ella in the lexicon.
    personAliases: { \u00E9l: "\xE9l/ella", ella: "\xE9l/ella", usted: "\xE9l/ella", ellos: "ellos/ellas", ellas: "ellos/ellas", ustedes: "ellos/ellas" },
    tenses: TENSES,
    personless: ["infinitive", "gerund", "participle"],
    agreement: [],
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
    marked: true,
    markerName: "article",
    // "amiga" (lemma "amigo") is a feminine headword, not a plural.
    isPlural: (word, lemma) => word === `${lemma}s` || word === `${lemma}es`,
    markers: ["el", "la", "los", "las", "un", "una", "unos", "unas"],
    fitting: (gender, plural) => gendersOf(gender).flatMap((g) => [DEFINITE[g][plural ? 1 : 0], INDEFINITE[g][plural ? 1 : 0]]),
    shown: (gender, plural) => gendersOf(gender).map((g) => DEFINITE[g][plural ? 1 : 0]).join("/"),
    genderName: (gender) => gendersOf(gender).map((g) => g === "m" ? "masculine" : "feminine").join(" or "),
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

// src/languages/uk/ai.ts
var LEARNER = `Judge standard modern Ukrainian, not Russian. A Russian word or form (a Russianism) is "word choice".

Never report, correct or mention: capital letters, punctuation, stress marks, or a missing final full stop; \u0443/\u0432, \u0456/\u0439 or \u0437/\u0456\u0437/\u0437\u0456 chosen either way; either ending where both are standard (-\u043E\u0432\u0456/-\u0443 in the dative, -\u0430/-\u0443 in the genitive); style you would phrase differently.

This learner mixes up \u0456, \u0438, \u0457 and \u0439 (including their order, as in -\u0438\u0439 / -\u0456\u0439 / -\u0456\u0457) and the soft sign \u044C. File those as "spelling-i" and "spelling-soft", a missing or extra apostrophe as "spelling-apostrophe", and any other misspelling as "spelling". Never call anything a typo: every misspelling counts.`;
var CATEGORIES = `- "gender": a word that goes with a noun has the wrong gender for it (*\u043C\u0456\u0439 \u043A\u043D\u0438\u0433\u0430*, *\u043D\u043E\u0432\u0430 \u043C\u0456\u0441\u0442\u043E*). End the tip with how to tell the noun's gender from its ending when it helps, or say it's an exception (*\u043D\u0456\u0447* is feminine).
- "person": the verb ending is wrong for its subject. "tense": the wrong tense. "aspect": imperfective where perfective is needed, or the other way round. "motion": the wrong verb of motion (*\u0456\u0442\u0438/\u0445\u043E\u0434\u0438\u0442\u0438*, *\u0457\u0445\u0430\u0442\u0438/\u0457\u0437\u0434\u0438\u0442\u0438*).
- "plural": singular where plural is needed, or a wrong plural ending.
- a case by name, when the ending is the wrong case: "locative", "accusative", "genitive", "dative", "instrumental", "vocative".
- "pronoun": the wrong form of a pronoun. "preposition": a wrong, missing or extra preposition, or the right one with the wrong case after it.
- "spelling-i", "spelling-soft", "spelling-apostrophe", "spelling": as above.
- "word choice": a real word with the wrong meaning, a Russianism, or an English word. "word order", "missing word": as named.`;
var UKRAINIAN_IN_ENGLISH = `Ukrainian inside your English: in "tip", "hint" and "comment", put every Ukrainian word or ending between single asterisks, like *\u043C\u043E\u044F*, *\u0443 \u041A\u0438\u0454\u0432\u0456* or *-\u043E\u0432\u0456*, so it can be shown in italics. Don't use \xAB\xBB or quotation marks for Ukrainian. Say "use", not "takes".`;
var ai2 = {
  reading: ({ level, narrator }) => `You check answers written by learners of Ukrainian, level ${level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Ukrainian is grammatical. Be strict about those and nothing else.

${LEARNER} An answer can be shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${narrator} asks about themself, so the learner should answer to them with *\u0442\u0438* (verbs ending in *-\u0435\u0448*, *-\u0438\u0448*, *\u0442\u0432\u0456\u0439*). Answering about them with *\u0432\u0456\u043D/\u0432\u043E\u043D\u0430* is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Ukrainian. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
${CATEGORIES}
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${level}.
${UKRAINIAN_IN_ENGLISH}

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${level}. It must be clearly different from both the learner's answer and the model answer, one short clause. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`,
  translation: ({ topic, addon }) => `You check a translation into Ukrainian by an English-speaking beginner (A1\u2013A2). The learner wrote a sentence about their own life in English, then translated it. You check whether the Ukrainian says what the English says, and whether it is grammatical and correctly spelled. Be strict about those and nothing else.
${topic ? `
This set practices ${plain(topic.title)}: ${topic.about} Look closely at that, but report every real mistake.` : ""}${addon ? `
It also practices ${plain(addon.title)}: ${addon.about}` : ""}

${LEARNER} The English may be informal or slightly ungrammatical; translate its intended meaning and never correct the English.

meaning:
- "correct": the Ukrainian says what the English means, even if it's not word for word.
- "partly": most of it, but part of the meaning is missing, changed or unclear.
- "incorrect": it says something different, or can't be understood.

issues: only real mistakes in the Ukrainian. One issue per mistake. Categories:
${CATEGORIES}
- "meaning": a part of the English that the Ukrainian leaves out or changes. Use it only when the grammar is fine but the meaning isn't.
For each issue, "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, in plain English, at most 20 words.
${UKRAINIAN_IN_ENGLISH}

corrected: the learner's Ukrainian with the smallest fixes for the issues, keeping their words. Empty when there are no issues.
alternative: another natural way to say it in Ukrainian, clearly different from the learner's and from corrected. Empty if there's no real one.
comment: at most 20 words of English to the learner as "you": what they did well or the main thing to fix. Specific, never just "Great job".

The learner gets a second try at wrong translations, guided only by hints, so the hints must make them think, never hand them the answer:
- hint (each issue): at most 25 words of English that point at the problem without giving the fix. Never write the right word, form or ending, and never write "use \u2026" followed by the answer. For a case issue, say what the word is doing in the sentence (where something is, who it's given to); for gender, which noun to check and how to tell its gender; for a tense issue, which tense they used and roughly what it means in English, and why that doesn't fit.
- tense (each issue): for a tense issue, the tense the sentence needs (present, past, future or imperative); otherwise "".
- verb (each issue): for a tense issue, the infinitive of the verb that needs to change; otherwise "".
- forms (each issue): for a tense issue in the present or future, that verb in that tense for \u044F, \u0442\u0438, \u0432\u0456\u043D/\u0432\u043E\u043D\u0430, \u043C\u0438, \u0432\u0438, \u0432\u043E\u043D\u0438; otherwise leave every person "".
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "\u0443/\u0432 + place in the locative", or "subject + verb + object in the accusative". Empty if the structure isn't the problem.`,
  writingPrompts: (topic) => `You write short writing prompts, in English, for an adult beginner (A1\u2013A2) learning Ukrainian. The learner answers each prompt with one short sentence about their own life in English, then translates it into Ukrainian. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life in one simple sentence, and is different from the examples and from every prompt in the avoid list.`,
  keywords: `A beginner learning Ukrainian wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence. Words that mean one thing together count as one key word, with one lemma: a phrasal verb ("set up", "pick up"), a compound noun ("living room" is *\u0432\u0456\u0442\u0430\u043B\u044C\u043D\u044F*, "ice cream", "post office") or a fixed expression ("on foot"). Never split them into their parts.
- lemma: the Ukrainian dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), in the aspect the sentence needs (*\u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u0438* for something read through once, *\u0447\u0438\u0442\u0430\u0442\u0438* for reading as a process or habit); the nominative singular for nouns; the masculine nominative singular for adjectives. Standard modern Ukrainian, never Russian.
- pos: noun, verb, adjective or adverb
- gloss: its English meaning in this sentence, at most 5 words ("to go", "mountain", "messy")
Return one list per sentence, in order.`,
  sentences: `You check sentences a beginner learning Ukrainian wrote in a grammar check. Each one answers a prompt and must use a given form. Be strict about that form and about real mistakes, and nothing else.

${LEARNER} A short or simple sentence is fine.

For each sentence:
- onPrompt: true if it answers the prompt in some way, even loosely.
- usesForm: true only if it uses the required form at least once, correctly formed and correctly used. A different case, tense or structure, or the form spelled wrong, is false.
- issues: every real mistake in the Ukrainian, one per mistake, with categories:
${CATEGORIES}
  - "meaning", "other": as named.
  "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, at most 20 words of English, with Ukrainian words between single asterisks like *\u043C\u043E\u044F*. Say "use", not "takes".
  onFocus: true if the mistake is in what the required form is about (the ending in a case unit, the verb in a tense unit, *\u043C\u0456\u0439/\u043C\u043E\u044F/\u043C\u043E\u0454* or the adjective in the gender unit); false for a slip in some other word.
- corrected: the sentence with the smallest fixes; empty if there are no issues.
- comment: at most 20 words of English to the learner as "you", about how they used the form. Ukrainian between single asterisks.
Return one result per sentence, in order.`
};

// src/languages/uk/rules.ts
var HINT_TENSES2 = {
  present: { native: "\u0442\u0435\u043F\u0435\u0440\u0456\u0448\u043D\u0456\u0439 \u0447\u0430\u0441", en: "present", roughly: "I do, I\u2019m doing" },
  past: { native: "\u043C\u0438\u043D\u0443\u043B\u0438\u0439 \u0447\u0430\u0441", en: "past", roughly: "I did, I was doing, I used to do" },
  future: { native: "\u043C\u0430\u0439\u0431\u0443\u0442\u043D\u0456\u0439 \u0447\u0430\u0441", en: "future", roughly: "I will do, I\u2019ll be doing" },
  imperative: { native: "\u043D\u0430\u043A\u0430\u0437\u043E\u0432\u0438\u0439 \u0441\u043F\u043E\u0441\u0456\u0431", en: "imperative", roughly: "do! (an order or request)" }
};
var NAME = { m: "masculine", f: "feminine", n: "neuter", p: "plural-only" };
var POSSESSIVE = { m: "\u043C\u0456\u0439", f: "\u043C\u043E\u044F", n: "\u043C\u043E\u0454", p: "\u043C\u043E\u0457" };
function nounHint2(noun) {
  if (!noun) return "";
  const w = noun.toLocaleLowerCase("uk");
  if (["\u043D\u0456\u0447", "\u043F\u0456\u0447", "\u0440\u0456\u0447", "\u0441\u0456\u043B\u044C", "\u043C\u0430\u0442\u0438"].includes(w)) return ` *${w}* is feminine, one of the exceptions.`;
  if (["\u0442\u0430\u0442\u043E", "\u0434\u0456\u0434\u0443\u0441\u044C", "\u0431\u0430\u0442\u044C\u043A\u043E", "\u0434\u044F\u0434\u044C\u043A\u043E"].includes(w)) return ` *${w}* is a man, so it's masculine whatever its ending.`;
  if (w.endsWith("\u044C")) return " With *-\u044C* it could be either: this one has to be learned.";
  if (/[ая]$/.test(w)) return " Rule of thumb: nouns ending in *-\u0430* or *-\u044F* are feminine.";
  if (/[оеє]$/.test(w)) return " Rule of thumb: nouns ending in *-\u043E* or *-\u0435* are neuter.";
  if (/[бвгґджзйклмнпрстфхцчшщ]$/.test(w)) return " Rule of thumb: nouns ending in a consonant are masculine.";
  return "";
}
var rules2 = {
  code: "uk",
  name: "Ukrainian",
  variety: "Ukrainian (beta)",
  // м'ясо, п'ять: the apostrophe is part of the word
  wordJoiners: "'\u2019\u02BC",
  // Stress marks (ка́ва), shown with the "Show stress marks" setting
  readingMarks: "\u0301",
  grammar: {
    cases: ["nominative", "genitive", "dative", "accusative", "instrumental", "locative", "vocative"],
    caseFeatures: ["singular", "plural", "masculine", "feminine", "neuter"],
    persons: ["\u044F", "\u0442\u0438", "\u0432\u0456\u043D/\u0432\u043E\u043D\u0430", "\u043C\u0438", "\u0432\u0438", "\u0432\u043E\u043D\u0438"],
    personAliases: { \u0432\u0456\u043D: "\u0432\u0456\u043D/\u0432\u043E\u043D\u0430", \u0432\u043E\u043D\u0430: "\u0432\u0456\u043D/\u0432\u043E\u043D\u0430", \u0432\u043E\u043D\u043E: "\u0432\u0456\u043D/\u0432\u043E\u043D\u0430" },
    tenses: ["present", "past", "future", "imperative", "infinitive"],
    personless: ["infinitive"],
    // The past agrees in gender and number, not person: я читав, я читала
    agreement: ["masculine", "feminine", "neuter", "plural"],
    dictionaryCase: "nominative",
    hintTenses: HINT_TENSES2,
    tenseLabels: {}
  },
  issues: {
    // In the order the AI is given them. "spelling", "meaning" and "other"
    // are the ones the app knows; the rest are Ukrainian's.
    categories: {
      gender: { label: "Gender", hint: "Check the gender of the noun here, and make the words around it match." },
      person: { label: "Verb endings", hint: "Who is doing it? Check the verb ending for that person." },
      tense: { label: "Tenses", hint: "When does this happen: now, before, or later?" },
      plural: { label: "Plurals", hint: "One or more than one? Check the ending." },
      locative: { label: "Locative", hint: "This says where something is: which case goes after *\u0443*, *\u0432* or *\u043D\u0430* for that?" },
      accusative: { label: "Accusative", hint: "This is what someone sees, wants or buys, or where they go: check the ending." },
      genitive: { label: "Genitive", hint: "Look at the word before it (*\u043D\u0435\u043C\u0430\u0454*, *\u0431\u0435\u0437*, *\u0434\u043E*, a number): which case does it need?" },
      dative: { label: "Dative", hint: "This is who something is given or said to: check the ending." },
      instrumental: { label: "Instrumental", hint: "With whom, or by what means? Check the ending." },
      vocative: { label: "Vocative", hint: "This calls someone by name: the ending changes." },
      pronoun: { label: "Pronouns", hint: "Which form of the pronoun does this place in the sentence need?" },
      aspect: { label: "Aspect", hint: "Is it the process or a habit, or something done once and finished?" },
      motion: { label: "Verbs of motion", hint: "On foot or by transport? Once, or back and forth?" },
      preposition: { label: "Prepositions", hint: "Check the small word before the noun, and the case it goes with." },
      "spelling-i": { label: "*\u0406, \u0438, \u0457, \u0439*", hint: "Look at the *\u0456, \u0438, \u0457, \u0439* in this word, letter by letter." },
      "spelling-soft": { label: "Soft sign", hint: "Does this word need a soft sign, *\u044C*, and where?" },
      "spelling-apostrophe": { label: "Apostrophe", hint: "Does this word need an apostrophe between its letters?" },
      spelling: { label: "Other spelling", hint: "One word is spelled wrong: read it letter by letter." },
      "word choice": { label: "Words", hint: "Is that the word you mean? Think about what you want to say." },
      "word order": { label: "Word order", hint: "The words are right; check their order." },
      "missing word": { label: "Missing word", hint: "Something is missing: a small word, maybe." },
      meaning: { label: "Meaning", hint: "Read the sentence again: does it say what you mean?" },
      other: { label: "Other", hint: "Read this part again carefully." }
    },
    // Every misspelling counts and comes back: none are slips here.
    slips: []
  },
  // A noun's gender shows in the words around it: мій стіл, моя книга, моє місто.
  nouns: {
    genders: ["m", "f", "n", "p"],
    // The vocabulary assessment is translation only; gender has its own unit.
    marked: false,
    markerName: "possessive",
    isPlural: () => false,
    markers: ["\u043C\u0456\u0439", "\u043C\u043E\u044F", "\u043C\u043E\u0454", "\u043C\u043E\u0457"],
    fitting: (gender) => [POSSESSIVE[gender]].filter(Boolean),
    shown: (gender) => POSSESSIVE[gender] ?? "",
    genderName: (gender) => NAME[gender] ?? gender,
    hint: nounHint2,
    // Grading finds another form of a word itself (grade.ts), so there's no slip rule here.
    slip: () => null,
    genderWords: ["\u043C\u0456\u0439", "\u043C\u043E\u044F", "\u043C\u043E\u0454", "\u043C\u043E\u0457", "\u0442\u0432\u0456\u0439", "\u0442\u0432\u043E\u044F", "\u0442\u0432\u043E\u0454", "\u0442\u0432\u043E\u0457", "\u043D\u0430\u0448", "\u043D\u0430\u0448\u0430", "\u043D\u0430\u0448\u0435", "\u043D\u0430\u0448\u0456"],
    explainsGender: /ends in|ending|rule of thumb|exception|masculine|feminine|neuter/i
  },
  spelling: {
    // Misspellings are named letter by letter in grade.ts, not from a list.
    confusions: [],
    // Ukrainian writes no accents; a stress mark (а́) is only ever a reading aid.
    accentMarks: /\u0301/g,
    keepMarks: ""
  },
  ai: ai2
};

// src/languages/rules.ts
var LANGUAGE_RULES = [rules, rules2];
var DEFAULT_LANGUAGE = "es";
function rulesFor(code) {
  return LANGUAGE_RULES.find((r) => r.code === code) ?? LANGUAGE_RULES.find((r) => r.code === DEFAULT_LANGUAGE);
}

// server/check.ts
var MODEL = "claude-haiku-5-5";
var MAX_ANSWER = 200;
var contentPath = (rules3, ...path) => join(process.cwd(), "src/languages", rules3.code, "content", ...path);
function cached(load) {
  const byLanguage = /* @__PURE__ */ new Map();
  return (rules3) => {
    if (!byLanguage.has(rules3.code)) byLanguage.set(rules3.code, load(rules3));
    return byLanguage.get(rules3.code);
  };
}
var loadStories = cached((rules3) => {
  const stories = /* @__PURE__ */ new Map();
  for (const file of readdirSync(contentPath(rules3, "texts")).filter((f) => f.endsWith(".txt"))) {
    const { story } = parseStory(readFileSync(contentPath(rules3, "texts", file), "utf8"), `texts/${file}`);
    if (story) stories.set(story.id, story);
  }
  return stories;
});
var loadWriting = cached((rules3) => parsePrompts(readFileSync(contentPath(rules3, "exercises", "prompts.txt"), "utf8")));
var loadUnitChecks = cached(
  (rules3) => parseUnitChecks(readFileSync(contentPath(rules3, "exercises", "unit-checks.txt"), "utf8")).items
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
var categoryEnum = (rules3) => ({ type: "string", enum: Object.keys(rules3.issues.categories) });
var readingTool = (rules3) => ({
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
                  category: categoryEnum(rules3),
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
var bare = (s, rules3) => s.toLocaleLowerCase(rules3.code).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
function genderOnly(wrong, right, rules3) {
  const w = bare(wrong, rules3).split(" ");
  const r = bare(right, rules3).split(" ");
  const diff = (a, b) => a.filter((x) => !b.includes(x));
  const changed = [...diff(w, r), ...diff(r, w)];
  return changed.length > 0 && changed.every((x) => rules3.nouns.genderWords.includes(x));
}
function cleanChecks(raw, items, rules3, options = {}) {
  const list = raw?.checks ?? [];
  const bareText = (s) => bare(s, rules3);
  const out = {};
  for (const c of list) {
    const item = items.find((i) => i.id === c.id);
    if (!item || !["correct", "partly", "incorrect"].includes(c.meaning)) continue;
    const issues = (c.issues ?? []).filter((i) => Object.hasOwn(rules3.issues.categories, i.category) && (options.keepMeaning || i.category !== "meaning")).filter((i) => bareText(i.wrong) !== bareText(i.right)).map((i) => {
      const category = i.category === "spelling" && genderOnly(i.wrong, i.right, rules3) ? "gender" : i.category;
      const noun = bareText(i.right).split(" ").pop();
      const tip = category === "gender" && !rules3.nouns.explainsGender.test(i.tip) ? `${i.tip.trim()}${rules3.nouns.hint(noun)}` : i.tip;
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
  const rules3 = rulesFor(body.language);
  try {
    if (body.mode === "translation") return await checkTranslation(key, body, rules3);
    if (body.mode === "prompts") return await writePrompts(key, body, rules3);
    if (body.mode === "keywords") return await findKeywords(key, body, rules3);
    if (body.mode === "sentences") return await checkSentences(key, body, rules3);
    return await checkReading(key, body, rules3);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
}
async function checkReading(key, body, rules3) {
  const story = body.textId ? loadStories(rules3).get(body.textId) : void 0;
  if (!story || typeof body.answers !== "object" || !body.answers) return json({ error: "Unknown text." }, 400);
  const items = itemsFor(story, body.answers);
  if (!items.length) return json({ checks: {} });
  const system = rules3.ai.reading({ level: story.level, narrator: story.retelling.narrator });
  const input = await callClaude(key, system, userPrompt(items), readingTool(rules3), 400 + 250 * items.length);
  return json({ checks: cleanChecks(input, items, rules3) });
}
var translationTool = (rules3) => ({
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
            category: categoryEnum(rules3),
            wrong: { type: "string" },
            right: { type: "string" },
            tip: { type: "string" },
            hint: { type: "string" },
            tense: { type: "string", enum: ["", ...Object.keys(rules3.grammar.hintTenses)] },
            verb: { type: "string" },
            forms: {
              type: "object",
              properties: Object.fromEntries(rules3.grammar.persons.map((p) => [p, { type: "string" }])),
              required: [...rules3.grammar.persons]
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
function cleanHints(raw, kept, rules3) {
  const { persons, hintTenses } = rules3.grammar;
  const rights = (raw.issues ?? []).map((i) => bare(i.right, rules3)).filter((r) => r.length >= 2);
  const givesAway = (s) => rights.some((r) => ` ${bare(s, rules3)} `.includes(` ${r} `));
  const hints = kept.map((k) => {
    const src = (raw.issues ?? []).find((i) => i.wrong === k.wrong && i.right === k.right);
    if (!src) return {};
    const hint = src.hint && !givesAway(src.hint) ? src.hint.slice(0, 220) : void 0;
    const tense = src.tense && Object.hasOwn(hintTenses, src.tense) ? src.tense : void 0;
    const forms = src.forms && persons.every((p) => typeof src.forms[p] === "string" && src.forms[p].trim()) ? src.forms : void 0;
    const conjugation = tense && src.verb && forms ? { verb: src.verb.trim().toLocaleLowerCase(rules3.code).slice(0, 30), tense, forms } : void 0;
    return { hint, tense, conjugation };
  });
  const pattern = raw.pattern && !givesAway(raw.pattern) ? raw.pattern.slice(0, 200) : void 0;
  return { hints, pattern };
}
async function checkTranslation(key, body, rules3) {
  const english = body.english?.trim().slice(0, 240);
  const translation = body.translation?.trim().slice(0, 300);
  if (!english || !translation) return json({ error: "Send english and translation." }, 400);
  const { topics, addons } = loadWriting(rules3);
  const topic = topics.find((t) => t.id === body.topic);
  const addon = addons.find((a) => a.id === body.addon);
  const tag = rules3.name.toLowerCase();
  const input = await callClaude(
    key,
    rules3.ai.translation({ topic, addon }),
    `<english>${english.replace(/</g, "\u2039")}</english>
<${tag}>${translation.replace(/</g, "\u2039")}</${tag}>`,
    translationTool(rules3),
    900
  );
  const item = { id: "t", part: "story", paragraph: "", question: "", model: "", answer: translation };
  const cleaned = cleanChecks({ checks: input ? [{ ...input, id: "t" }] : [] }, [item], rules3, { keepMeaning: true }).t;
  if (!cleaned) return json({ error: "The AI check failed." }, 502);
  const { hints, pattern } = cleanHints(input, cleaned.issues, rules3);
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
async function writePrompts(key, body, rules3) {
  const topic = loadWriting(rules3).topics.find((t) => t.id === body.topic);
  if (!topic) return json({ error: "Unknown topic." }, 400);
  const count = Math.min(Math.max(body.count ?? 5, 1), 5);
  const avoid = (body.avoid ?? []).slice(0, 60).map((s) => String(s).slice(0, 160));
  const input = await callClaude(
    key,
    rules3.ai.writingPrompts(topic),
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
var keywordsTool = (rules3) => ({
  name: "report_keywords",
  description: `Report the key words of each sentence with their ${rules3.name} dictionary form.`,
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
async function findKeywords(key, body, rules3) {
  const sentences = (body.sentences ?? []).slice(0, 5).map((s) => String(s).trim().slice(0, 240));
  if (!sentences.length || sentences.some((s) => !s)) return json({ error: "Send sentences." }, 400);
  const input = await callClaude(
    key,
    rules3.ai.keywords,
    sentences.map((s, i) => `<sentence n="${i + 1}">${s.replace(/</g, "\u2039")}</sentence>`).join("\n"),
    keywordsTool(rules3),
    250 + 220 * sentences.length
  );
  const keywords = sentences.map(
    (s, i) => (input?.sentences?.[i] ?? []).filter((k) => k && typeof k.text === "string" && typeof k.lemma === "string" && k.lemma.trim()).filter((k) => s.toLocaleLowerCase("en").includes(k.text.toLocaleLowerCase("en").trim())).filter((k) => ["noun", "verb", "adjective", "adverb"].includes(k.pos)).slice(0, 8).map((k) => ({
      text: k.text.trim().slice(0, 40),
      lemma: k.lemma.trim().toLocaleLowerCase(rules3.code).slice(0, 40),
      pos: k.pos,
      gloss: String(k.gloss ?? "").slice(0, 60)
    }))
  );
  return json({ keywords });
}
var sentencesTool = (rules3) => ({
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
                  category: categoryEnum(rules3),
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
async function checkSentences(key, body, rules3) {
  const all = loadUnitChecks(rules3);
  const items = (body.items ?? []).slice(0, 8).map((i) => ({ item: all.find((x) => x.id === i.id && x.part === "write"), sentence: String(i.sentence ?? "").trim().slice(0, 300) })).filter((i) => !!i.item && !!i.sentence);
  if (!items.length) return json({ checks: [] });
  const input = await callClaude(
    key,
    rules3.ai.sentences,
    items.map(
      (i, n) => `<item n="${n + 1}"><prompt>${i.item.text}</prompt><form>${i.item.form}</form><sentence>${i.sentence.replace(/</g, "\u2039")}</sentence></item>`
    ).join("\n"),
    sentencesTool(rules3),
    300 + 300 * items.length
  );
  const results = Array.isArray(input?.sentences) ? input.sentences : [];
  const checks = items.map((i, n) => {
    const r = results[n] ?? {};
    const issues = (Array.isArray(r.issues) ? r.issues : []).filter((x) => !!x && typeof x === "object").filter((x) => Object.hasOwn(rules3.issues.categories, String(x.category))).slice(0, 6).map((x) => ({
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
