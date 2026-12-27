# 6. Reviews earn XP and keep the streak

## Decided

This changes the economy. David approved these values on 2026-12-27; build
them without asking again:

| Question       | Decision                                                                             |
| -------------- | ------------------------------------------------------------------------------------ |
| XP per review  | 5 XP, for a **passed** review only (70 % or more)                                    |
| Daily limit    | 5 paid reviews a day (25 XP)                                                         |
| Coins          | None for the review. A streak milestone reached by a review still pays its own coins |
| Multipliers    | None (`flat`), so boosts do not reward saving up reviews                             |
| Streak         | A passed review counts as studying that day, also past the limit                     |
| League and pet | Both count, like other study XP                                                      |
| Daily quests   | Reviews move the XP and streak quests, never the lesson quests                       |
| Badges         | No change: no badge is unlocked by reviews in this version                           |

## Problem

Reviews show on Today but pay nothing and do not count as studying. A learner
who only reviews loses their streak, which punishes the habit that helps
memory most.

## Design

- New `XpSource.REVIEW` and `CoinSource.REVIEW` (migration): `grantReward` needs a coin source even for 0 coins. New config `earning.review: { xp: 5, coins: 0, dailyCap: 5 }`, editable in the admin. The `earning.scenarioBranch` validator requires `coins` and allows a `dailyCap` of at most 10.
- Grant inside `ReviewsService` through `GamificationService.grantReward`,
  with `countsForStreak: true` and an idempotency key built from the card id
  and its review count.
- Put the card update and the grant in **one transaction**. Today the update
  runs alone; a failure in between would lose the reward for good, because
  the card is no longer due.
- Return the reward from `POST /me/reviews/:lessonId`, and show it with `RewardOrchestrator` on the review page. Add a `review` reward kind with its own cue: reusing `quizPass` would count it as a lesson in the every-3-lessons celebration.
- A missed review pays nothing and says nothing about it.

## Where

- `apps/api/src/app/mastery/reviews.service.ts`, `reviews.dto.ts`
- `apps/api/src/app/gamification/gamification.service.ts`:
  `STUDY_XP_SOURCES` (needed for the streak week), `grantReward`
- `apps/api/src/app/gamification/gamification-config.service.ts`, plus the
  admin form that edits it
- `apps/student/src/app/pages/review.page.ts`
- `earning.scenarioBranch` is an existing reward with a daily cap to copy.

## Watch out

- If reviews are sent to `QuestsService.onEvent`, `LESSON_COUNT` counts every
  event that is not marked `repeat`. Pass `repeat: true`, or reviews complete
  lesson quests.
- Past the daily limit no XP row is written. The streak must still advance.
- "Today" is the learner's local day, not UTC.
- After the migration: `pnpm prisma:generate`, rebuild and restart the API.
- The new config key needs its type in `libs/api-client/src/lib/gamification.client.ts` and an `earning_review` label in both `admin.json` files.
- Two different reviews sent together can both pass the daily count. Lock the user row before counting.
- When the transaction is opened by the reviews service, it must also call `petGrants.flush(tx)` after the commit, as other callers do.
- The streak week is built from XP rows. With XP or the limit set to 0 in the admin, a studied day would look frozen: handle it or do not allow 0.
- A repeated request gets 409 today, so after a lost response the reward is paid but never shown. Counters must at least refresh; replaying the first answer by `Idempotency-Key` is better.

## Done when

- A passed review pays once, also when the request is repeated or sent twice
  at the same moment.
- A learner who only does reviews keeps the streak, and the day is filled in
  on Today's streak week.
- The sixth review of the day pays 0 and still counts as studying.
- Lesson quests do not move.
- `tools/scripts/drift-check.mjs` is clean.

Docs: `docs/07-gamification.md` §2, §6 and §12; `docs/10-engagement.md` §7
("Reviews pay no XP or coins" is no longer true).
