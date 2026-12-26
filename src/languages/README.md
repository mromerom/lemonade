# Languages

Each language Lemonade teaches is one folder here, named by its code (`es` for Spanish). The rest of the app names no language: it reads `language` from `src/languages/index.ts`, chosen once when the app starts, and the server reads the request's language from `rulesFor()` in `rules.ts`.

`types.ts` describes everything a language provides, with a comment on each field. Spanish (`es/`) is the worked example for all of it.

## What's in a language's folder

| File | What it holds | Who uses it |
|---|---|---|
| `rules.ts` | Grammar (persons, tenses), issue categories and their hints, how nouns show gender, spelling mix-ups, accents. No content imports. | App and server |
| `ai.ts` | The instructions Claude gets for each kind of check. | Server (through `rules.ts`) |
| `spelling.ts` | Letters learners mix up, with the explanation for each. | `rules.ts` |
| `index.ts` | The whole pack: the rules, the content, the curriculum's ladder and focus areas, interface phrases in the language, and the demo learner. | App |
| `content/` | The readings (`texts/*.txt`), the lexicon, the curriculum, the vocabulary lists, and the exercises (`exercises/`). Formats are described at the top of each file. | App, server, content check |
| `texts/` | The questions for each reading (targets), registered in `texts/index.ts`. | App |
| `demoHistory.ts`, `writingSamples.ts` | The demo learner's history and sample answers, for the testing tools. | App |

`rules.ts` is kept apart from `index.ts` because the server can't import the content files (they're loaded with Vite's `?raw`). Anything the server needs goes in `rules.ts`.

## Adding a language

1. Copy `es/` to a folder named for the new language's code, and replace the content with the new language's: readings, lexicon, curriculum, vocabulary, exercises.
2. Rewrite `rules.ts`, `ai.ts`, `spelling.ts` and the language-specific parts of `index.ts` for the new language. TypeScript points at every field that's missing or the wrong shape.
3. Register it twice: its rules in `LANGUAGE_RULES` (`rules.ts` here) and its pack in `LANGUAGES` (`index.ts` here).
4. Run `npm run check:content`. It checks every language, each on its own, and lists what's wrong with file and line.

With two or more languages, Settings shows a language picker. Each language keeps its own learner in `localStorage` (Spanish keeps the original key, `lemonade:learner:v2`; others add their code). `?lang=<code>` in the address opens the app in a language without saving the choice.

## What the core assumes

These are built into the app, so a language that differs needs a change outside its folder:

- Issue categories: `spelling`, `meaning` and `other` always exist; `accent` if the language writes accents. Others are the language's own.
- Nouns have a gender, shown by a marker word in the vocabulary assessment (an article in Spanish). `nouns` in `rules.ts` says which words those are and which fit each gender.
- Readings are a story and a retelling by one of its characters, with a question under each paragraph.
- The levels are CEFR's: A1, A2, B1.
