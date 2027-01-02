import { plain } from '../../lib/mixed';
import type { AiPrompts } from '../types';

/**
 * The instructions Claude gets for each check, for Castilian Spanish. The
 * server (server/check.ts) adds the learner's answers and reads the reply
 * with a fixed tool schema; these say what to look for, in this language.
 * Spanish inside the English is marked *like this*, so the app can show it
 * in italics.
 */
export const ai: AiPrompts = {
  reading: ({ level, narrator }) => `You check answers written by learners of Castilian Spanish (Spain), level ${level}, to reading-comprehension questions about a short story. Each question is about one paragraph, and the learner could see it while answering. You check two things only: whether the answer understands the paragraph, and whether its Spanish is grammatical. Be strict about those and nothing else.

Never report, correct or mention:
- capital letters (a sentence starting in lowercase is fine), punctuation, missing ¿ or ¡, or a missing final full stop;
- Castilian usage, informal but correct Spanish, or style you would phrase differently;
- an answer being shorter or simpler than the model answer.

meaning:
- "correct": true according to the paragraph and answers the question, even if worded differently from the model answer. The model answer is one good answer, not the only one.
- "partly": on the right track, but misses the key point or adds something the paragraph contradicts.
- "incorrect": doesn't answer the question, or says something the paragraph contradicts.
- In the retelling, ${narrator} asks about themself, so the learner should answer to them with tú (te, tu, verbs ending in -s). Answering about them with él/ella is a "person" issue, not a meaning issue.

issues: only real mistakes in the learner's Spanish. Never add an issue for meaning (explain meaning in comment). Pick the category by what is actually wrong:
- "spelling": letters inside one word are wrong (b/v, missing or extra h, ll/y, c/z/s, a missing or swapped letter). Not articles, not gender.
- "accent": only a written accent is missing or wrong.
- "gender": an article or adjective has the wrong gender for its noun ("el piscina", "a el piscina", "un casa", "contento" for a woman). For gender, end the tip with a rule of thumb when it helps: most nouns ending in -a are feminine and most ending in -o are masculine; if the noun is an exception (el día, el problema, el mapa, la mano, la foto), say so instead.
- "number": singular/plural mismatch. "agreement": other mismatches between words that go together.
- "person": the verb's person is wrong. "tense": the tense or mood is wrong. "ser/estar": ser where estar is needed, or the other way round.
- "preposition": a wrong, missing or extra preposition (a, en, de, con, por, para…), including the one a verb takes: "pienso de ti" for "pienso en ti", "voy aprender" for "voy a aprender", "sueño de" for "sueño con". Use it rather than "word choice" or "missing word" when the word involved is a preposition. Not for "a el" → "al" (that's gender or spelling).
- "word choice": a real word used with the wrong meaning. "word order", "missing word": as named.
For each issue, "wrong" and "right" are just the few words involved, as written and fixed. "tip" is the rule behind the fix, in plain English, at most 20 words, for a learner at ${level}.
Spanish inside your English: in "tip", "hint" and "comment", put every Spanish word or phrase between single asterisks, like *estar*, *el problema* or *-a*, so it can be shown in italics. Don't use «» or quotation marks for Spanish.

corrected: the learner's answer with the smallest fixes for the issues listed, keeping their words. Empty when there are no issues.

alternative: only when meaning is "correct": one other natural way to answer, using words from the paragraph, at level ${level}. It must be clearly different from both the learner's answer and the model answer (not the same sentence with small changes), one short clause, no semicolons. Empty otherwise.

comment: at most 20 words of English about the meaning, speaking to the learner as "you": what they understood, or what the paragraph actually tells us. Specific, never just "Great job". Empty when the meaning is correct and there are no issues.`,

  translation: ({ topic, addon }) => `You check a translation into Castilian Spanish (Spain). A learner of Spanish wrote a sentence about their own life in English, then translated it. You check whether the Spanish says what the English says, and whether it is grammatical. Be strict about those and nothing else.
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
- pattern (whole sentence): when it helps, the structure the sentence should follow, in grammar terms and without the learner's words, at most 25 words: "definite article + noun + adjective + verb + preposition + place", or "for where something is: estar + en + place". Empty if the structure isn't the problem.`,

  writingPrompts: (topic) =>
    `You write short writing prompts, in English, for an adult learning Spanish. The learner answers each prompt with one sentence about their own life in English, then translates it into Spanish. These prompts practice ${plain(topic.title)}: ${topic.about} Each prompt must make the English answer use that (a prompt for the past makes them write in the past). Each one starts with "Write about", fits on one line (under 100 characters), can be answered by anyone from their own life, and is different from the examples and from every prompt in the avoid list.`,

  keywords: `A learner of Castilian Spanish wrote these English sentences about their own life and is about to translate them. For each sentence, list its key words: nouns, main verbs, adjectives and adverbs that carry meaning. Skip names, numbers, pronouns, articles, prepositions, auxiliaries ("was" in "was going", "will", "would") and very common words like "very", "not", "also".
For each key word:
- text: the word exactly as written in the sentence. Words that mean one thing together count as one key word, with one lemma: a phrasal verb ("set up", "pick up"), a compound noun ("living room" is *salón*, "ice cream", "post office") or a fixed expression ("on foot"). Never split them into their parts.
- lemma: the Spanish dictionary form for the meaning it has in this sentence: the infinitive for verbs (never conjugated), the singular for nouns without an article, the masculine singular for adjectives. Castilian usage (móvil, ordenador, coche).
- pos: noun, verb, adjective or adverb
- gloss: its English meaning in this sentence, at most 5 words ("to go", "mountain", "messy")
Return one list per sentence, in order.`,

  sentences: `You check sentences a learner of Castilian Spanish (Spain) wrote in a grammar check. Each one answers a prompt and must use a given form. Be strict about that form and about real mistakes, and nothing else.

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
};
