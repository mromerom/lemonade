/**
 * POST /api/check: checks learners' answers to the reading questions with
 * Claude, in one call per lesson.
 *
 * The browser sends only the text id and the answers; the paragraphs,
 * questions and model answers come from the story files here on the server,
 * so the endpoint can't be used as a general-purpose chatbot.
 *
 * Vercel runs api/check.js, a single-file bundle of this file made by
 * `npm run build:api` (part of `npm run build`): Vercel compiles functions
 * file by file without bundling, and Node can't resolve the app's
 * extensionless imports that way. Commit api/check.js after changing this.
 *
 * Needs the ANTHROPIC_API_KEY environment variable (Vercel project settings,
 * or .env.local for `npm run dev`). Without it the endpoint answers 503 and
 * the app falls back to letting the learner compare answers themselves.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePrompts, parseUnitChecks, type UnitCheckItem, type WritingAddon, type WritingTopic } from '../src/content/exercisesParse';
import { parseStory, type ParsedStory } from '../src/content/parse';
import { plainText } from '../src/lib/markup';
import { nounHint } from '../src/lib/nounGender';
import { HINT_TENSES, TABLE_PERSONS, type HintTense } from '../src/lib/tenses';
import { ISSUE_CATEGORIES, type Paragraph } from '../src/types';
import { plain } from '../src/lib/mixed';

const MODEL = 'claude-haiku-5-5';
const MAX_ANSWER = 200;

// ---------- Stories ----------

let stories: Map<string, ParsedStory> | null = null;

function loadStories(): Map<string, ParsedStory> {
  if (stories) return stories;
  const dir = join(process.cwd(), 'src/content/texts');
  stories = new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.txt'))) {
    const { story } = parseStory(readFileSync(join(dir, file), 'utf8'), `texts/${file}`);
    if (story) stories.set(story.id, story);
  }
  return stories;
}

interface Item {
  id: string;
  part: 'story' | 'retelling';
  paragraph: string;
  question: string;
  model: string;
  answer: string;
}

/** The questions answered, with what the model needs to judge each one. */
export function itemsFor(story: ParsedStory, answers: Record<string, string>): Item[] {
  const parts: ['story' | 'retelling', Paragraph[]][] = [
    ['story', story.story],
    ['retelling', story.retelling.paragraphs],
  ];
  return parts.flatMap(([part, paragraphs]) =>
    paragraphs.flatMap((p) => {
      const q = p.question;
      const answer = q && answers[q.id]?.trim().slice(0, MAX_ANSWER);
      if (!q || !answer) return [];
      return [{ id: q.id, part, paragraph: plainText(p.es), question: q.question.es, model: q.answer.es, answer }];
    }),
  );
}

// ---------- Prompt ----------

export function systemPrompt(story: ParsedStory): string {
  return `You check answers written by learners of Castilian Spanish (Spain), level ${story.level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Spanish is grammatical. Be strict about those and nothing else.

Never report, correct or mention:
- capital letters (a sentence starting in lowercase is fine), punctuation, missing ¿ or ¡, or a missing final full stop;
- Castilian usage, informal but correct Spanish, or style you would phrase differently;
- an answer being shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${story.retelling.narrator} asks about themself, so the learner should answer to them with tú (te, tu, verbs ending in -s). Answering about them with él/ella is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Spanish. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun ("el piscina", "a el piscina", "un casa", "contento" for a woman). For gender, end the tip with a rule of thumb when it helps: most nouns ending in -a are feminine and most ending in -o are masculine; if the noun is an exception (el día, el problema, el mapa, la mano, la foto), say so instead.
- "number": singular/plural mismatch. "agreement": other mismatches between words that go together.
- "person": the verb's person is wrong. "tense": the tense or mood is wrong. "ser/estar": ser where estar is needed, or the other way round.
- "preposition": a wrong, missing or extra preposition (a, en, de, con, por, para…), including the one a verb takes: "pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sueño de" for "sueño con". Use it rather than "word choice" or "missing word" when the word involved is a preposition. Not for "a el" → "al" (that's gender or spelling).
- "word choice": a real word used with the wrong meaning. "word order", "missing word": as named.
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${story.level}.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use «» or quotation marks for Spanish.

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${story.level}. It must be clearly different from both the learner's answer and the model answer (not the same sentence with small changes), one short clause, no semicolons. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`;
}

export function userPrompt(items: Item[]): string {
  return items
    .map(
      (i) =>
        `<item id="${i.id}" part="${i.part}">\n<paragraph>${i.paragraph}</paragraph>\n<question>${i.question}</question>\n<model_answer>${i.model}</model_answer>\n<learner_answer>${i.answer.replace(/</g, '‹')}</learner_answer>\n</item>`,
    )
    .join('\n');
}

const TOOL = {
  name: 'report_checks',
  description: 'Report the check of every learner answer.',
  input_schema: {
    type: 'object',
    properties: {
      checks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            meaning: { type: 'string', enum: ['correct', 'partly', 'incorrect'] },
            issues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string', enum: [...ISSUE_CATEGORIES] },
                  wrong: { type: 'string' },
                  right: { type: 'string' },
                  tip: { type: 'string' },
                },
                required: ['category', 'wrong', 'right', 'tip'],
              },
            },
            corrected: { type: 'string' },
            alternative: { type: 'string' },
            comment: { type: 'string' },
          },
          required: ['id', 'meaning', 'issues', 'corrected', 'alternative', 'comment'],
        },
      },
    },
    required: ['checks'],
  },
};

interface RawCheck {
  id: string;
  meaning: string;
  issues: { category: string; wrong: string; right: string; tip: string }[];
  corrected: string;
  alternative?: string;
  comment: string;
}

/** Bump when the prompt or the cleaning changes, so saved checks are made again. */
export const CHECK_VERSION = 2;

/** Lowercase, no punctuation or ¿¡: what's left is what the check is about. */
const bare = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ARTICLES = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'al', 'del', 'lo']);

/** "a el piscina" → "a la piscina" is gender, whatever the model called it. */
function articleOnly(wrong: string, right: string): boolean {
  const w = bare(wrong).split(' ');
  const r = bare(right).split(' ');
  const diff = (a: string[], b: string[]) => a.filter((x) => !b.includes(x));
  const changed = [...diff(w, r), ...diff(r, w)];
  return changed.length > 0 && changed.every((x) => ARTICLES.has(x));
}

/**
 * Keep only well-formed checks for items that were asked about, and drop what
 * the prompt says not to report even if the model reports it anyway:
 * capitalization or punctuation "fixes", meaning issues, a "correction" or
 * "alternative" that is really the same sentence.
 */
export function cleanChecks(raw: unknown, items: Item[], options: { keepMeaning?: boolean } = {}) {
  const list = (raw as { checks?: RawCheck[] })?.checks ?? [];
  const categories = new Set<string>(ISSUE_CATEGORIES);
  const out: Record<string, unknown> = {};
  for (const c of list) {
    const item = items.find((i) => i.id === c.id);
    if (!item || !['correct', 'partly', 'incorrect'].includes(c.meaning)) continue;
    const issues = (c.issues ?? [])
      .filter((i) => categories.has(i.category) && (options.keepMeaning || i.category !== 'meaning'))
      .filter((i) => bare(i.wrong) !== bare(i.right))
      .map((i) => {
        const category = i.category === 'spelling' && articleOnly(i.wrong, i.right) ? 'gender' : i.category;
        // Gender tips end with the -a/-o rule of thumb if the model left it out.
        const noun = bare(i.right).split(' ').pop();
        const tip =
          category === 'gender' && !/-a\b|-o\b|rule of thumb|exception/i.test(i.tip)
            ? `${i.tip.trim()}${nounHint(noun)}`
            : i.tip;
        return { category, wrong: i.wrong, right: i.right, tip: tip.slice(0, 260) };
      })
      .slice(0, 4);
    const corrected = issues.length && c.corrected && bare(c.corrected) !== bare(item.answer) ? c.corrected : undefined;
    const alternative =
      (c.meaning === 'correct' || options.keepMeaning) &&
      c.alternative &&
      ![item.answer, item.model, corrected ?? ''].some((s) => bare(s) === bare(c.alternative!))
        ? c.alternative
        : undefined;
    out[c.id] = {
      meaning: c.meaning,
      issues,
      corrected: corrected?.slice(0, 300),
      alternative: alternative?.slice(0, 200),
      comment: c.comment?.slice(0, 200) || undefined,
      v: CHECK_VERSION,
    };
  }
  return out;
}

// ---------- Handler ----------

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** One Claude call that must answer through `tool`; returns the tool's input. */
async function callClaude(key: string, system: string, user: string, tool: typeof TOOL, maxTokens: number) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      tools: [tool],
      tool_choice: { type: 'tool', name: tool.name },
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    console.error('Anthropic API error', res.status, await res.text());
    throw json({ error: 'The AI check failed.' }, 502);
  }
  const data = (await res.json()) as { content: { type: string; input?: unknown }[] };
  return data.content.find((c) => c.type === 'tool_use')?.input;
}

type Body = {
  mode?: 'reading' | 'translation' | 'prompts' | 'keywords' | 'sentences';
  /** sentences: the learner's sentences for a unit check's writing prompts, by question id */
  items?: { id: string; sentence: string }[];
  sentences?: string[];
  textId?: string;
  answers?: Record<string, string>;
} & TranslationRequest &
  PromptsRequest;

export async function POST(request: Request): Promise<Response> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: 'The AI check is not set up (no ANTHROPIC_API_KEY).' }, 503);

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Send JSON.' }, 400);
  }
  try {
    if (body.mode === 'translation') return await checkTranslation(key, body);
    if (body.mode === 'prompts') return await writePrompts(key, body);
    if (body.mode === 'keywords') return await findKeywords(key, body);
    if (body.mode === 'sentences') return await checkSentences(key, body);
    return await checkReading(key, body);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
}

async function checkReading(key: string, body: Body): Promise<Response> {
  const story = body.textId ? loadStories().get(body.textId) : undefined;
  if (!story || typeof body.answers !== 'object' || !body.answers) return json({ error: 'Unknown text.' }, 400);
  const items = itemsFor(story, body.answers);
  if (!items.length) return json({ checks: {} });
  const input = await callClaude(key, systemPrompt(story), userPrompt(items), TOOL, 400 + 250 * items.length);
  return json({ checks: cleanChecks(input, items) });
}

// ---------- Writing exercise: translations ----------

let writing: ReturnType<typeof parsePrompts> | null = null;

function loadWriting() {
  writing ??= parsePrompts(readFileSync(join(process.cwd(), 'src/content/exercises/prompts.txt'), 'utf8'));
  return writing;
}

interface TranslationRequest {
  topic?: string;
  addon?: string;
  english?: string;
  spanish?: string;
}

export function translationPrompt(topic?: WritingTopic, addon?: WritingAddon): string {
  return `You check a translation into Castilian Spanish (Spain). A learner of Spanish wrote a sentence about their own life in English, then translated it. You check whether the Spanish says what the English says, and whether it is grammatical. Be strict about those and nothing else.
${topic ? `
This set practices ${plain(topic.title)}: ${topic.about} Look closely at that, but report every real mistake.` : ''}${addon ? `
It also practices ${plain(addon.title)}: ${addon.about}` : ''}

Never report, correct or mention: capital letters, punctuation, missing ¿ or ¡, or a missing final full stop; Castilian usage, informal but correct Spanish, or style you would phrase differently. The English may be informal or slightly ungrammatical; translate its intended meaning and never correct the English.

meaning:
- "correct": the Spanish says what the English means, even if it's not word for word.
- "partly": most of it, but part of the meaning is missing, changed or unclear.
- "incorrect": it says something different, or can't be understood.

issues: only real mistakes in the Spanish. Categories:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun. End the tip with the -a/-o rule of thumb when it helps, or name the exception (el día, el problema, la mano).
- "number", "agreement", "person", "tense" (tense or mood, including si + imperfect subjunctive), "ser/estar", "word choice" (a real word with the wrong meaning, or an English word or false friend), "word order", "missing word".
- "preposition": a wrong, missing or extra preposition, including the one a verb takes ("pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sueño de" for "sueño con"). Use it rather than "word choice" or "missing word" when the word involved is a preposition.
- "meaning": a part of the English that the Spanish leaves out or changes. Use it only when the grammar is fine but the meaning isn't.
For each issue, "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, in plain English, at most 20 words.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use «» or quotation marks for Spanish.

corrected: the learner's Spanish with the smallest fixes for the issues, keeping their words. Empty when there are no issues.
alternative: a natural Castilian translation of the English, clearly different from the learner's and from corrected. Empty if the learner's is already the most natural way.
comment: at most 20 words of English to the learner as "you": what they did well or the main thing to fix. Specific, never just "Great job".

The learner gets a second try at wrong translations, guided only by hints, so the hints must make them think, never hand them the answer:
- hint (each issue): at most 25 words of English that point at the problem without giving the fix. Never write the right word, form or ending, and never write "use …" followed by the answer. Name what's wrong and what to think about. For a tense issue, say which tense they used and roughly what it means in English ("*iba* is the *imperfecto*, roughly 'was going' or 'used to go'"), and why that doesn't fit; the tense they need is shown separately. For gender: which noun to check, and how to tell its gender. For ser/estar: what kind of thing is being said (a location, a state, a characteristic).
- tense (each issue): for a tense issue, the tense the sentence needs; otherwise "". 
- verb (each issue): for a tense issue, the infinitive of the verb that needs to change (estar, ir…); otherwise "".
- forms (each issue): for a tense issue, that verb in that tense for yo, tú, él/ella, nosotros, vosotros, ellos/ellas (Castilian, vosotros included); otherwise leave every person "".
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "definite article + noun + adjective + verb + preposition + place", or "for where something is: estar + en + place". Empty if the structure isn't the problem.`;
}

const personForms = Object.fromEntries(TABLE_PERSONS.map((p) => [p, { type: 'string' }]));

const TRANSLATION_TOOL = {
  name: 'report_translation',
  description: 'Report the check of the translation.',
  input_schema: {
    type: 'object',
    properties: {
      meaning: { type: 'string', enum: ['correct', 'partly', 'incorrect'] },
      issues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string', enum: [...ISSUE_CATEGORIES] },
            wrong: { type: 'string' },
            right: { type: 'string' },
            tip: { type: 'string' },
            hint: { type: 'string' },
            tense: { type: 'string', enum: ['', ...HINT_TENSES] },
            verb: { type: 'string' },
            forms: { type: 'object', properties: personForms, required: [...TABLE_PERSONS] },
          },
          required: ['category', 'wrong', 'right', 'tip', 'hint', 'tense', 'verb', 'forms'],
        },
      },
      corrected: { type: 'string' },
      alternative: { type: 'string' },
      comment: { type: 'string' },
      pattern: { type: 'string' },
    },
    required: ['meaning', 'issues', 'corrected', 'alternative', 'comment', 'pattern'],
  },
} as unknown as typeof TOOL;

interface RawHintIssue {
  category: string;
  wrong: string;
  right: string;
  hint?: string;
  tense?: string;
  verb?: string;
  forms?: Record<string, string>;
}

/**
 * The second-try guidance, kept only if it doesn't give the answer away: a
 * hint that contains the fix is dropped (the app shows a general one), and so
 * is a pattern that contains any of the fixed words.
 */
export function cleanHints(raw: { issues?: RawHintIssue[]; pattern?: string }, kept: { wrong: string; right: string }[]) {
  const rights = (raw.issues ?? []).map((i) => bare(i.right)).filter((r) => r.length >= 2);
  const givesAway = (s: string) => rights.some((r) => ` ${bare(s)} `.includes(` ${r} `));
  const hints = kept.map((k) => {
    const src = (raw.issues ?? []).find((i) => i.wrong === k.wrong && i.right === k.right);
    if (!src) return {};
    const hint = src.hint && !givesAway(src.hint) ? src.hint.slice(0, 220) : undefined;
    const tense = (HINT_TENSES as readonly string[]).includes(src.tense ?? '') ? (src.tense as HintTense) : undefined;
    const forms = src.forms && TABLE_PERSONS.every((p) => typeof src.forms![p] === 'string' && src.forms![p].trim()) ? src.forms : undefined;
    const conjugation =
      tense && src.verb && forms ? { verb: src.verb.trim().toLocaleLowerCase('es').slice(0, 30), tense, forms } : undefined;
    return { hint, tense, conjugation };
  });
  const pattern = raw.pattern && !givesAway(raw.pattern) ? raw.pattern.slice(0, 200) : undefined;
  return { hints, pattern };
}

async function checkTranslation(key: string, body: Body): Promise<Response> {
  const english = body.english?.trim().slice(0, 240);
  const spanish = body.spanish?.trim().slice(0, 300);
  if (!english || !spanish) return json({ error: 'Send english and spanish.' }, 400);
  const { topics, addons } = loadWriting();
  const topic = topics.find((t) => t.id === body.topic);
  const addon = addons.find((a) => a.id === body.addon);
  const input = (await callClaude(
    key,
    translationPrompt(topic, addon),
    `<english>${english.replace(/</g, '‹')}</english>\n<spanish>${spanish.replace(/</g, '‹')}</spanish>`,
    TRANSLATION_TOOL,
    900,
  )) as RawCheck | undefined;
  const item: Item = { id: 't', part: 'story', paragraph: '', question: '', model: '', answer: spanish };
  const cleaned = cleanChecks({ checks: input ? [{ ...input, id: 't' }] : [] }, [item], { keepMeaning: true }).t as
    | { issues: { wrong: string; right: string }[] }
    | undefined;
  if (!cleaned) return json({ error: 'The AI check failed.' }, 502);
  const { hints, pattern } = cleanHints(input as { issues?: RawHintIssue[]; pattern?: string }, cleaned.issues);
  return json({
    check: { ...cleaned, issues: cleaned.issues.map((i, k) => ({ ...i, ...hints[k] })), pattern },
  });
}

// ---------- Writing exercise: more prompts when a topic runs out ----------

interface PromptsRequest {
  topic?: string;
  count?: number;
  avoid?: string[];
}

const PROMPTS_TOOL = {
  name: 'write_prompts',
  description: 'Return the new writing prompts.',
  input_schema: {
    type: 'object',
    properties: { prompts: { type: 'array', items: { type: 'string' } } },
    required: ['prompts'],
  },
} as unknown as typeof TOOL;

async function writePrompts(key: string, body: Body): Promise<Response> {
  const topic = loadWriting().topics.find((t) => t.id === body.topic);
  if (!topic) return json({ error: 'Unknown topic.' }, 400);
  const count = Math.min(Math.max(body.count ?? 5, 1), 5);
  const avoid = (body.avoid ?? []).slice(0, 60).map((s) => String(s).slice(0, 160));
  const input = (await callClaude(
    key,
    `You write short writing prompts, in English, for an adult learning Spanish. The learner answers each prompt with one sentence about their own life in English, then translates it into Spanish. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life, and is different from the examples and from every prompt in the avoid list.`,
    `Examples:\n${topic.prompts.map((p) => `- ${p}`).join('\n')}\n\nAvoid:\n${avoid.map((p) => `- ${p}`).join('\n') || '(none)'}\n\nWrite ${count} new prompts.`,
    PROMPTS_TOOL,
    600,
  )) as { prompts?: unknown } | undefined;
  const prompts = (Array.isArray(input?.prompts) ? input.prompts : [])
    .filter((p): p is string => typeof p === 'string' && /^Write about /.test(p) && p.length <= 140)
    .filter((p) => !avoid.includes(p) && !topic.prompts.includes(p))
    .slice(0, count);
  return json({ prompts });
}

// ---------- Writing exercise: key words to look up ----------

const KEYWORDS_TOOL = {
  name: 'report_keywords',
  description: 'Report the key words of each sentence with their Spanish dictionary form.',
  input_schema: {
    type: 'object',
    properties: {
      sentences: {
        type: 'array',
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              es: { type: 'string' },
              pos: { type: 'string', enum: ['noun', 'verb', 'adjective', 'adverb'] },
              gloss: { type: 'string' },
            },
            required: ['text', 'es', 'pos', 'gloss'],
          },
        },
      },
    },
    required: ['sentences'],
  },
} as unknown as typeof TOOL;

/**
 * For each English sentence a learner wrote, its key words (nouns, verbs,
 * adjectives, adverbs) with the Spanish dictionary form for this context:
 * the infinitive for verbs, the singular for nouns, the masculine singular for
 * adjectives. The learner taps one to see it; the conjugated or agreeing form
 * is left for them to work out.
 */
async function findKeywords(key: string, body: Body): Promise<Response> {
  const sentences = (body.sentences ?? []).slice(0, 5).map((s) => String(s).trim().slice(0, 240));
  if (!sentences.length || sentences.some((s) => !s)) return json({ error: 'Send sentences.' }, 400);
  const input = (await callClaude(
    key,
    `A learner of Castilian Spanish wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence (a phrasal verb like "set up" or "pick up" counts as one word)
- es: the Spanish dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), the singular for nouns without an article, the masculine singular for adjectives. Castilian usage (móvil, ordenador, coche).
- pos: noun, verb, adjective or adverb
- gloss: its English meaning in this sentence, at most 5 words ("to go", "mountain", "messy")
Return one list per sentence, in order.`,
    sentences.map((s, i) => `<sentence n="${i + 1}">${s.replace(/</g, '‹')}</sentence>`).join('\n'),
    KEYWORDS_TOOL,
    250 + 220 * sentences.length,
  )) as { sentences?: { text: string; es: string; pos: string; gloss: string }[][] } | undefined;
  const keywords = sentences.map((s, i) =>
    (input?.sentences?.[i] ?? [])
      .filter((k) => k && typeof k.text === 'string' && typeof k.es === 'string' && k.es.trim())
      .filter((k) => s.toLocaleLowerCase('en').includes(k.text.toLocaleLowerCase('en').trim()))
      .filter((k) => ['noun', 'verb', 'adjective', 'adverb'].includes(k.pos))
      .slice(0, 8)
      .map((k) => ({
        text: k.text.trim().slice(0, 40),
        es: k.es.trim().toLocaleLowerCase('es').slice(0, 40),
        pos: k.pos,
        gloss: String(k.gloss ?? '').slice(0, 60),
      })),
  );
  return json({ keywords });
}

// ---------- Unit checks: sentences written to a prompt ----------

let unitChecks: UnitCheckItem[] | null = null;

function loadUnitChecks(): UnitCheckItem[] {
  unitChecks ??= parseUnitChecks(readFileSync(join(process.cwd(), 'src/content/exercises/unit-checks.txt'), 'utf8')).items;
  return unitChecks;
}

const SENTENCES_TOOL = {
  name: 'report_sentences',
  description: 'Report the check of each sentence.',
  input_schema: {
    type: 'object',
    properties: {
      sentences: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            onPrompt: { type: 'boolean' },
            usesForm: { type: 'boolean' },
            issues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string', enum: [...ISSUE_CATEGORIES] },
                  wrong: { type: 'string' },
                  right: { type: 'string' },
                  tip: { type: 'string' },
                  onFocus: { type: 'boolean' },
                },
                required: ['category', 'wrong', 'right', 'tip', 'onFocus'],
              },
            },
            corrected: { type: 'string' },
            comment: { type: 'string' },
          },
          required: ['onPrompt', 'usesForm', 'issues', 'corrected', 'comment'],
        },
      },
    },
    required: ['sentences'],
  },
} as unknown as typeof TOOL;

/**
 * A unit check's writing part: each sentence the learner wrote to a prompt,
 * checked for what the unit tests (does it use the form, correctly?) and for
 * any other mistakes, each marked as touching what's tested or not. The app
 * decides from that whether a sentence passes; the AI doesn't score.
 */
async function checkSentences(key: string, body: Body): Promise<Response> {
  const all = loadUnitChecks();
  const items = (body.items ?? [])
    .slice(0, 8)
    .map((i) => ({ item: all.find((x) => x.id === i.id && x.part === 'write'), sentence: String(i.sentence ?? '').trim().slice(0, 300) }))
    .filter((i): i is { item: UnitCheckItem; sentence: string } => !!i.item && !!i.sentence);
  if (!items.length) return json({ checks: [] });
  const input = (await callClaude(
    key,
    `You check sentences a learner of Castilian Spanish (Spain) wrote in a grammar check. Each one answers a prompt and must use a given form. Be strict about that form and about real mistakes, and nothing else.

Never report, correct or mention: capital letters, punctuation, missing ¿ or ¡, or a missing final full stop; Castilian usage, informal but correct Spanish, or style you would phrase differently. A short or simple sentence is fine.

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
    items
      .map(
        (i, n) =>
          `<item n="${n + 1}"><prompt>${i.item.text}</prompt><form>${i.item.form}</form><sentence>${i.sentence.replace(/</g, '‹')}</sentence></item>`,
      )
      .join('\n'),
    SENTENCES_TOOL,
    300 + 300 * items.length,
  )) as { sentences?: unknown[] } | undefined;
  const results = Array.isArray(input?.sentences) ? input.sentences : [];
  const checks = items.map((i, n) => {
    const r = (results[n] ?? {}) as Record<string, unknown>;
    const issues = (Array.isArray(r.issues) ? r.issues : [])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .filter((x) => (ISSUE_CATEGORIES as readonly string[]).includes(String(x.category)))
      .slice(0, 6)
      .map((x) => ({
        category: String(x.category),
        wrong: String(x.wrong ?? '').slice(0, 80),
        right: String(x.right ?? '').slice(0, 80),
        tip: String(x.tip ?? '').slice(0, 200),
        onFocus: x.onFocus === true,
      }));
    return {
      id: body.items!.find((b) => b.id === i.item.id)!.id,
      onPrompt: r.onPrompt !== false,
      usesForm: r.usesForm === true,
      issues,
      corrected: String(r.corrected ?? '').slice(0, 300),
      comment: String(r.comment ?? '').slice(0, 200),
    };
  });
  return json({ checks });
}
