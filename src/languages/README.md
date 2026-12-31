# Languages

Each language Lemonade teaches is one folder here, named by its code (`es` for Spanish). The rest of the app names no language: it reads `language` from `src/languages/index.ts`, chosen once when the app starts, and the server reads the request's language from `rulesFor()` in `rules.ts`.

`types.ts` describes everything a language provides, with a comment on each field. Spanish (`es/`) is the worked example for all of it. Ukrainian (`uk/`, a beta) shows what changes for a language that works differently: cases instead of articles, its own grading, no starting-point question.

## What's in a language's folder

| File | What it holds | Who uses it |
|---|---|---|
| `rules.ts` | Grammar (persons, tenses), issue categories and their hints, how nouns show gender, spelling mix-ups, accents. No content imports. | App and server |
| `ai.ts` | The instructions Claude gets for each kind of check. | Server (through `rules.ts`) |
| `spelling.ts` | Letters learners mix up, with the explanation for each. | `rules.ts` |
| `index.ts` | The whole pack: the rules, the content, the curriculum's ladder and focus areas, interface phrases in the language, and the demo learner. | App |
| `content/` | The readings (`texts/*.txt`), the lexicon, the curriculum, the vocabulary lists, and the exercises (`exercises/`). Formats are described at the top of each file. | App, server, content check |
| `texts/` | The questions for each reading (targets), registered in `texts/index.ts`. | App |
| `demoHistory.ts`, `writingSamples.ts` | The demo learner's history and sample answers, for the testing tools (Ukrainian: `demo.ts`). | App |
| `grade.ts`, `forms.ts`, `content/forms.txt` | Ukrainian only: its own grading of typed answers, and every form of each word it uses. | App |
| `content/stress.txt` | Ukrainian only: where each word is stressed, for the "Show stress marks" setting. | App, content check |

`rules.ts` is kept apart from `index.ts` because the server can't import the content files (they're loaded with Vite's `?raw`). Anything the server needs goes in `rules.ts`.

## Adding a language

1. Copy `es/` to a folder named for the new language's code, and replace the content with the new language's: readings, lexicon, curriculum, vocabulary, exercises.
2. Rewrite `rules.ts`, `ai.ts`, `spelling.ts` and the language-specific parts of `index.ts` for the new language. TypeScript points at every field that's missing or the wrong shape.
3. Register it twice: its rules in `LANGUAGE_RULES` (`rules.ts` here) and its pack in `LANGUAGES` (`index.ts` here).
4. Run `npm run check:content`. It checks every language, each on its own, and lists what's wrong with file and line.

Settings shows a language picker once there are two languages to offer. A language with `listed: false` in its pack isn't offered there: open the app with `?lang=<code>` in the address to try it, which also saves it as the choice (and puts the picker in Settings, to switch back). Each language keeps its own learner in `localStorage` (Spanish keeps the original key, `lemonade:learner:v2`; others add their code).

## Where a language can differ

A pack can change these without touching the core (Ukrainian uses each):

- **Grading.** `grade` in the pack replaces the core's grading of typed answers (`lib/grade.ts`). Ukrainian's has no typo verdict, names every misspelling by kind, counts у/в and і/й as the same word, and knows every form of a word, so it can tell another form (*книги* for *книгу*) from a misspelling.
- **Endings that aren't graded yet.** A reading question (`endings:` in the story file) or a target (`endings`) can accept any form of the right word, or ignore only the case ending. Ukrainian A1 readings do this.
- **What a question practices.** `area:` on a reading question and `area` on a target name the issue category a mistake counts against. Spanish leaves them out: the kind of target says it.
- **Nouns' gender in the vocabulary assessment.** `nouns.marked` asks for nouns with their marker (Spanish *la playa*); off, a noun is just the word.
- **Verb forms.** `grammar.agreement` lists what a form can agree with instead of a person (the Ukrainian past: *читала*, feminine).
- **The starting point.** An empty `curriculum.placements` skips the starting-point question.
- **Levels.** Only the levels a curriculum has units in are shown (Ukrainian stops at A2).
- **Readings.** A story can have a `notice`, something to point out under it, and a prompt can be in English with the language marked (`promptLang: 'en'`).
- **Stress marks.** A pack with `stress` (a stress list and its vowels) gets a "Show stress marks" setting, and `readingMarks` in its rules lists the marks to ignore when comparing, so a copied *ка́ва* is still *кава*. Marks are added only when text is shown, and only to Lemonade's own text (the `Lang` component, `Mixed`, the reader), never to what the learner typed or the AI wrote. Choices are marked all together or not at all, and a Proofread sentence isn't marked until it's answered, so a mark never gives away an answer. The content check lists reading words with no stress.
- **The grammar of forms.** A pack with `formReadings`, a table of every form of each word (Ukrainian: `forms.ts` reading `content/forms.txt`), fills in the lexicon's forms: a form with a `lemma:` takes its `form:` or `case:` from the table, and the lexicon writes one only to choose when the table gives the form more than one reading (see the top of the Ukrainian lexicon). An adjective's or pronoun's dictionary form is shown in `grammar.dictionaryCase` with the gender it agrees in (*твій*, nominative masculine). Spanish has no table and writes them all.
- **How the text looks.** `textStyle` in the pack puts the language's text in the reading font (`readingFont`, which places stress marks over their letters) and keeps it upright (`upright`), inside English text included. Ukrainian sets both: its italic letters take cursive shapes (*т* written like *m*, *д* like *g*), which beginners read poorly. Practice reading cursive, when it comes, sets its own style.

## What the core assumes

These are built into the app, so a language that differs needs a change outside its folder:

- Issue categories: `spelling`, `meaning` and `other` always exist; `accent` if the language writes accents. Others are the language's own.
- Readings are a story and a retelling by one of its characters, with a question under each paragraph.
- The levels are CEFR's, from A1 to B1.

## Meanings of forms

Each form in the lexicon has its own English meaning, written in its `gloss:` line: *дає* is "gives", *дав* is "gave", *йому* is "(to) him". The content check stops a conjugated verb that repeats its dictionary form's meaning ("to give").

The meanings are written, not worked out from the dictionary form's meaning and the form's grammar ("to give" + present, він/вона → "gives"), although the table of forms would make that possible. That was considered and turned down, in December 2026:

- **What a learner reads would be hidden.** No file would hold "gives": to know what a card says, you'd have to run the rules in your head. Content should be readable, searchable and fixable where it's used.
- **One word would be decided in three places.** English spelling rules (*gives*, *goes*, *tries*, *stopped*), a list of irregular verbs, and overrides in the lexicon for what the rules get wrong (*to look at*, *to get up*). When a card is wrong, you'd first have to find which of them did it.
- **The app would grow an English grammar engine**, gaining special cases with each new verb: a module that only ever grows, for a job content does better.
- **It can't be checked.** The content check reads lines; it can't review what a function will say for every verb.
- **It isn't duplication.** The table holds Ukrainian grammar and the lexicon holds English meanings: different facts, each written once.

The first meanings were written by a one-off script (December 2026) from a hand-made list of English verb forms, then reviewed. A new form gets its meaning written like any other line. Pronouns can't be worked out at all: *йому* is "(to) him", not a form of "he".
