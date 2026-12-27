# Improvements round: progress

Branch `feat/improvements-round`, worktree `../codify-improvements`, off
`origin/master` at `a99d138`. Order: 1, 3, 2, 5, 4, 7, 9, 10, 8, 6. Nothing is
pushed, merged or deployed.

Own environment: database `codify_improvements`, Redis db 5, API :3100,
student :4301, admin :4302. The API runs from `node apps/api/dist/main.js`
with the worktree's `.env`; the apps from `nx serve <app> --port …` with
`--define.CODIFY_API_URL`.

| Item | State | Commit                                               |
| ---- | ----- | ---------------------------------------------------- |
| 1    | Done  | "feat(student): reward lives in the completion card" |
| 3    | Done  | "feat(student): less clutter on Today"               |
| 2    | Done  | "feat(student): Today uses the width on desktop"     |

## 1. Reward and completion card

Choices:

- All extra lines show from 768 px up; two and "+N more" below.
- Order in the card: level-up, milestone, badge, quests, invites, treats,
  boost, bonuses, coins held back, session streak, multipliers.
- Leaving within 1.5 s of the reward moves the toast to the next page. After
  that it counts as read and does not appear again.

Not verified: a real screen reader (only the live region's content).

## 3. Less clutter on Today

Choices:

- XP and coins stay in their own card (items 2 and 8 need it). Moving the
  quests above it brings the first quest onto the first screen instead.
- The level badge stays in the hero: an earlier decision (F39) put it there.
- The gap came from empty component hosts earning a flex gap: promo banner,
  cached-data chip and friends' activity now hide when empty.

Not verified: a real screen reader; offline was simulated by blocking the API.

## 2. Today on desktop

Choices:

- The side column is at least 300 px: seven streak days do not fit in a third
  of the 1024 px layout.
- A skeleton holds the streak week's place while loading, on phones too.
- A learner's reviews card arrives with the summary and moves the
  recommendations down once (layout shift 0.015); no placeholder, because most
  learners have no reviews due.

Not verified: the friends' activity block in the side column (the test learner
had a friend without shared activity).
