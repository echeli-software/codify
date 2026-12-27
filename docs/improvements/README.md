# Improvement backlog

Ten self-contained briefs for the layout, lessons, engagement and fun of the
student app. Each is sized for one session. Written 2026-12-27, after the
fun and engagement round
([design](../superpowers/specs/2026-12-27-fun-engagement-design.md)).

Run one in a new session with `/improve 4`, or by asking to "run
improvement 4".

| #   | Brief                                                      | Size | Touches                | Status               |
| --- | ---------------------------------------------------------- | ---- | ---------------------- | -------------------- |
| 1   | [Reward and completion card](01-reward-completion-card.md) | S    | lesson page, overlays  | Done                 |
| 2   | [Today on desktop](02-today-desktop-layout.md)             | S    | Today                  | Done                 |
| 3   | [Today on phones](03-today-phone-declutter.md)             | S    | Today                  | Done                 |
| 4   | [Quiz hints](04-quiz-hints.md)                             | L    | schema, admin, lessons | Ready                |
| 5   | [Reopening a finished quiz](05-finished-quiz-review.md)    | M    | API, lesson page       | Done                 |
| 6   | [Rewards for reviews](06-review-rewards.md)                | M    | API economy, reviews   | Ready                |
| 7   | [All daily quests done](07-all-quests-done.md)             | S    | Today, pet             | Ready (free version) |
| 8   | [Shop savings goal](08-shop-savings-goal.md)               | M    | API, shop, Today       | Ready                |
| 9   | [Pet personality and growth scene](09-pet-personality.md)  | L    | pet art, overlays      | Ready, after 1       |
| 10  | [Weekly recap in the app](10-weekly-recap.md)              | M    | API, Today, new page   | Ready                |

Statuses: `Ready`, `Needs …`, `In progress (branch)`, `Done (commit)`.

Suggested order: 1, 3, 2, 5, 4, 7, 9, 10, 8, 6. Items 1, 4, 5 share
`lesson.page.ts`, and items 2, 3, 7, 8, 10 share the Today page: do not run
two from the same group at the same time.

The findings in 1 to 5 were seen in the app. Items 6 to 10 are ideas: nobody
has measured that they bring learners back.

## How to run a brief

1. **Check the tree.** `git status`. If there are uncommitted changes you did
   not make, leave them alone and work in a git worktree off `origin/master`
   (`pnpm install`, `pnpm prisma:generate`, `NX_DAEMON=false`). Otherwise branch from `master` as `feat/improve-NN-<slug>`. A worktree has only what is committed: if these briefs are missing there, read them from the main checkout.
2. **Check that the brief is still true.** Reproduce the problem in the app
   and open the files it names. Code moves; the brief does not. If the
   problem is gone, set the status to Done and stop.
3. **Settle open decisions first.** If the status is "Needs …" or the brief
   has a "Decide first" section, ask David those questions before writing
   code. Everything under "Design" is a recommendation that can be followed
   without asking.
4. **Build it**, following `CLAUDE.md`. Write the failing test first where the
   behaviour can be tested.
5. **Verify** as in `CLAUDE.md`: tests and lint of every project touched, the
   i18n key check, production builds, then the browser at 390 and 1280 px in
   en-US and pt-BR, with the console and failed requests checked.
6. **Update** the docs the brief lists, `BROWSER-TESTS.md`, and the status in
   the table above.
7. **Report** what was run and what only unit tests cover. Commit, merge and
   push only when David asks.

## Rules that bite here

- The server alone awards XP, coins and completion. Rewards are shown through
  `RewardOrchestrator`.
- No countdowns, no paid randomness, no sad or guilt-tripping pets.
- Never show the right answer to a question the learner can still answer.
- A cold start is about 21 API requests. Do not add one: extend
  `GET /gamification/summary` instead when Today needs more data.
- Lessons and look changes must work offline.
- Every animation needs a reduced-motion version; every sound goes through
  `SoundService`, which respects the mute setting.
- Pet nicknames never appear on public lists.

## Not covered

Failing coding exercises, League, Friends and Profile were never reviewed.
Review the coding exercise flow next: getting stuck there is a likely place
to quit. Testing with about five real learners would also tell more than
another walkthrough.
