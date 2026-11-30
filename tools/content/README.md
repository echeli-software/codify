# Launch course content

The first courses of the catalog as code: one file per course in `courses/`
(English) plus its translations,
written with the helpers in `lib/blocks.mjs`. The plan they add up to is
[docs/20-launch-courses.md](../../docs/20-launch-courses.md), generated from
these files.

```sh
node tools/scripts/seed-launch-courses.mjs --check              # validate everything (no API)
node tools/scripts/seed-launch-courses.mjs --check --only <slug>  # one course while writing
node tools/scripts/seed-launch-courses.mjs --plan               # regenerate docs/20
node tools/scripts/seed-launch-courses.mjs                      # create / update in the database
```

`courses/programming-logic-with-javascript.mjs` is the reference for
structure, tone and depth.

## English first

A course is written in English (`courses/<slug>.mjs`, the source) and then
translated (`courses/pt-BR/<slug>.mjs`). The translation is the same course
in another language: same modules, lessons, blocks, quiz keys, exercise
functions and test data, rubric shape and scenario graph. Only the words
change, and it may localise examples. Change the English file first, then
mirror the change in every translation; the check fails when they drift.

## Rules the check enforces

- **One concept, one lesson.** Every lesson lists the concepts it `teaches`
  (ids like `js.variaveis`). A concept can be taught once in the whole
  catalog. `practices` and `requires` may only name concepts taught earlier
  in the course or in a course listed in `prerequisites`.
- **A module** has 3–8 lessons, opens with a reading and has at least one
  graded lesson (quiz, exercise, AI-graded answer, scenario).
- **A reading** has 90–520 words of prose, teaches 1–4 concepts and ends
  with at least one quiz. A **quiz lesson** has at least 4 questions.
- **A quiz** has an explanation that says _why_ (not "the right answer is
  B"), no line breaks in the question (put code in a `code()` block before
  it) and, across a course, the right answer spread over the positions.
- **An exercise** has instructions, at least 2 visible and 2 hidden tests, a
  reference solution that passes, a starter that does not, and ideally a
  `wrongCode` (a typical mistake) that the hidden tests catch.
- **An AI-graded answer** has at least 3 criteria, one of them `rubric.llm`,
  and two samples: `good` must pass and `weak` must fail. What a good
  answer contains goes in `graderNotes`, which only the judge reads;
  `contextText` is shown to the learner.
- **A scenario** has at least two decisions on its longest path, a good and
  a bad ending, and every ending points to a `closing()` node that explains
  the consequence.

## Rules the check cannot enforce

- **Write for a phone and a short session.** One idea per lesson, short
  paragraphs, an example before the rule. Readings are 4–7 minutes.
- **Results are compared exactly.** Avoid exercises whose answer depends on
  floating-point arithmetic (`0.1 + 0.2`, `x * 1.1`); use integers, values
  that divide evenly, or ask for rounding explicitly.
- **Test names and instructions describe behaviour**, never the
  implementation, and hidden tests cover the edges (empty input, zero,
  negatives, repeated values, accents).
- **Keyword criteria keep accents.** `validação` does not match
  `validacao`, and a stem only matches up to the first accented letter:
  `valid` finds "validação" but `funcao` and `preco` never match. Use stems
  that end before the accent (`valid`, `test`, `erro`, `func`) and, in
  `rubric.any`, list both spellings.
- **Quiz text is plain.** Questions, options and explanations are shown
  without inline markup; backticks are dropped, `**bold**` would show as
  typed.
- **Scenario outcomes are short labels** (they are shown as a badge); the
  explanation goes in the closing node.
- **An exercise only needs what was taught.** If the natural solution uses
  something a later lesson teaches, the lesson is in the wrong place.
