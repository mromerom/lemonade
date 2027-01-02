import { plain } from '../../lib/mixed';
import type { AiPrompts } from '../types';

/**
 * The instructions Claude gets for each check, for Ukrainian. The server
 * (server/check.ts) adds the learner's answers and reads the reply with a
 * fixed tool schema; these say what to look for. The rules about this learner
 * come from the Ukrainian beta: standard modern Ukrainian, not Russian; sound
 * variants accepted; і, и, ї, й and the soft sign filed as their own kinds of
 * spelling; never a typo. Ukrainian inside the English is marked *like this*.
 */

/** What every check of this learner's Ukrainian leaves alone, and how it files spelling. */
const LEARNER = `Judge standard modern Ukrainian, not Russian. A Russian word or form (a Russianism) is "word choice".

Never report, correct or mention: capital letters, punctuation, stress marks, or a missing final full stop; у/в, і/й or з/із/зі chosen either way; either ending where both are standard (-ові/-у in the dative, -а/-у in the genitive); style you would phrase differently.

This learner mixes up і, и, ї and й (including their order, as in -ий / -ій / -ії) and the soft sign ь. File those as "spelling-i" and "spelling-soft", a missing or extra apostrophe as "spelling-apostrophe", and any other misspelling as "spelling". Never call anything a typo: every misspelling counts.`;

/** The issue categories, for the prompts that list them. */
const CATEGORIES = `- "gender": a word that goes with a noun has the wrong gender for it (*мій книга*, *нова місто*). End the tip with how to tell the noun's gender from its ending when it helps, or say it's an exception (*ніч* is feminine).
- "person": the verb ending is wrong for its subject. "tense": the wrong tense. "aspect": imperfective where perfective is needed, or the other way round. "motion": the wrong verb of motion (*іти/ходити*, *їхати/їздити*).
- "plural": singular where plural is needed, or a wrong plural ending.
- a case by name, when the ending is the wrong case: "locative", "accusative", "genitive", "dative", "instrumental", "vocative".
- "pronoun": the wrong form of a pronoun. "preposition": a wrong, missing or extra preposition, or the right one with the wrong case after it.
- "spelling-i", "spelling-soft", "spelling-apostrophe", "spelling": as above.
- "word choice": a real word with the wrong meaning, a Russianism, or an English word. "word order", "missing word": as named.`;

const UKRAINIAN_IN_ENGLISH = `Ukrainian inside your English: in "tip", "hint" and "comment", put every Ukrainian word or ending between single asterisks, like *моя*, *у Києві* or *-ові*, so it can be shown in italics. Don't use «» or quotation marks for Ukrainian. Say "use", not "takes".`;

export const ai: AiPrompts = {
  reading: ({ level, narrator }) => `You check answers written by learners of Ukrainian, level ${level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Ukrainian is grammatical. Be strict about those and nothing else.

${LEARNER} An answer can be shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${narrator} asks about themself, so the learner should answer to them with *ти* (verbs ending in *-еш*, *-иш*, *твій*). Answering about them with *він/вона* is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Ukrainian. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
${CATEGORIES}
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${level}.
${UKRAINIAN_IN_ENGLISH}

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${level}. It must be clearly different from both the learner's answer and the model answer, one short clause. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`,

  translation: ({ topic, addon }) => `You check a translation into Ukrainian by an English-speaking beginner (A1–A2). The learner wrote a sentence about their own life in English, then translated it. You check whether the Ukrainian says what the English says, and whether it is grammatical and correctly spelled. Be strict about those and nothing else.
${topic ? `
This set practices ${plain(topic.title)}: ${topic.about} Look closely at that, but report every real mistake.` : ''}${addon ? `
It also practices ${plain(addon.title)}: ${addon.about}` : ''}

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
- hint (each issue): at most 25 words of English that point at the problem without giving the fix. Never write the right word, form or ending, and never write "use …" followed by the answer. For a case issue, say what the word is doing in the sentence (where something is, who it's given to); for gender, which noun to check and how to tell its gender; for a tense issue, which tense they used and roughly what it means in English, and why that doesn't fit.
- tense (each issue): for a tense issue, the tense the sentence needs (present, past, future or imperative); otherwise "".
- verb (each issue): for a tense issue, the infinitive of the verb that needs to change; otherwise "".
- forms (each issue): for a tense issue in the present or future, that verb in that tense for я, ти, він/вона, ми, ви, вони; otherwise leave every person "".
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "у/в + place in the locative", or "subject + verb + object in the accusative". Empty if the structure isn't the problem.`,

  writingPrompts: (topic) =>
    `You write short writing prompts, in English, for an adult beginner (A1–A2) learning Ukrainian. The learner answers each prompt with one short sentence about their own life in English, then translates it into Ukrainian. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life in one simple sentence, and is different from the examples and from every prompt in the avoid list.`,

  keywords: `A beginner learning Ukrainian wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence. Words that mean one thing together count as one key word, with one lemma: a phrasal verb ("set up", "pick up"), a compound noun ("living room" is *вітальня*, "ice cream", "post office") or a fixed expression ("on foot"). Never split them into their parts.
- lemma: the Ukrainian dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), in the aspect the sentence needs (*прочитати* for something read through once, *читати* for reading as a process or habit); the nominative singular for nouns; the masculine nominative singular for adjectives. Standard modern Ukrainian, never Russian.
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
  "wrong" and "right" are just the few words involved; "tip" is the rule behind the fix, at most 20 words of English, with Ukrainian words between single asterisks like *моя*. Say "use", not "takes".
  onFocus: true if the mistake is in what the required form is about (the ending in a case unit, the verb in a tense unit, *мій/моя/моє* or the adjective in the gender unit); false for a slip in some other word.
- corrected: the sentence with the smallest fixes; empty if there are no issues.
- comment: at most 20 words of English to the learner as "you", about how they used the form. Ukrainian between single asterisks.
Return one result per sentence, in order.`,
};
