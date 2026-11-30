# 17 — AI-prompt grading + scenario lessons (Phase 12)

The two differentiator content types: rubric-graded free-text answers
(`AI_PROMPT`) and branching dialogue (`SCENARIO`). Both plug into the same
lesson player + reward pipeline as readings/quizzes/exercises.

## AI-prompt grading

A prompt has a **rubric** — a list of weighted criteria. Two grading layers:

- **Deterministic** (`@codify/domain` `ai-grading.ts`): `keyword` (any/all),
  `regex` (fail-closed), `minWords` / `maxWords`. Instant, testable.
- **LLM** (`AI_GRADER` seam): `llm` criteria reach a provider — a real model
  (Claude) in prod, the deterministic `DevHeuristicGrader` locally (checks the
  response covers the criterion's `concepts`). So the full grade → reward loop
  runs offline, instantly, reproducibly — the "3s p95" target is trivially met.

`scoreRubric` does the weighted scoring + pass decision (≥ `passThreshold`).

Flow: student writes an answer → `POST /ai-prompts/:id/submit` → deterministic
criteria graded in-process, `llm` criteria via the provider, merged in rubric
order, weighted-scored. A first pass grants `AI_PROMPT_PASS` (gamification
pipeline + lesson completion + quests/badges). Guards: 1 submission / 3s,
`maxAttempts`, and an identical-response cache (no re-grade). The student view
exposes rubric **labels only** — never the keyword/regex/concept config.

Admin authors the rubric (`/lessons/:id/ai-prompt`) and can **preview** — grade
a sample answer through the exact student pipeline.

**LLM failure policy.** In production (`NODE_ENV=production`) a failed model
call (timeout, API error, missing tool call, a criterion without a grade) is
**never** answered by the heuristic: the submit returns
`503 { code: "GRADER_UNAVAILABLE", retryAfter: 30 }` with a `Retry-After`
header, no `AiSubmission` row is written (the attempt doesn't count), nothing
is cached and no reward is granted. The student app shows a translated "the AI
grader is busy, nothing was recorded, try again in N s" message
(`student.runner.errors.graderUnavailable`). Outside production the heuristic
fallback stays (graded `HEURISTIC`, never cached) so dev/staging keep working
with a flaky or missing key.

## Scenario lessons

A scenario is a directed graph of dialogue nodes; each choice either advances
(`to`) or ends the scenario (`ending` + `outcome`). `@codify/domain`
`scenarios.ts` owns the pure logic:

- `validateScenario` — author-time checks (start exists, every target
  resolves, at least one ending).
- `walkScenario` — replay a student's choice path → `valid / path / depth /
completed / outcome`.
- `scenarioMaxDepth` — longest reachable branch (cycle-safe).

The API validates author graphs and replays student paths with the **same**
functions, so authoring and runtime never drift. The graph _is_ the content —
`GET /lessons/:id/scenario` returns it; the `ScenarioRunner` walks it
client-side and `POST /scenarios/:id/complete` records each play-through. The
**first** completion grants `SCENARIO_COMPLETE`; scenarios are replayable
(later runs recorded, no double reward).

## Verification

- `phase-12b-ai-grading.mjs` (13) — mixed rubric, preview, hidden config,
  weak→FAIL w/ breakdown, strong→PASS+reward+lesson-complete, cache, rate
  limit, grade < 3s.
- `phase-12c-scenarios.mjs` (11) — invalid graph → 400, 2-deep completion +
  reward, replay without double reward, invalid path → 400.
- `phase-12-browser.mjs` (9) — AiPromptPlayground (rubric checklist lights up,
  pass) + ScenarioRunner (branch to ending, outcome) in the student player.
- `seed-soft-skills-course.mjs` — the 4-scenario "Soft Skills 101" dogfood
  course (acceptance #3).
- 69 domain unit tests; 7 builds + 13 test projects green; drift-free.

## Deferred

- **Structured rubric / visual scenario-graph builders** — admin editors use
  validated JSON for the rubric + graph (consistent with the exercise editor);
  drag-and-drop builders are a future enhancement.

## Learner-facing text and judge-only notes (2026-11)

- `contextText` is shown to the learner above the answer box and is also
  sent to the judge. It must never describe what a good answer contains.
- Grading guidance belongs in `AiPrompt.graderNotes` (admin editor:
  "Grading notes"). It is sent to the judge inside `<grading_notes>`, is
  part of the grade-cache key, is translatable (`AI_PROMPT.graderNotes`)
  and is never part of a learner response. A criterion's `config` is not
  served to learners either.
- The one-line explanation under each criterion is written in the locale
  the learner is served: the deterministic checks (`detailLanguageFor`,
  English or Portuguese) and the judge, which is told the task's locale.
