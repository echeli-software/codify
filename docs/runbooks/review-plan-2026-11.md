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

### Phases 2 and 3 — general and security review (2026-11-30)

Done by reading the code and probing a local API seeded with the six
courses. What was checked:

- **Authorisation on every route** (256 handlers): each is public on
  purpose, role-gated, or scoped to the caller. A student token gets 403 on
  every staff route and 404 on unpublished courses, modules, lessons and
  bundles.
- **Paywall and answer keys**: a non-subscribed student gets 402/403 on a
  paid lesson, its offline bundle, exercise, AI prompt and scenario, by
  lesson and by id; free lessons are served without quiz keys,
  explanations, hidden tests or solutions; the public translation resolver
  serves no lesson body and nothing of exercises, prompts or scenarios.
- **Cross-user access**: another student's submission and notification
  answer 404; anonymous requests answer 401.
- **Input and output**: no interpolated raw SQL (the one `Prisma.raw` takes
  values from a fixed table); HTML sinks limited to sanitised highlighting
  and allow-listed embed URLs; web-push endpoints allow-listed; certificate
  SVG escaped; CORS refuses unknown origins; helmet headers present.
- **Supply chain and containers**: no secrets committed; workflows declare
  permissions and do not use `pull_request_target`; the API image runs as
  `node`, the static images on unprivileged nginx; `pnpm audit --prod` is
  clean after the `effect` pin.
- **Whole-repo gate**: lint, type check and tests pass for all 15
  projects.

Found and fixed:

- **Exercise test cases lost nested objects** (earlier in this round).
- **The grading guide was shown to learners.** The launch courses kept
  "what a good answer contains" in `contextText`, which the app displays.
  It now travels as judge-only notes (docs/17).
- **New courses took the author's UI language as their source.** They now
  default to English, in the API and the admin app (docs/11 §3).
- **The README index stopped at doc 16.**

Not checked, and still worth doing before launch: rate limits under load
(throttling was off on the local instance), the Clerk, Stripe and
RevenueCat webhook paths against real signatures, and the mobile builds.
Recommendation not applied: pin GitHub Actions to commit SHAs instead of
version tags.

### Phase 4 — UX review (2026-11-30)

The student app was walked at 390 × 844 in pt-BR and en-US with an
automated browser: today, catalog, course, every lesson type, paywall, subscription,
profile, league, friends, shop, avatar, notifications, skills, downloads
and a missing lesson. No horizontal overflow, no raw translation keys, no
console errors beyond the expected 402 and 404 responses.

Found and fixed:

- **Section headings were as large as the lesson title.** Content `h2` and
  `h3` are now one step below it.
- **Scenario choices were upper-cased** with wide letter spacing, hard to
  read for a full sentence. They now keep their case, wrap and align to
  the start (`cdf-app-button [sentence]`).
- **Criterion explanations were in English** for Portuguese learners
  ("3 words (need ≥ 40)"). They follow the learner's locale now.
- **The grading guide above the answer box** (same fix as above).
- **Mixed languages in the English catalog.** Category names were
  translated in the filter tabs and left in Portuguese on the course
  cards. Both use the translated name now.

Not covered: the admin app, desktop width, dark theme,
onboarding beyond the birth-date step and screen-reader testing.

### Phase 5 — improvements

Applied: the check and seed tooling for courses, translation parity, the
`graderNotes` rule (the check refuses grading guidance in learner-visible
context), English as the default source language.

Recorded, not built:

- Make English the column language of categories, plans, badges, items and
  quests (today pt-BR, with English as a translation). It needs a data
  migration and a change of `DEFAULT_LOCALE` semantics.
- A dedicated `graderNotes` column on `AiPrompt`, editable in the admin,
  instead of folding the notes into each `llm` instruction.
- `GET /league/last-week` answers 404 when there is no previous week, which
  logs a console error on Today; an empty 200 would be quieter.
- Plan, badge and shop item names are printed as stored in a few student
  screens (course detail, paywall, shop, profile); they should go through
  the content translation pipe like category names. Not changed here
  because the local database has none to verify against.
- Cover images for the six courses.

### Follow-up — recorded items applied (2026-11-30)

- **English is the column language** of categories, plans, badges, items,
  item categories and quests (`COLUMN_SOURCE_LOCALE`); a migration swapped
  the existing text and kept Portuguese as translations. Verified on a
  clean database: columns in English, 28 pt-BR rows, learners of each
  locale see their language.
- **`AiPrompt.graderNotes`** exists as its own judge-only field, editable
  in the admin and translatable; the seed uses it instead of folding the
  notes into rubric instructions.
- **Renovate pins GitHub Actions to commit digests**
  (`helpers:pinGitHubActionDigests`); the pins arrive as Renovate PRs.
- **Not changed, on purpose:** `GET /league/last-week` keeps answering 404
  when there is no previous week. It is a documented contract with tests
  on both sides, and the only cost is one console line. Plan, badge, quest
  and item names needed no change: the API already localises them; only
  category names are resolved by the client.

### Readiness review (2026-11-30)

A last pass over the whole product on a clean local database, with the six
courses seeded.

**Verified working**

- **Gate:** lint, type check and tests for all 15 projects; course content
  check; i18n key check; `pnpm audit --prod`; production builds of the
  API, the admin app and the student app.
- **Learner journey, end to end** (queues on, code runner on): a new
  student sets a date of birth, enrolls, and completes the free module of
  two courses: quizzes (a wrong attempt, then the right one), exercises
  (starter fails, solution passes on the runner), an AI-graded answer (weak
  sample rejected, good one accepted, in Portuguese), a scenario played to
  a good ending with a Portuguese outcome. XP and coins were credited from
  every source and a badge unlocked; the API logged no error.
- **Rate limits:** with throttling on, the quiz cooldown and the global
  limit stopped a script that went faster than a person.
- **Production guards:** the API refuses to boot in production without the
  Clerk, Stripe, RevenueCat, Judge0, R2 and e-mail settings; a Stripe
  event with a bad signature and a RevenueCat call with wrong credentials
  are rejected.
- **Student app** at 390 × 844 in pt-BR and en-US and at 1280 × 800: 22
  screens, no overflow, no raw keys, no console error beyond the expected
  402 and 404.
- **Admin app** at 1280 × 800: 23 screens, including the lesson, exercise,
  AI prompt and scenario editors.

**Found and fixed in this pass**

- The admin Gamification page showed 12 raw translation keys (settings and
  field names added after the labels were written). Labels added in both
  languages.

**Known, not blocking**

- One admin unit test (`UsersPage load error › shows the error inline and
retries`) failed once and passed on the next run: it depends on timing.
- Three component style sheets are over their 4 kB budget (warnings).
- The gamification labels are built from server keys at run time, so the
  static key check cannot see a missing one; a test tying the two lists
  together would prevent a repeat.

**Verdict.** The code is ready to go to staging. It is not ready for
production: every remaining gate is in the release checklist and outside
the repository (accounts and infrastructure, real integrations on staging,
load and restore drills, legal review of the drafts, store builds). The
first things staging will tell us that a laptop cannot: Python on the real
Judge0 image, a browser receiving a web push, and the Clerk, Stripe and
RevenueCat round trips.
