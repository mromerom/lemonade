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

// src/types.ts
var ISSUE_CATEGORIES = [
  "person",
  "tense",
  "ser/estar",
  "gender",
  "number",
  "agreement",
  "spelling",
  "accent",
  "preposition",
  "word choice",
  "word order",
  "missing word",
  "meaning",
  "other"
];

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
  if (!es) errors.push({ file, line: block.line, message: "Paragraph has a translation but no Spanish" });
  if (!en) errors.push({ file, line: block.line, message: 'Paragraph has no "> " translation' });
  const para = { es, en };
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
    return { es: lines2[i].slice(2).trim(), en: next?.startsWith(">") ? next.slice(1).trim() : "" };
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

// src/lib/tokenize.ts
var WORD = new RegExp("(\\p{L}+)", "u");

// src/lib/markup.ts
var BRACKET = /\[([^\]:]+)(?::([\w-]+))?\]/g;
function plainText(es) {
  return es.replace(BRACKET, "$1");
}

// src/lib/nounGender.ts
var NOT_FEMININE = ["d\xEDa", "mapa", "problema", "idioma", "sistema", "tema", "planeta", "clima", "programa"];
var NOT_MASCULINE = ["mano", "foto", "moto", "radio"];
function nounHint(noun) {
  if (!noun) return "";
  const n = noun.replace(/s$/, "");
  if (NOT_FEMININE.includes(n)) return ` *${n}* ends in *-a* but is masculine: one of the exceptions.`;
  if (NOT_MASCULINE.includes(n)) return ` *${n}* ends in *-o* but is feminine: one of the exceptions.`;
  if (n.endsWith("a")) return " Rule of thumb: nouns ending in *-a* are almost always feminine.";
  if (n.endsWith("o")) return " Rule of thumb: nouns ending in *-o* are almost always masculine.";
  return "";
}

// src/lib/tenses.ts
var HINT_TENSES = [
  "present",
  "preterite",
  "imperfect",
  "present perfect",
  "pluperfect",
  "future",
  "conditional",
  "present subjunctive",
  "imperfect subjunctive",
  "imperative"
];
var TABLE_PERSONS = ["yo", "t\xFA", "\xE9l/ella", "nosotros", "vosotros", "ellos/ellas"];

// src/lib/mixed.ts
function plain(text) {
  return text.replace(/\*([^*]+)\*/g, "$1");
}

// server/check.ts
var MODEL = "claude-haiku-5-5";
var MAX_ANSWER = 200;
var stories = null;
function loadStories() {
  if (stories) return stories;
  const dir = join(process.cwd(), "src/content/texts");
  stories = /* @__PURE__ */ new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".txt"))) {
    const { story } = parseStory(readFileSync(join(dir, file), "utf8"), `texts/${file}`);
    if (story) stories.set(story.id, story);
  }
  return stories;
}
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
      return [{ id: q.id, part, paragraph: plainText(p.es), question: q.question.es, model: q.answer.es, answer }];
    })
  );
}
function systemPrompt(story) {
  return `You check answers written by learners of Castilian Spanish (Spain), level ${story.level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Spanish is grammatical. Be strict about those and nothing else.

Never report, correct or mention:
- capital letters (a sentence starting in lowercase is fine), punctuation, missing \xBF or \xA1, or a missing final full stop;
- Castilian usage, informal but correct Spanish, or style you would phrase differently;
- an answer being shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${story.retelling.narrator} asks about themself, so the learner should answer to them with t\xFA (te, tu, verbs ending in -s). Answering about them with \xE9l/ella is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Spanish. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun ("el piscina", "a el piscina", "un casa", "contento" for a woman). For gender, end the tip with a rule of thumb when it helps: most nouns ending in -a are feminine and most ending in -o are masculine; if the noun is an exception (el d\xEDa, el problema, el mapa, la mano, la foto), say so instead.
- "number": singular/plural mismatch. "agreement": other mismatches between words that go together.
- "person": the verb's person is wrong. "tense": the tense or mood is wrong. "ser/estar": ser where estar is needed, or the other way round.
- "preposition": a wrong, missing or extra preposition (a, en, de, con, por, para\u2026), including the one a verb takes: "pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sue\xF1o de" for "sue\xF1o con". Use it rather than "word choice" or "missing word" when the word involved is a preposition. Not for "a el" \u2192 "al" (that's gender or spelling).
- "word choice": a real word used with the wrong meaning. "word order", "missing word": as named.
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${story.level}.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use \xAB\xBB or quotation marks for Spanish.

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${story.level}. It must be clearly different from both the learner's answer and the model answer (not the same sentence with small changes), one short clause, no semicolons. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`;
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
var TOOL = {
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
                  category: { type: "string", enum: [...ISSUE_CATEGORIES] },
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
};
var CHECK_VERSION = 2;
var bare = (s) => s.toLocaleLowerCase("es").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
var ARTICLES = /* @__PURE__ */ new Set(["el", "la", "los", "las", "un", "una", "unos", "unas", "al", "del", "lo"]);
function articleOnly(wrong, right) {
  const w = bare(wrong).split(" ");
  const r = bare(right).split(" ");
  const diff = (a, b) => a.filter((x) => !b.includes(x));
  const changed = [...diff(w, r), ...diff(r, w)];
  return changed.length > 0 && changed.every((x) => ARTICLES.has(x));
}
function cleanChecks(raw, items, options = {}) {
  const list = raw?.checks ?? [];
  const categories = new Set(ISSUE_CATEGORIES);
  const out = {};
  for (const c of list) {
    const item = items.find((i) => i.id === c.id);
    if (!item || !["correct", "partly", "incorrect"].includes(c.meaning)) continue;
    const issues = (c.issues ?? []).filter((i) => categories.has(i.category) && (options.keepMeaning || i.category !== "meaning")).filter((i) => bare(i.wrong) !== bare(i.right)).map((i) => {
      const category = i.category === "spelling" && articleOnly(i.wrong, i.right) ? "gender" : i.category;
      const noun = bare(i.right).split(" ").pop();
      const tip = category === "gender" && !/-a\b|-o\b|rule of thumb|exception/i.test(i.tip) ? `${i.tip.trim()}${nounHint(noun)}` : i.tip;
      return { category, wrong: i.wrong, right: i.right, tip: tip.slice(0, 260) };
    }).slice(0, 4);
    const corrected = issues.length && c.corrected && bare(c.corrected) !== bare(item.answer) ? c.corrected : void 0;
    const alternative = (c.meaning === "correct" || options.keepMeaning) && c.alternative && ![item.answer, item.model, corrected ?? ""].some((s) => bare(s) === bare(c.alternative)) ? c.alternative : void 0;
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
  try {
    if (body.mode === "translation") return await checkTranslation(key, body);
    if (body.mode === "prompts") return await writePrompts(key, body);
    if (body.mode === "keywords") return await findKeywords(key, body);
    if (body.mode === "sentences") return await checkSentences(key, body);
    return await checkReading(key, body);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
}
async function checkReading(key, body) {
  const story = body.textId ? loadStories().get(body.textId) : void 0;
  if (!story || typeof body.answers !== "object" || !body.answers) return json({ error: "Unknown text." }, 400);
  const items = itemsFor(story, body.answers);
  if (!items.length) return json({ checks: {} });
  const input = await callClaude(key, systemPrompt(story), userPrompt(items), TOOL, 400 + 250 * items.length);
  return json({ checks: cleanChecks(input, items) });
}
var writing = null;
function loadWriting() {
  writing ??= parsePrompts(readFileSync(join(process.cwd(), "src/content/exercises/prompts.txt"), "utf8"));
  return writing;
}
function translationPrompt(topic, addon) {
  return `You check a translation into Castilian Spanish (Spain). A learner of Spanish wrote a sentence about their own life in English, then translated it. You check whether the Spanish says what the English says, and whether it is grammatical. Be strict about those and nothing else.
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
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "definite article + noun + adjective + verb + preposition + place", or "for where something is: estar + en + place". Empty if the structure isn't the problem.`;
}
var personForms = Object.fromEntries(TABLE_PERSONS.map((p) => [p, { type: "string" }]));
var TRANSLATION_TOOL = {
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
            category: { type: "string", enum: [...ISSUE_CATEGORIES] },
            wrong: { type: "string" },
            right: { type: "string" },
            tip: { type: "string" },
            hint: { type: "string" },
            tense: { type: "string", enum: ["", ...HINT_TENSES] },
            verb: { type: "string" },
            forms: { type: "object", properties: personForms, required: [...TABLE_PERSONS] }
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
};
function cleanHints(raw, kept) {
  const rights = (raw.issues ?? []).map((i) => bare(i.right)).filter((r) => r.length >= 2);
  const givesAway = (s) => rights.some((r) => ` ${bare(s)} `.includes(` ${r} `));
  const hints = kept.map((k) => {
    const src = (raw.issues ?? []).find((i) => i.wrong === k.wrong && i.right === k.right);
    if (!src) return {};
    const hint = src.hint && !givesAway(src.hint) ? src.hint.slice(0, 220) : void 0;
    const tense = HINT_TENSES.includes(src.tense ?? "") ? src.tense : void 0;
    const forms = src.forms && TABLE_PERSONS.every((p) => typeof src.forms[p] === "string" && src.forms[p].trim()) ? src.forms : void 0;
    const conjugation = tense && src.verb && forms ? { verb: src.verb.trim().toLocaleLowerCase("es").slice(0, 30), tense, forms } : void 0;
    return { hint, tense, conjugation };
  });
  const pattern = raw.pattern && !givesAway(raw.pattern) ? raw.pattern.slice(0, 200) : void 0;
  return { hints, pattern };
}
async function checkTranslation(key, body) {
  const english = body.english?.trim().slice(0, 240);
  const spanish = body.spanish?.trim().slice(0, 300);
  if (!english || !spanish) return json({ error: "Send english and spanish." }, 400);
  const { topics, addons } = loadWriting();
  const topic = topics.find((t) => t.id === body.topic);
  const addon = addons.find((a) => a.id === body.addon);
  const input = await callClaude(
    key,
    translationPrompt(topic, addon),
    `<english>${english.replace(/</g, "\u2039")}</english>
<spanish>${spanish.replace(/</g, "\u2039")}</spanish>`,
    TRANSLATION_TOOL,
    900
  );
  const item = { id: "t", part: "story", paragraph: "", question: "", model: "", answer: spanish };
  const cleaned = cleanChecks({ checks: input ? [{ ...input, id: "t" }] : [] }, [item], { keepMeaning: true }).t;
  if (!cleaned) return json({ error: "The AI check failed." }, 502);
  const { hints, pattern } = cleanHints(input, cleaned.issues);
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
async function writePrompts(key, body) {
  const topic = loadWriting().topics.find((t) => t.id === body.topic);
  if (!topic) return json({ error: "Unknown topic." }, 400);
  const count = Math.min(Math.max(body.count ?? 5, 1), 5);
  const avoid = (body.avoid ?? []).slice(0, 60).map((s) => String(s).slice(0, 160));
  const input = await callClaude(
    key,
    `You write short writing prompts, in English, for an adult learning Spanish. The learner answers each prompt with one sentence about their own life in English, then translates it into Spanish. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life, and is different from the examples and from every prompt in the avoid list.`,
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
var KEYWORDS_TOOL = {
  name: "report_keywords",
  description: "Report the key words of each sentence with their Spanish dictionary form.",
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
              es: { type: "string" },
              pos: { type: "string", enum: ["noun", "verb", "adjective", "adverb"] },
              gloss: { type: "string" }
            },
            required: ["text", "es", "pos", "gloss"]
          }
        }
      }
    },
    required: ["sentences"]
  }
};
async function findKeywords(key, body) {
  const sentences = (body.sentences ?? []).slice(0, 5).map((s) => String(s).trim().slice(0, 240));
  if (!sentences.length || sentences.some((s) => !s)) return json({ error: "Send sentences." }, 400);
  const input = await callClaude(
    key,
    `A learner of Castilian Spanish wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence (a phrasal verb like "set up" or "pick up" counts as one word)
- es: the Spanish dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), the singular for nouns without an article, the masculine singular for adjectives. Castilian usage (m\xF3vil, ordenador, coche).
- pos: noun, verb, adjective or adverb
- gloss: its English meaning in this sentence, at most 5 words ("to go", "mountain", "messy")
Return one list per sentence, in order.`,
    sentences.map((s, i) => `<sentence n="${i + 1}">${s.replace(/</g, "\u2039")}</sentence>`).join("\n"),
    KEYWORDS_TOOL,
    250 + 220 * sentences.length
  );
  const keywords = sentences.map(
    (s, i) => (input?.sentences?.[i] ?? []).filter((k) => k && typeof k.text === "string" && typeof k.es === "string" && k.es.trim()).filter((k) => s.toLocaleLowerCase("en").includes(k.text.toLocaleLowerCase("en").trim())).filter((k) => ["noun", "verb", "adjective", "adverb"].includes(k.pos)).slice(0, 8).map((k) => ({
      text: k.text.trim().slice(0, 40),
      es: k.es.trim().toLocaleLowerCase("es").slice(0, 40),
      pos: k.pos,
      gloss: String(k.gloss ?? "").slice(0, 60)
    }))
  );
  return json({ keywords });
}
var unitChecks = null;
function loadUnitChecks() {
  unitChecks ??= parseUnitChecks(readFileSync(join(process.cwd(), "src/content/exercises/unit-checks.txt"), "utf8")).items;
  return unitChecks;
}
var SENTENCES_TOOL = {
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
                  category: { type: "string", enum: [...ISSUE_CATEGORIES] },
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
};
async function checkSentences(key, body) {
  const all = loadUnitChecks();
  const items = (body.items ?? []).slice(0, 8).map((i) => ({ item: all.find((x) => x.id === i.id && x.part === "write"), sentence: String(i.sentence ?? "").trim().slice(0, 300) })).filter((i) => !!i.item && !!i.sentence);
  if (!items.length) return json({ checks: [] });
  const input = await callClaude(
    key,
    `You check sentences a learner of Castilian Spanish (Spain) wrote in a grammar check. Each one answers a prompt and must use a given form. Be strict about that form and about real mistakes, and nothing else.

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
Return one result per sentence, in order.`,
    items.map(
      (i, n) => `<item n="${n + 1}"><prompt>${i.item.text}</prompt><form>${i.item.form}</form><sentence>${i.sentence.replace(/</g, "\u2039")}</sentence></item>`
    ).join("\n"),
    SENTENCES_TOOL,
    300 + 300 * items.length
  );
  const results = Array.isArray(input?.sentences) ? input.sentences : [];
  const checks = items.map((i, n) => {
    const r = results[n] ?? {};
    const issues = (Array.isArray(r.issues) ? r.issues : []).filter((x) => !!x && typeof x === "object").filter((x) => ISSUE_CATEGORIES.includes(String(x.category))).slice(0, 6).map((x) => ({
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
  systemPrompt,
  translationPrompt,
  userPrompt
};
