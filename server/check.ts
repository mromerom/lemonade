/**
 * POST /api/check: checks learners' answers to the reading questions with
 * Claude, in one call per lesson.
 *
 * The browser sends only the text id and the answers; the paragraphs,
 * questions and model answers come from the story files here on the server,
 * so the endpoint can't be used as a general-purpose chatbot.
 *
 * Every request names the language being learned. What to check for in it
 * (the prompts, the issue categories, its persons and tenses) comes from that
 * language's rules in src/languages/<code>/rules.ts; this file names none.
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
import { parsePrompts, parseUnitChecks, type UnitCheckItem } from '../src/content/exercisesParse';
import { parseStory, type ParsedStory } from '../src/content/parse';
import { plainText } from '../src/lib/markup';
import { rulesFor } from '../src/languages/rules';
import type { LanguageRules } from '../src/languages/types';
import type { Paragraph } from '../src/types';

const MODEL = 'claude-haiku-5-5';
const MAX_ANSWER = 200;

// ---------- Content ----------

/** A language's content folder, read once per language and kept. */
const contentPath = (rules: LanguageRules, ...path: string[]) => join(process.cwd(), 'src/languages', rules.code, 'content', ...path);

function cached<T>(load: (rules: LanguageRules) => T): (rules: LanguageRules) => T {
  const byLanguage = new Map<string, T>();
  return (rules) => {
    if (!byLanguage.has(rules.code)) byLanguage.set(rules.code, load(rules));
    return byLanguage.get(rules.code)!;
  };
}

const loadStories = cached((rules) => {
  const stories = new Map<string, ParsedStory>();
  for (const file of readdirSync(contentPath(rules, 'texts')).filter((f) => f.endsWith('.txt'))) {
    const { story } = parseStory(readFileSync(contentPath(rules, 'texts', file), 'utf8'), `texts/${file}`);
    if (story) stories.set(story.id, story);
  }
  return stories;
});

const loadWriting = cached((rules) => parsePrompts(readFileSync(contentPath(rules, 'exercises', 'prompts.txt'), 'utf8')));

const loadUnitChecks = cached(
  (rules): UnitCheckItem[] => parseUnitChecks(readFileSync(contentPath(rules, 'exercises', 'unit-checks.txt'), 'utf8')).items,
);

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
      return [{ id: q.id, part, paragraph: plainText(p.text), question: q.question.text, model: q.answer.text, answer }];
    }),
  );
}

// ---------- Reading answers ----------

export function userPrompt(items: Item[]): string {
  return items
    .map(
      (i) =>
        `<item id="${i.id}" part="${i.part}">\n<paragraph>${i.paragraph}</paragraph>\n<question>${i.question}</question>\n<model_answer>${i.model}</model_answer>\n<learner_answer>${i.answer.replace(/</g, '‹')}</learner_answer>\n</item>`,
    )
    .join('\n');
}

/** The issue categories the AI can pick from: the language's */
const categoryEnum = (rules: LanguageRules) => ({ type: 'string', enum: Object.keys(rules.issues.categories) });

const readingTool = (rules: LanguageRules) => ({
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
                  category: categoryEnum(rules),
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
});

/** A tool Claude must answer through: its input is the reply. */
type Tool = ReturnType<typeof readingTool>;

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

/** Lowercase, no punctuation (¿¡ included): what's left is what the check is about. */
const bare = (s: string, rules: LanguageRules) =>
  s
    .toLocaleLowerCase(rules.code)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** "a el piscina" → "a la piscina" is gender, whatever the model called it. */
function genderOnly(wrong: string, right: string, rules: LanguageRules): boolean {
  const w = bare(wrong, rules).split(' ');
  const r = bare(right, rules).split(' ');
  const diff = (a: string[], b: string[]) => a.filter((x) => !b.includes(x));
  const changed = [...diff(w, r), ...diff(r, w)];
  return changed.length > 0 && changed.every((x) => rules.nouns.genderWords.includes(x));
}

/**
 * Keep only well-formed checks for items that were asked about, and drop what
 * the prompt says not to report even if the model reports it anyway:
 * capitalization or punctuation "fixes", meaning issues, a "correction" or
 * "alternative" that is really the same sentence.
 */
export function cleanChecks(raw: unknown, items: Item[], rules: LanguageRules, options: { keepMeaning?: boolean } = {}) {
  const list = (raw as { checks?: RawCheck[] })?.checks ?? [];
  const bareText = (s: string) => bare(s, rules);
  const out: Record<string, unknown> = {};
  for (const c of list) {
    const item = items.find((i) => i.id === c.id);
    if (!item || !['correct', 'partly', 'incorrect'].includes(c.meaning)) continue;
    const issues = (c.issues ?? [])
      .filter((i) => Object.hasOwn(rules.issues.categories, i.category) && (options.keepMeaning || i.category !== 'meaning'))
      .filter((i) => bareText(i.wrong) !== bareText(i.right))
      .map((i) => {
        const category = i.category === 'spelling' && genderOnly(i.wrong, i.right, rules) ? 'gender' : i.category;
        // Gender tips end with how to tell the noun's gender if the model left it out.
        const noun = bareText(i.right).split(' ').pop();
        const tip =
          category === 'gender' && !rules.nouns.explainsGender.test(i.tip) ? `${i.tip.trim()}${rules.nouns.hint(noun)}` : i.tip;
        return { category, wrong: i.wrong, right: i.right, tip: tip.slice(0, 260) };
      })
      .slice(0, 4);
    const corrected = issues.length && c.corrected && bareText(c.corrected) !== bareText(item.answer) ? c.corrected : undefined;
    const alternative =
      (c.meaning === 'correct' || options.keepMeaning) &&
      c.alternative &&
      ![item.answer, item.model, corrected ?? ''].some((s) => bareText(s) === bareText(c.alternative!))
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
async function callClaude(key: string, system: string, user: string, tool: Tool, maxTokens: number) {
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
  /** The language being learned: its code */
  language?: string;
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
  const rules = rulesFor(body.language);
  try {
    if (body.mode === 'translation') return await checkTranslation(key, body, rules);
    if (body.mode === 'prompts') return await writePrompts(key, body, rules);
    if (body.mode === 'keywords') return await findKeywords(key, body, rules);
    if (body.mode === 'sentences') return await checkSentences(key, body, rules);
    return await checkReading(key, body, rules);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
}

async function checkReading(key: string, body: Body, rules: LanguageRules): Promise<Response> {
  const story = body.textId ? loadStories(rules).get(body.textId) : undefined;
  if (!story || typeof body.answers !== 'object' || !body.answers) return json({ error: 'Unknown text.' }, 400);
  const items = itemsFor(story, body.answers);
  if (!items.length) return json({ checks: {} });
  const system = rules.ai.reading({ level: story.level, narrator: story.retelling.narrator });
  const input = await callClaude(key, system, userPrompt(items), readingTool(rules), 400 + 250 * items.length);
  return json({ checks: cleanChecks(input, items, rules) });
}

// ---------- Writing exercise: translations ----------

interface TranslationRequest {
  topic?: string;
  addon?: string;
  english?: string;
  /** The learner's translation of `english` */
  translation?: string;
}

const translationTool = (rules: LanguageRules) => ({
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
            category: categoryEnum(rules),
            wrong: { type: 'string' },
            right: { type: 'string' },
            tip: { type: 'string' },
            hint: { type: 'string' },
            tense: { type: 'string', enum: ['', ...Object.keys(rules.grammar.hintTenses)] },
            verb: { type: 'string' },
            forms: {
              type: 'object',
              properties: Object.fromEntries(rules.grammar.persons.map((p) => [p, { type: 'string' }])),
              required: [...rules.grammar.persons],
            },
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
}) as unknown as Tool;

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
export function cleanHints(
  raw: { issues?: RawHintIssue[]; pattern?: string },
  kept: { wrong: string; right: string }[],
  rules: LanguageRules,
) {
  const { persons, hintTenses } = rules.grammar;
  const rights = (raw.issues ?? []).map((i) => bare(i.right, rules)).filter((r) => r.length >= 2);
  const givesAway = (s: string) => rights.some((r) => ` ${bare(s, rules)} `.includes(` ${r} `));
  const hints = kept.map((k) => {
    const src = (raw.issues ?? []).find((i) => i.wrong === k.wrong && i.right === k.right);
    if (!src) return {};
    const hint = src.hint && !givesAway(src.hint) ? src.hint.slice(0, 220) : undefined;
    const tense = src.tense && Object.hasOwn(hintTenses, src.tense) ? src.tense : undefined;
    const forms = src.forms && persons.every((p) => typeof src.forms![p] === 'string' && src.forms![p].trim()) ? src.forms : undefined;
    const conjugation =
      tense && src.verb && forms ? { verb: src.verb.trim().toLocaleLowerCase(rules.code).slice(0, 30), tense, forms } : undefined;
    return { hint, tense, conjugation };
  });
  const pattern = raw.pattern && !givesAway(raw.pattern) ? raw.pattern.slice(0, 200) : undefined;
  return { hints, pattern };
}

async function checkTranslation(key: string, body: Body, rules: LanguageRules): Promise<Response> {
  const english = body.english?.trim().slice(0, 240);
  const translation = body.translation?.trim().slice(0, 300);
  if (!english || !translation) return json({ error: 'Send english and translation.' }, 400);
  const { topics, addons } = loadWriting(rules);
  const topic = topics.find((t) => t.id === body.topic);
  const addon = addons.find((a) => a.id === body.addon);
  // The translation goes in a tag named for its language: <spanish>…</spanish>
  const tag = rules.name.toLowerCase();
  const input = (await callClaude(
    key,
    rules.ai.translation({ topic, addon }),
    `<english>${english.replace(/</g, '‹')}</english>\n<${tag}>${translation.replace(/</g, '‹')}</${tag}>`,
    translationTool(rules),
    900,
  )) as RawCheck | undefined;
  const item: Item = { id: 't', part: 'story', paragraph: '', question: '', model: '', answer: translation };
  const cleaned = cleanChecks({ checks: input ? [{ ...input, id: 't' }] : [] }, [item], rules, { keepMeaning: true }).t as
    | { issues: { wrong: string; right: string }[] }
    | undefined;
  if (!cleaned) return json({ error: 'The AI check failed.' }, 502);
  const { hints, pattern } = cleanHints(input as { issues?: RawHintIssue[]; pattern?: string }, cleaned.issues, rules);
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
} as unknown as Tool;

async function writePrompts(key: string, body: Body, rules: LanguageRules): Promise<Response> {
  const topic = loadWriting(rules).topics.find((t) => t.id === body.topic);
  if (!topic) return json({ error: 'Unknown topic.' }, 400);
  const count = Math.min(Math.max(body.count ?? 5, 1), 5);
  const avoid = (body.avoid ?? []).slice(0, 60).map((s) => String(s).slice(0, 160));
  const input = (await callClaude(
    key,
    rules.ai.writingPrompts(topic),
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

const keywordsTool = (rules: LanguageRules) => ({
  name: 'report_keywords',
  description: `Report the key words of each sentence with their ${rules.name} dictionary form.`,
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
              lemma: { type: 'string' },
              pos: { type: 'string', enum: ['noun', 'verb', 'adjective', 'adverb'] },
              gloss: { type: 'string' },
            },
            required: ['text', 'lemma', 'pos', 'gloss'],
          },
        },
      },
    },
    required: ['sentences'],
  },
}) as unknown as Tool;

/**
 * For each English sentence a learner wrote, its key words (nouns, verbs,
 * adjectives, adverbs) with their dictionary form in the language for this context:
 * the infinitive for verbs, the singular for nouns, the masculine singular for
 * adjectives. The learner taps one to see it; the conjugated or agreeing form
 * is left for them to work out.
 */
async function findKeywords(key: string, body: Body, rules: LanguageRules): Promise<Response> {
  const sentences = (body.sentences ?? []).slice(0, 5).map((s) => String(s).trim().slice(0, 240));
  if (!sentences.length || sentences.some((s) => !s)) return json({ error: 'Send sentences.' }, 400);
  const input = (await callClaude(
    key,
    rules.ai.keywords,
    sentences.map((s, i) => `<sentence n="${i + 1}">${s.replace(/</g, '‹')}</sentence>`).join('\n'),
    keywordsTool(rules),
    250 + 220 * sentences.length,
  )) as { sentences?: { text: string; lemma: string; pos: string; gloss: string }[][] } | undefined;
  const keywords = sentences.map((s, i) =>
    (input?.sentences?.[i] ?? [])
      .filter((k) => k && typeof k.text === 'string' && typeof k.lemma === 'string' && k.lemma.trim())
      .filter((k) => s.toLocaleLowerCase('en').includes(k.text.toLocaleLowerCase('en').trim()))
      .filter((k) => ['noun', 'verb', 'adjective', 'adverb'].includes(k.pos))
      .slice(0, 8)
      .map((k) => ({
        text: k.text.trim().slice(0, 40),
        lemma: k.lemma.trim().toLocaleLowerCase(rules.code).slice(0, 40),
        pos: k.pos,
        gloss: String(k.gloss ?? '').slice(0, 60),
      })),
  );
  return json({ keywords });
}

// ---------- Unit checks: sentences written to a prompt ----------

const sentencesTool = (rules: LanguageRules) => ({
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
                  category: categoryEnum(rules),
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
}) as unknown as Tool;

/**
 * A unit check's writing part: each sentence the learner wrote to a prompt,
 * checked for what the unit tests (does it use the form, correctly?) and for
 * any other mistakes, each marked as touching what's tested or not. The app
 * decides from that whether a sentence passes; the AI doesn't score.
 */
async function checkSentences(key: string, body: Body, rules: LanguageRules): Promise<Response> {
  const all = loadUnitChecks(rules);
  const items = (body.items ?? [])
    .slice(0, 8)
    .map((i) => ({ item: all.find((x) => x.id === i.id && x.part === 'write'), sentence: String(i.sentence ?? '').trim().slice(0, 300) }))
    .filter((i): i is { item: UnitCheckItem; sentence: string } => !!i.item && !!i.sentence);
  if (!items.length) return json({ checks: [] });
  const input = (await callClaude(
    key,
    rules.ai.sentences,
    items
      .map(
        (i, n) =>
          `<item n="${n + 1}"><prompt>${i.item.text}</prompt><form>${i.item.form}</form><sentence>${i.sentence.replace(/</g, '‹')}</sentence></item>`,
      )
      .join('\n'),
    sentencesTool(rules),
    300 + 300 * items.length,
  )) as { sentences?: unknown[] } | undefined;
  const results = Array.isArray(input?.sentences) ? input.sentences : [];
  const checks = items.map((i, n) => {
    const r = (results[n] ?? {}) as Record<string, unknown>;
    const issues = (Array.isArray(r.issues) ? r.issues : [])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .filter((x) => Object.hasOwn(rules.issues.categories, String(x.category)))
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
