# Review plan — November 2026

Requested by the product owner on 2026-11-30, to be carried out in this
order without further sign-off. Each phase ends with the checks named in it
and with its results written into the last section of this file.

**Standing rule (from this request):** everything is written in English
first and then translated to Portuguese. English is the source; pt-BR is a
translation.

## Phase 1 — Courses in English first

The six launch courses (docs/20) were authored in pt-BR. Make English the
source and Portuguese the translation.

1. Tooling (`tools/content`): a course is `courses/<slug>.mjs` (English)
   plus `courses/pt-BR/<slug>.mjs`; English slugs, concept ids and exercise
   function names; a parity check so a translation cannot drift from its
   source; the seed creates courses with source locale `en-US` and stores
   the translations through the Translations API.
2. API: exercises (starter code, test names), AI prompts (task, context,
   rubric) and scenarios (dialogue) become translatable, are delivered in
   the learner's locale and graded with the rubric of that locale. Without
   this a pt-BR learner would get English scenarios and tasks.
3. Content: write the English source of each course and bring the
   Portuguese file to exact structural parity.

Done when: `seed-launch-courses.mjs --check` passes for source and
translation; the seed creates the six courses on a clean database; a pt-BR
learner and an en-US learner each get every lesson type in their language.

## Phase 2 — General review

Correctness and robustness of the whole project before the first release:
billing and entitlements, the gamification ledger and idempotency, offline
sync, account lifecycle, notifications scheduling, jobs, data integrity,
CI/infra configuration, operator documentation. Every finding is confirmed
by a reproduction or a code trace before it is fixed; each fix carries a
test.

## Phase 3 — Security review

Authentication, authorisation on every route (including object ownership
and paywalled or unpublished content), input handling, the code-execution
path, billing abuse, privacy (LGPD, minors), HTTP hardening, secrets and
the supply chain. Findings are confirmed against a local instance, fixed
with a regression test, and docs/14 is updated where behaviour changes.

## Phase 4 — UX review

The student app on a phone and a desktop, in both languages, through
onboarding, every lesson type, the paywall, profile and settings; the admin
app through authoring and operations. Broken flows, missing feedback and
states, layout and translation problems, accessibility of the lesson flow.

## Phase 5 — Improvements

A final pass for what the first four phases showed to be worth improving
and is small enough to do safely now. Larger ideas are recorded here as
recommendations instead of being built.

## How the work is checked

- Lint, type check and unit tests for every project touched; the course
  content check; the i18n key check; `nx format:check`.
- The API booted against a local database with the six courses seeded, and
  the fixes exercised through it.
- Nothing is merged to `master`: all commits go to the working branch.

## Results

### Phase 1 — done (2026-11-30)

- The six courses (160 lessons) are English-first: `courses/<slug>.mjs` is
  the source and `courses/pt-BR/<slug>.mjs` the translation, with English
  slugs, concept ids and exercise function names. Exercise test data and
  reference solutions are shared by both languages, so a pt-BR learner
  writes the same function and returns the same values as an en-US one.
- The check validates the source, each translation on its own and their
  parity; it passes with no warnings.
- The API serves exercises, AI prompts and scenarios in the learner's
  locale and grades with that locale's rubric (docs/11 §3).
- Verified on a clean local database: both seeds runs succeed, 34 exercises
  pass on the code runner, the 16 AI-graded lessons accept the good sample
  and reject the weak one in both languages, and a learner of each locale
  gets every lesson type in their language.
- Left as it is: categories, plans, badges, items and quests still keep
  their column text in pt-BR, the API's default locale, with English
  stored as a translation. Making English the column language for those is
  a data migration of its own; it is listed under Phase 5.
