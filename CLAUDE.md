# Codify

A gamified learning platform: a student app (Angular 21 + Ionic, PWA and
Capacitor), an admin app (Angular 21 + Bootstrap) and a NestJS API on
Postgres (Prisma) and Redis. Nx monorepo, pnpm 10.28.0.

## Layout

- `apps/student` — learner app, :4201. `apps/admin` — staff app, :4202.
  `apps/api` — API, :3000 under `/api`.
- `libs/ui-ionic` — student design system. `libs/ui-bootstrap` — admin
  design system, plus the lesson block renderer both apps use.
- `libs/i18n` — strings in `src/strings/{en-US,pt-BR}/*.json`.
- `libs/api-client` — typed HTTP clients; `libs/domain`,
  `libs/gamification-engine`, `libs/billing`, `libs/lesson-schema` — shared
  rules; `libs/auth`, `libs/ui-core`, `libs/ui-tokens`, `libs/avatar-art`.
- `prisma/` — schema and migrations. `tools/scripts` — seeds, checks and
  browser probes. `tools/content` — the launch course catalog.
- `docs/NN-*.md` — the specification, kept "as built". `docs/runbooks/` —
  release checklist and status handovers.

## Commands

Nx needs `NX_IGNORE_UNSUPPORTED_TS_SETUP=true`; the `pnpm nx` script sets
it. Add `NX_DAEMON=false` if a run hangs on "waiting for another nx process".

```sh
pnpm db:up                                  # Postgres + Redis (OrbStack must be running)
pnpm dev                                    # api + admin + student
pnpm nx test <project> --testPathPatterns=<name>
pnpm nx lint <project>
pnpm nx build <project>
node tools/scripts/check-i18n-keys.mjs      # every used key exists in both locales
pnpm prettier --write <files>
```

Projects: `api`, `student`, `admin`, `ui-ionic`, `ui-bootstrap`, `i18n`,
`api-client`, `domain`, and the other libs by folder name.

## Verifying a change

A green build is not proof the app works. After each piece of work:

1. Run the tests and lint of every project touched, the i18n key check,
   and a production build of the app touched.
2. Open the change in a browser and use it. Check the console and failed
   requests, on a phone width (390) and a wide one (1280).
3. Report what was run and what was only covered by unit tests.

`BROWSER-TESTS.md` is the manual acceptance list. Tick an item only after
doing it; note how when a step was simulated.

## Rules

### Code

- Angular: standalone components, signals, `OnPush`, `inject()`. Relative
  imports end in `.js`.
- Ionic keeps tab pages mounted. Load in the constructor, and refresh in
  `ionViewWillEnter` only when something changed (`staleOnReentry` in
  `apps/student/src/app/platform/mutation-tracker.ts`). A plain tab hop
  must not spend API requests.
- No user-visible text in templates: every string goes through i18n, in
  both en-US and pt-BR (lint rule `codify/no-raw-template-text`).
- Rewards shown to the learner go through `RewardOrchestrator` (lint rule
  `codify/rewards-through-orchestrator`). The server is the authority on
  XP, coins and completion; the client never awards.
- Reuse the design-system component before styling a page by hand; a
  pattern used twice belongs in `libs/ui-ionic` or `libs/ui-bootstrap`.
- When behaviour changes, update the matching `docs/NN-*.md` in the same
  change.
- Format with Prettier. The probes in `tools/scripts/probes` are dense on
  purpose; leave their formatting alone.

### Product

- No countdown timers anywhere. Show a plain date or weekday.
- Identity is the pet: no human avatars, no provider profile photos. Pet
  nicknames are never shown on public lists (League, Friends).
- No paid randomness.
- Minimum age is 12; the date of birth gate is not skippable.
- A learner must be able to read, complete a lesson and change their look
  offline; writes queue and replay.

### API

- The API imports shared libs through `resolve.alias` in
  `apps/api/webpack.config.js`. To use another `@codify/*` lib, add an
  alias there; do not add it to `apps/api/package.json`.
- After any schema change: add a migration, run `pnpm prisma:generate`,
  rebuild and restart the API. A stale client fails at runtime, not at
  build.
- "Nothing yet" is not an error: answer 204 or an empty list, not 404, for
  requests the app makes on every start.
- Rate limits live in `apps/api/src/app/common/throttling`. Size them
  against real request counts (a cold start is about 21 requests).

### Git

- Commit and push only when asked. Conventional commit subjects
  (`feat(student): …`, `fix(api): …`, `docs: …`).
- A push to `master` runs CI, Storybook and the staging deploy.
- `master` is not release-ready until `docs/runbooks/release-checklist.md`
  is worked through. Say so plainly in any status report.
- Resetting the dev database needs an explicit yes.

## Dev environment

- `.env` needs `ALLOW_DEV_AUTH=true`. Sign-in is a role picker; API calls
  take `Authorization: Bearer dev-token-<name>` (`dev-token-admin`,
  `dev-token-student`, or `dev-token-student<N>` for a fresh learner).
- Stripe, RevenueCat, Judge0, FCM and the AI grader run as dev stubs.
  Without `JUDGE0_URL`, Python exercises run only with `DEV_PYTHON_PATH`
  (an absolute path to python3; no sandbox, dev machines only).
- Seed a clean database through the admin API:
  `seed-shop.mjs`, `seed-demo-course.mjs`, `seed-soft-skills-course.mjs`,
  `seed-launch-courses.mjs` (`--skip-python` without `DEV_PYTHON_PATH`),
  `seed-dev-plan.mjs` (all in
  `tools/scripts`).
- `pnpm audit` high/critical advisories fail CI (`node infra/ci/audit-check.mjs`);
  fix them with an `overrides` entry in `pnpm-workspace.yaml`.
- A new learner has about 75 coins; the cheapest habitat costs 250. Top up
  coins in the database to test a purchase, as the probes do.

## Where to look

- Current status and pending work: the newest `docs/runbooks/status-*.md`.
- Planned UX, engagement and fun work: `docs/improvements/README.md`. To run
  improvement N (`/improve N`), follow that README and the item's brief.
- What must be true before launch: `docs/runbooks/release-checklist.md`.
- Who owns which component: `docs/19-component-ownership.md`.
