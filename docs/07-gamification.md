# 07 — Gamification

The single most important system in the product. Server is authoritative for all earning; client orchestrates the experience.

## 1. Core systems at a glance

| System         | Purpose                                                                   |
| -------------- | ------------------------------------------------------------------------- |
| XP             | Long-arc progress. Drives level. Visible everywhere.                      |
| Levels         | Unlock pet cosmetics (`Item.requiredLevel`), signal mastery.              |
| Coins          | Spendable currency for pet cosmetics in the shop (docs/08).               |
| Multipliers    | Configurable boosters (premium, course/lesson promo, streak, campaign).   |
| Streaks        | Daily-loop driver. Freezes prevent loss.                                  |
| Daily quests   | Variety + sub-daily goals.                                                |
| Badges         | Recognition for milestones.                                               |
| Leagues        | Weekly cohort competition.                                                |
| Mystery chests | Variable-reward dopamine, with **published drop tables**.                 |
| Pets           | Collectible pets from nests; invites and treats earned by studying (§16). |

## 2. Earning rules (defaults; configurable in admin)

| Action                         | XP     | Coins  | Notes                                 |
| ------------------------------ | ------ | ------ | ------------------------------------- |
| Reading lesson complete        | 10     | 5      | Once per `(user, lesson)`; idempotent |
| Quiz lesson complete           | 15     | 8      | Plus per-question bonus               |
| Quiz: perfect score            | +10    | +5     | Bonus on top; first attempt only      |
| Exercise pass (first time)     | 25     | 12     | Subsequent attempts: 0 (no farming)   |
| Exercise pass (retake)         | 5      | 2      | Cap once per day                      |
| AI prompt pass                 | 20     | 10     | Same first-time vs retake rule        |
| Scenario complete (per branch) | 10     | 5      | Cap 3 branches per scenario per day   |
| Review passed (≥ 70 %)         | 5      | 0      | Flat; 5 paid a day (docs/10 §7)       |
| Daily quest complete           | 0      | 20     | Quest defines XP separately           |
| Streak day milestone (7)       | 0      | 50     | One-time per milestone hit            |
| Streak day milestone (14)      | 0      | 100    |                                       |
| Streak day milestone (30)      | 0      | 200    |                                       |
| Streak day milestone (100)     | 100    | 500    |                                       |
| Streak day milestone (365)     | 500    | 2000   |                                       |
| Badge unlock                   | varies | varies | Per badge config                      |
| League promotion               | 50     | 100    | At week roll                          |
| League rank #1 in cohort       | +25    | +50    | At week roll, on top of promotion     |

All values are admin-editable via `Settings → Gamification defaults`. Changes are versioned in `AuditLog`.

## 3. The multiplier system (the configurable engine)

This is the user's stated requirement: premium has a configurable rate, specific courses/lessons can run promotions, streak days can also boost.

### Multiplier types (the `MultiplierKind` enum)

| Kind              | Bind to                      | Use case                                                                |
| ----------------- | ---------------------------- | ----------------------------------------------------------------------- |
| `PREMIUM_DEFAULT` | None (global)                | Paid-user default. Default value 2.00; admin can set to 1.5 or 3.0 etc. |
| `COURSE_PROMO`    | `Course`                     | "Boost engagement on the new React course: 4x coins for two weeks"      |
| `LESSON_PROMO`    | `Lesson`                     | "This capstone lesson awards 5x XP"                                     |
| `STREAK_TIER`     | `streakDaysMin` (e.g. 7, 30) | "Once you hit a 30-day streak, every reward is 1.5x"                    |
| `SURPRISE_BOOST`  | User (short-lived row)       | "Next 15 minutes 2x XP" after a lucky completion (§15, docs/10 §6)      |
| `CAMPAIGN`        | None (time-bounded)          | "Double-XP weekend" platform-wide                                       |

Each multiplier has:

- `target`: `XP`, `COINS`, or `BOTH`.
- `value`: decimal (typical 1.5 – 5.0).
- `startsAt` / `endsAt`: optional time window.
- `description`: shown in the user-facing "why am I getting Xx?" breakdown.

### Resolver rules

For any reward event, `libs/domain/multipliers.resolveMultiplier({ user, lesson, course, streak, now })` returns the effective multipliers separately for XP and Coins.

**Stacking rule**: multiplicative across categories, but only one of each category applies. Order:

1. `PREMIUM_DEFAULT` (1.0 if free user; configured value if paid)
2. `STREAK_TIER` (highest tier the user qualifies for)
3. `COURSE_PROMO` ⊕ `LESSON_PROMO` (the more specific wins; never both)
4. `CAMPAIGN` (if any active)
5. `SURPRISE_BOOST` (the user's live boost, if any)

As built: there is no `LEAGUE_PROMOTION` multiplier (not in `MultiplierKind` in the schema or `@codify/domain`). The league promotion reward is a flat grant at rollover: `GamificationConfig` `league.promotionReward` (default 50 XP + 100 coins + 1 freeze) and `league.rank1Reward` (25 XP + 50 coins), paid un-multiplied as XP source `LEAGUE_PROMOTION` / coin source `WEEKLY_LEAGUE` (§9).

Example for a 30-day-streak premium user doing a 4x-promo lesson during a 2x campaign:

```
Effective XP/COINS multiplier
  = 2.0 (premium)
  × 1.5 (streak tier)
  × 4.0 (lesson promo)
  × 2.0 (campaign)
  = 24.0x
```

We **cap the effective multiplier at 30x** to prevent surprise mega-payouts in stacking edge cases. The cap is configurable; we log a warning whenever the cap clips a calculation so admins notice if their stack is accidentally generous.

### Breakdown for UI

The resolver returns:

```ts
{
  xp:    { effective: 24.0, components: [{kind:'PREMIUM_DEFAULT',value:2}, ...] },
  coins: { effective: 24.0, components: [...] }
}
```

The student app shows a tap-to-expand breakdown on every reward toast: "+240 XP (×24 = base 10 × premium 2 × streak 1.5 × lesson promo 4 × campaign 2)". This **transparency builds trust** and makes the user actively want streaks/premium.

### Promotional UX

- Course/lesson promos display a corner badge ("4x coins now!") in catalog and player.
- Campaigns get a top-banner in the student app ("Double-XP weekend — ends Sun 23:59").
- Admins can schedule promos in the future; the resolver respects `startsAt`.

## 4. XP & levels

### XP curve

Level `L` requires cumulative `xpForLevel(L)` total XP. We use a quadratic-ish curve that softens at high levels:

```ts
function xpForLevel(L: number): number {
  if (L <= 1) return 0;
  // Triangle-number-style growth with a 100 multiplier, plus a small linear component
  return Math.round(50 * (L - 1) * L + 25 * (L - 1));
}
```

Sample:
| Level | Cumulative XP | Delta from prev |
|---|---|---|
| 1 | 0 | – |
| 2 | 125 | 125 |
| 5 | 1100 | ~325 |
| 10 | 4725 | ~875 |
| 25 | 30600 | ~2575 |
| 50 | 123725 | ~5125 |

Level 50 should take a determined daily learner ~6 months at default rates. Above L50 we still award levels (no cap) but the visual treatment changes (prestige rings, etc.) to keep the journey feeling alive.

`libs/ui-core/level` exports `xpForLevel`, `levelFromXp`, `xpToNextLevel`, `levelProgressPct`.

### Visual milestones

- Every 5 levels: a new tier (Bronze, Silver, Gold, Platinum, Diamond, Mythic, then prestige).
- Level-up shows a full-screen overlay with the tier color and a rotating set of motivational copy in the user's locale.

## 5. Coins

- Earned per the table above, multiplied per the resolver.
- Spent **in the shop only**, on named pet cosmetics at a fixed price (`ITEM_PURCHASE`). Nothing chance-based is ever bought with coins: if mystery chests (§10) are ever built, they are never coin-priced. Daily-quest rerolls are a later idea.
- Server-authoritative ledger (`CoinTransaction`); client mirrors with optimistic UI but reconciles to server response.
- Anti-abuse: daily caps per source (e.g. max 200 coins/day from `LESSON_COMPLETE`); excess goes to a "weekly bonus pool" capped at 500.

## 6. Streaks

- A streak day is satisfied by **any of**: a lesson completion, an exercise pass, a passed review (also past its daily XP limit), or a daily quest completion in the user's local day.
- Tracked in `Streak` table (one row per user); `lastActivityDate` stored as user-local date.
- **Freezes** are auto-applied on a missed day, capped at 2 banked. Earned: 1 per 7-day streak hit, 1 per weekly league win.
- Freezes are **earned, never sold**. (We refuse to monetize loss aversion.)
- Notification timing: scheduled per user reminder slot; if no completion by 2h before local midnight and the user hasn't disabled it, send "Don't break your N-day streak!" push.

### Streak tier multipliers (default)

These are _ongoing_ multipliers (apply to every reward while qualifying), distinct from the one-shot milestone payouts in §2.

| Streak ≥ | Multiplier (XP+Coins) |
| -------- | --------------------- |
| 7        | 1.10x                 |
| 14       | 1.25x                 |
| 30       | 1.50x                 |
| 100      | 1.75x                 |
| 365      | 2.00x                 |

The highest qualifying tier applies; not stacked among themselves. Seeded as `Multiplier(kind=STREAK_TIER, streakDaysMin=N, value=...)` rows so admins can edit values or thresholds without code changes.

## 7. Badges

`Badge.rule` is a small JSON DSL evaluated server-side after every relevant event. The evaluator runs as a queued job (BullMQ) so reward latency is unaffected.

### Rule DSL examples

```json
// "First Steps" — first lesson complete
{ "all": [{ "event": "lesson_complete", "count": { "gte": 1 } }] }

// "Week Warrior" — 7-day streak
{ "all": [{ "metric": "streak.current_days", "gte": 7 }] }

// "Polyglot" — completed lessons in 3+ categories
{ "all": [{ "metric": "categories.completed", "gte": 3 }] }

// "Code Crusher" — 50 exercise passes
{ "all": [{ "event": "exercise_pass", "count": { "gte": 50 } }] }

// "Prompt Pro" — 10 ai_prompt passes with score ≥ 80
{
  "all": [
    { "event": "ai_prompt_pass", "where": { "scorePct": { "gte": 80 } }, "count": { "gte": 10 } }
  ]
}

// "Comeback" — completed a lesson after losing a streak (hidden badge)
{ "all": [{ "event": "lesson_complete", "where": { "afterStreakLost": true } }] }
```

Predicates: `gte`, `lte`, `gt`, `lt`, `eq`. Combinators: `all`, `any`. `event` filters on event types. `metric` reads precomputed user metrics.

A badge config also includes:

- `xpReward`, `coinReward` granted on unlock.
- `isHidden` — hidden until earned (drives surprise / discovery).
- Translatable name + description.
- Icon asset.

## 8. Daily quests

- Each user is assigned **3 quests per day** at midnight local. Drawn from active `QuestTemplate`s using a weighted picker that ensures mix (one easy, one medium, one harder).
- Quests are displayed on Today and via push notification.
- _As built (all done):_ the first time Today is on screen with every quest of
  the day done, confirmed by the server, the pet plays its trick with a small
  confetti burst and a line. It waits for overlays, the date-of-birth
  prompt and the starter nest, scrolls the pet into view,
  replaces the lesson cheer instead of following it, and has no sound of its
  own (the last quest played `quest`). It plays once per set of assignments,
  remembered per user on the device. No bonus. For the rest of the day the
  section shows a finished card instead of three full bars.
- Reroll (deferred to Phase 7+ follow-up): paid users will be able to reroll one quest per day. Schema fields (`QuestAssignment.rerolledAt`, `originalTemplateId`) added when shipped.
- Completed quest: standalone XP/coin reward; also counts toward badges/league XP and satisfies the day's streak (see §6).

### Quest kinds (initial)

- `LESSON_COUNT`: complete N lessons.
- `CATEGORY_LESSON_COUNT`: complete N lessons in a category (drives diversification).
- `XP_AMOUNT`: earn N XP today.
- `STREAK_MAINTAIN`: just keep the streak.
- `EXERCISE_PASS`: pass N exercises.

## 9. Leagues

The single most powerful retention lever after streak.

- Weekly cohorts of ~30 users, sharded by `(tier, weekStart, cohortKey)`.
- Tiers: Bronze → Silver → Gold → Platinum → Diamond. New users start at Bronze.
- Sharding: assigned at week-start by hashing `userId + weekStart`, ensuring stable assignment without database hot rows.
  - As built: cohorts fill first-come. A user joins on their first XP of the week (or when opening the league), at the tier carried from last week, into the first cohort of that (tier, week) with fewer than 30 members; a new cohort (random `cohortKey`) opens when all are full (`LeagueAccumulatorService.ensureMembership`).
- Weekly XP from all sources accumulates into `LeagueMembership.weeklyXp`.
- The league screen and the Today league card show the reset as a plain weekday (for example "New week starts Sunday" in Brazil: the weekday of `resetAt`, the Monday 00:00 UTC rollover, in the device's timezone), never a ticking countdown.
- At week end (rollover job runs Monday 00:05 UTC; `weekStart` always refers to UTC Monday 00:00):
  - Top 7 promote to next tier.
  - Bottom 5 demote to previous tier (Bronze never demotes).
  - Middle holds.
  - Promotion: 50 XP + 100 coins + a freeze.
  - Top of cohort: +25 XP + +50 coins + a special weekly badge (rotates monthly).
- League membership becomes inactive 4 weeks after the week ends (history preserved).
- **Small cohorts** (early weeks, quiet tiers) scale the zones instead of
  applying 7/5 literally — which would promote everyone in a 6-person
  cohort: promote `round(n × 7/30)` (min 1, max 7, never all n), demote
  `round(n × 5/30)` (min 1, max 5) only when `n ≥ 5`, zones never overlap.
  A full 30-person cohort gets exactly 7 / 5. Members with 0 weekly XP never
  promote or take the #1 bonus. (`promoteZoneSize` / `demoteZoneSize` in
  `@codify/domain`.)
- Rewards (promotion, rank-1) and the freeze cap are admin-editable
  (`GamificationConfig`: `league.promotionReward`, `league.rank1Reward`,
  `streak.freezeCap`). The rank-1 badge is `league-champion-YYYY-MM`, created
  hidden on first use each month. `GET /api/league/last-week` returns the
  caller's result (204 with no body when there is none yet); each member gets a `LEAGUE_RESULT` push after rollover.
- Cohort placement takes a per-(tier, week) advisory lock so concurrent joins
  can't overfill a cohort past 30.

### Honest competition

- Cohorts of 30 (not 100) keep mid-pack movement frequent.
- Tier system prevents new users from ever facing veterans.
- Promotion is achievable for a casual learner who hits their daily quests.

## 10. Mystery chests (deferred — post-launch backlog)

Concept locked but **not in v1**. The shipping cost (drop-table tooling, `Chest`/`ChestType`/`ChestOpen`/`PityCounter` data model, audit pipeline, drop-rate dashboards, RNG verification) is meaningful and chests aren't required to validate the engagement loop. Re-evaluate after Phase 9 once league + cosmetics are running. When shipped:

- Earned, never bought: never priced in coins or money (docs/08 §12; a chance mechanic sold to minors is a legal line).
- **Drop tables published in-app** (no hidden gacha).
- Three rarities (standard / rare / epic).
- Server-rolled with CSPRNG; each open writes `(userId, chestType, rolledItemId, seed, dropTableVersion)` to an audit table; weekly rollup compares observed vs published rates.
- Pity counter per user per chest type guarantees an uncommon+ after N opens.

Until then: surprise rewards come from the existing systems (streak milestones, league wins, daily quests, campaigns).

## 11. Reward orchestration (client)

`libs/gamification-engine/RewardOrchestrator.grant(payload)` is the only entry point. It schedules:

```
HAPTIC (immediate)
  ├─ light  for small wins
  ├─ medium for lesson/quiz completions
  └─ heavy  for level-up / badge / league

VISUAL (timeline)
  T+0     primary cue (check pulse, button morph)
  T+50ms  coin trail starts (sourceEl → coin counter)
  T+200ms XP sparkles (sourceEl → XP bar)
  T+400ms counter increments tween starts (canonical totals from API)
  T+600ms reward toast, or its lines in the lesson completion card
  if levelUp:
    T+1100ms level-up overlay
  if pet reached a new stage:
    T+1100ms (or after level-up) growth scene
  if badge:
    T+1100ms (or after level-up) badge overlay
  if league promo:
    banner persists into next route

SOUND (debounced)
  one opening SFX per orchestration call, picked by what was earned
  each overlay (level-up, growth, streak, badge, league) plays its own cue when it
  opens; a new celebration fades out the previous one
  reduced motion (no overlays): only the strongest cue plays, and `grow`
  after it when a pet grew

QUEUE
  Multiple rewards within 800ms collapse into one celebration
  with combined visuals and a single SFX/haptic cluster
```

### Where the reward is drawn

There is one drawing of a reward on screen, never two:

- **On the lesson page** the completion card (`cdf-lesson-completion-card`)
  is the reward. It carries the toast's extra lines (quests, invites and
  treats, a started boost, bonuses, coins held back, multipliers), two of them
  on phones and the rest behind "+N more". The toast is not drawn, and its live region still reads the
  reward out once.
- **Everywhere else** the toast draws it.
- The lesson page claims a reward through `RewardAnchorService` when its card
  appears and releases it when the learner leaves. Leaving within 1.5 s brings
  the toast to the next page, so the message is not lost.
- Level-up, badge and streak-milestone overlays stay modal and come first.
  With reduced motion there are none (but see the growth scene below), and the card (or toast) has their lines.
- A completion made offline shows its estimate only: there is no reward yet.

### Answer feedback in the timeline

Quiz answer checks run before (and independently of) reward orchestration:
`correct` / `wrong` fire the moment a question is checked, and a streak of
3 or more correct answers adds the `combo` cue and a confetti chip. These
are local feedback only and grant nothing; XP and coins still come solely
from the server response to Finish (`quizPass`), which then plays through
the timeline above. The wrong-answer feedback never shows the correct
option.

### Reduced-motion / reduced-sound

- `prefers-reduced-motion` → skip all GSAP timelines; counters increment by simple ease in 200ms; no overlays (the toast or the completion card gets their lines), except the pet's growth scene, which opens on the new stage with no flash.
- User-toggled "reduced sound" → SFX off; haptic still on.
- Both honored everywhere via a `MotionAndSoundService`.

### Anti-abuse on the client

- Optimistic UI is _display-only_: balances rendered are always the canonical server values from the latest reward response. We never let the client invent a reward.

## 12. Anti-abuse on the server

- All reward writes use Postgres transactions.
- Idempotency: every mutating reward call requires `Idempotency-Key` (UUID v4). Stored in Redis (24h) + `IdempotencyRecord` (audit).
  - As built: no Redis store. Lesson completion is idempotent on the `Progress (userId, lessonId)` unique constraint (no key needed; replay → `409 LESSON_ALREADY_COMPLETED`), every ledger row carries a unique `idempotencyKey`, and exercise / quiz / scenario submissions honour `Idempotency-Key` from Postgres (docs/14 §8).
- Per-source daily caps configurable in `GamificationConfig` rows; admin-editable.
- Rate limit: max 10 reward events per user per minute (well above legitimate use).
- Cooldown on retake-XP for exercises (1 per day per exercise).
- Reviews: the card moves and pays in one transaction, under the user's row lock (taken before counting the day's paid reviews). `POST /me/reviews/:lessonId` honours `Idempotency-Key`: the same key returns the first answer with its reward, another key gets 409.
- Submission scoring is server-side; client cannot claim a score.
- Coin grants > 1000 require admin role (audit-logged).
- Nightly drift check: latest `CoinTransaction.balanceAfter` per user vs `SUM(delta)`; alert on mismatch.

## 13. Telemetry & tuning

Every reward event logs:

- `userId`, `source`, `xpAwarded`, `coinsAwarded`, `multiplierEffective`, `multiplierBreakdown`, `lessonId?`, `courseId?`.

Dashboards:

- Distribution of effective multipliers (catch runaway stacking).
- Coin earn vs spend ratio (calibrate shop pricing). The sink is the pet cosmetics catalog: 48 items, 28,650 coins to buy all (docs/08 §16). It is finite, so also track learners who own the whole catalog: that report starts the follow-up spec for a repeatable sink.
- Time-to-level-up by cohort.
- Streak length distribution; freeze usage.
- Badge unlock distribution (avoid "30% of users have all badges" or "no one has them").
- League promotion rate per tier.

Weekly tuning rituals:

- If shop spend > 0.6× shop earn for a week → ship more cosmetics (about 6 per release) or raise prices.
- If P50 streak < 3 → daily quest design too hard or notifications wrong.
- If multiplier P95 > 12x → check for accidental campaign × promo overlap.

## 14. Anti-patterns

Two gamification-specific commitments: paid premium gives multipliers (never levels or unlocks of advancement), and we monetize _no_ form of streak-loss. The full review checklist for any feature touching engagement lives in [10-engagement.md §8](./10-engagement.md).

## 15. Implementation notes (economy)

How the rules above are implemented; every number is a `GamificationConfig`
key (admin: Gamification → Defaults; League zone sizes on the Leagues page).

- **Lesson base reward** (`earning.byLessonType`, default = the §2 table;
  CAPSTONE 25/12). `Lesson.baseXp` / `baseCoins` keep their column defaults
  (10 / 5) — so the rule, per field, is: a value an author changed away
  from 10 XP / 5 coins wins; a value still at the column default uses the
  per-type default (`lessonBaseReward` in `@codify/domain`). An author who
  wants exactly 10 XP on a non-reading lesson uses 9 or 11.
- **Quiz bonuses**: a passing quiz pays its base as `LESSON_COMPLETE`; a
  100 % score on the **first attempt** at the lesson adds
  `earning.quizPerfectBonus` (10 / 5) as its own
  `QUIZ_PERFECT` ledger rows; `earning.quizPerQuestionBonus` (default 0 =
  off; the docs give no amount) pays per correct answer. Both are
  multiplied like the completion and appear as breakdown lines.
- **Retakes**: an exercise / AI-prompt pass of an already-completed lesson
  pays `earning.retake` (5 / 2, source `RETAKE`) once per lesson per
  user-local day. A scenario run that reaches an ending the user never
  reached before pays `earning.scenarioBranch` (10 / 5, source
  `SCENARIO_BRANCH`), at most `dailyCap` (3) per scenario per local day —
  the first completion counts when it was today. Both count for the
  streak, XP / exercise / streak quests and badges, not lesson-count
  quests. Responses carry the reward with `alreadyCompleted: true,
retake: true`.
- **Reviews**: a passed spaced-repetition review pays `earning.review`
  (5 / 0, source `REVIEW`), flat, for the first `dailyCap` (5) of the
  user-local day. Later ones pay 0. Each passed review counts for the
  streak; its XP reaches the league, the pet and the XP quests. Reviews
  never move lesson or exercise quests and never check badges. A miss
  pays nothing. `xp` and `dailyCap` must be at least 1: the streak week is
  drawn from XP rows. The client shows it as kind `review`: drawn in the
  review result instead of a toast (which would cover "Next"), and silent,
  because the result has just played `correct`.
- **Daily coin caps** (`coins.dailyCaps`, default `{ LESSON_COMPLETE: 200 }`,
  user-local day): the part of a grant over the cap goes to the user's
  `CoinBonusPool` for the UTC week (cap `coins.weeklyPoolCap`, 500); the
  rest is dropped. Rewards report `coinCap { requested, pooled, dropped }`
  and a `DAILY_CAP` breakdown line. An hourly job pays closed weeks' pools
  as `WEEKLY_BONUS`. Admin grants, promo codes, league rewards and pool
  payouts are never capped.
- **Streaks**: `Streak.lastActivityDate` is the last _covered_ local day.
  Missed days use banked freezes one each; when they run out the streak is
  lost (`currentDays = 0`, the freezes are used up). The summary, reminders
  and the reward pipeline all read the _effective_ streak
  (`settleStreak` / `effectiveStreak`); an hourly job writes it back
  (and records server-side `streak_freeze_used` / `streak_lost`). Streak
  reminders only go to live streaks.
- **Multipliers**: per-user `SURPRISE_BOOST` rows (category 5 of the
  resolver) — after a completion, `boost.surprise.chancePct` (10 %) starts
  a 15-minute 2x XP boost, at most 2 per rolling 7 days; never listed by
  `/multipliers*`. The breakdown lists each factor with `appliesTo`
  (`xp` / `coins` / `both`).
- **Streak cosmetics**: reaching 30 / 100 days grants
  `streak-30-flame-frame` (a frame) and `streak-100-ember-habitat`, "Ember
  valley", a habitat that every pet can use (category `streak-rewards`,
  inactive = never sold) as `UserItem` source `PROMO`; the milestone in the
  reward carries the item. Day 100 also grants a treat (§16). (The 365-day
  `streak-365-phoenix-pet` was removed with the PET slot by Pets 2.0, and
  `streak-100-blaze-hat` with the avatar HAT slot by the pets-only identity.)
- **Badges** `where` filters: `scorePct` (numeric predicate; ai_prompt_pass,
  quiz_pass, exercise_pass) and `afterStreakLost: true` (any lesson event;
  counted at most once). A quiz counts with its first passed attempt, the one
  that completed it; practice after that does not count. Unknown filters / misuse are listed as validation
  errors.
- **Leagues**: zone sizes `league.zones` `{ cohortSize, promote, demote,
minCohortForDemotion }` (default 30 / 7 / 5 / 5). LEAGUE_RESULT is sent by
  an hourly job once the member's local clock passes 09:00 on the Monday the
  week ended (docs/10 §3), not at rollover.
- **Promo codes** (docs/08 §12): `PromoCode` rows (stored upper-case),
  redeemed once per user, inside `startsAt`/`endsAt` and
  `maxRedemptions`, as a `PROMO_CODE` coin row. API:

  | Method | Path                         | Auth           | Body                                                                                       | Response                                                                                                                                                                        |
  | ------ | ---------------------------- | -------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | GET    | `/api/admin/promo-codes`     | ADMIN          | —                                                                                          | `PromoCode[]` (+ `redeemableNow`)                                                                                                                                               |
  | POST   | `/api/admin/promo-codes`     | ADMIN, audited | `{ code, coins (1–10 000), maxRedemptions?, startsAt?, endsAt?, isActive?, description? }` | the code; 409 `PROMO_CODE_TAKEN`                                                                                                                                                |
  | PATCH  | `/api/admin/promo-codes/:id` | ADMIN, audited | same minus `code`                                                                          | the code                                                                                                                                                                        |
  | DELETE | `/api/admin/promo-codes/:id` | ADMIN, audited | —                                                                                          | `{ deleted }` (a redeemed code is deactivated)                                                                                                                                  |
  | POST   | `/api/me/promo-codes/redeem` | STUDENT        | `{ code }`                                                                                 | `{ code, coins, totals }`; 404 `PROMO_CODE_NOT_FOUND`, 400 `_NOT_STARTED`, 410 `_EXPIRED`, 409 `_ALREADY_REDEEMED` / `_EXHAUSTED`, 429 `_RATE_LIMITED` (10 failed tries / hour) |

- **Jobs** (behind `JOBS_ENABLED`, idempotent; ADMIN trigger
  `POST /api/admin/gamification/jobs/{streak-settle|weekly-bonus|promo-announce|league-results}/run`):
  streak settlement hourly :10, bonus payout hourly :20, PROMO announcement
  every 15 min (campaigns / course promos that started in the last 24 h →
  users who turned PROMO push on), LEAGUE_RESULT hourly :03.
- **Summary** `GET /api/gamification/summary` also returns
  `streak.activeToday`, `surpriseBoost`, `weeklyBonusPool`, `reviewsDue`
  (docs/10 §7) and `streak.week`: the last seven local days as
  `{ date, completed, frozen }`. A day counts by when its XP was recorded, so
  an offline lesson synced a day later shows on the day it synced.
  `savingsGoal` / `savingsGoalGoneId`: the shop item being saved for (docs/08 §7).
  `streak.studiedLastWeek` says there is a weekly recap (docs/10 §1).
- **Client** (§11): the first reward plays immediately; only follow-ups
  inside 800 ms collapse. Streak milestone and league promotion get a
  celebration card (league: also a banner kept into the next route,
  triggered once from `/league/last-week`), quests and bonus lines go on the
  toast, every 3rd lesson in a session gets a micro-celebration, XP
  sparkles fly to the XP counter and a flame burst plays on the streak
  counter when a day is saved (all skipped under reduced motion).
- **Seed**: migration `20261108120000_gamification_defaults` (data only,
  idempotent) inserts PREMIUM_DEFAULT 2.0, the §6 streak tiers, 9 starter
  quest templates (20 coins), the 6 §7 starter badges and the streak
  cosmetics, with en-US translations.

## 16. Pets (Pets 2.0, as built)

Collecting is driven by **study**, never by money. Mechanics and API: docs/08 §10; models: docs/02.

**Grants** (`PetGrantsService`, inside the reward transaction; the student gets a `PET_REWARD` notice after commit). Each grant is idempotent by a reason key (`IdempotencyRecord`, scope `pet_grant`); the wallet holds at most 3 invites and 3 treats (`pets.maxInvites` / `pets.maxTreats`), the excess is dropped.

| Trigger                                 | Grant    | Reason key          |
| --------------------------------------- | -------- | ------------------- |
| Streak at every multiple of 7 days      | 1 invite | `streak:{days}`     |
| Streak at 30 / 100 / 365 days           | 1 treat  | `streak:{days}`     |
| Every 5 levels crossed                  | 1 invite | `level5:{level}`    |
| Each course completed (once per course) | 1 invite | `course:{courseId}` |
| Every 3rd completed course              | 1 treat  | `course3:{count}`   |
| First promotion into each league tier   | 1 treat  | `league:{tier}`     |

`streak:{days}` is once per user **forever** (like the coin milestones, so breaking and restarting a streak cannot farm invites): a user who loses a streak earns again only past their previous best. Events award a specific pet instead (docs/08 §10). Family badges pay 0 XP and 0 coins. Admins can grant invites and treats (audited, capped, idempotent; the student's notice reads as a gift from the Codify team, not a study reward).

**Pet growth** (`pets.xpShare`, 0.5): one pet earns that share of **all** XP the user earns — lessons, badges, league rewards — except staff `ADMIN_GRANT` XP (`PET_EXCLUDED_XP_SOURCES`), which is not earned by studying. Which pet is decided by the **mentor rule** (`pickGrowthTarget`, docs/08 §10):

1. If the active pet is below adult (`pets.stageXp.adult`, 2000), it gets the share.
2. If the active pet is adult, the **mentored** pet gets it: the one the user chose with "Mentor this one" in `/pets` (`User.mentoredPetId`, `PUT /pets/mentored`; any owned non-adult pet, the active one included), else automatically the non-adult pet with the most XP (ties: earliest adopted). The choice is optional, free and changeable, and it is cleared when that pet turns adult or is no longer owned, after which the automatic pick applies.
3. If every owned pet is adult, the share is not applied and nothing is banked.

A lesson completion returns what it did as `RewardResult.petGrowth` (which pet, XP gained, XP to the next stage, and `grewFrom` when it reached a new one), measured across every grant in the transaction.

When a reward takes a pet into a new stage (`PetGrowth.grewFrom`), the learner sees the **growth scene** (`cdf-pet-growth-overlay`, overlay kind `pet-growth`): the old stage, a flash, the new one, its name and "is a teen now!". It comes after a level-up of the same reward, the button shows after 2 s, and a tap skips ahead. The reward carries it, so it plays once per stage; a lesson finished offline has no growth data and shows none.

So a learner keeps their favourite as the face while the collection still grows. `/pets` says "Growing with {nickname}" on the pet that receives the XP: no timers and no "XP wasted" copy.

**Odds** (config `pets.odds.*`, always shown in the nest UI):

| Nest                 | COMMON | UNCOMMON | RARE | LEGENDARY |
| -------------------- | ------ | -------- | ---- | --------- |
| Invite               | 65 %   | 28 %     | 7 %  | 0         |
| Invite + treat       | 35 %   | 40 %     | 20 % | 5 %       |
| Starter (free, once) | 75 %   | 25 %     | 0    | 0         |

LEGENDARY pets are `TREAT_ONLY`, so only a treat nest can offer them. An empty tier falls to the nearest lower tier, then higher.

**Pity** (`pets.pityThreshold`, 8): after 8 nests without a RARE or better candidate, the next nest contains one when any is available. The counter resets when a nest has a RARE+ candidate, and the starter nest does not count (it cannot offer RARE+, so pity arrives one nest later).

**Audit.** Each nest stores `seed`, a fresh CSPRNG `rerollSeed` if rerolled, `dropTableVersion` (`PET_CATALOG_VERSION`) and the candidates. `rollNest` is pure and seeded (mulberry32 over an FNV-1a hash), so any roll can be replayed.

**Anti-goals.** Nests, invites and treats are never priced in coins or money and never purchasable. Odds are always visible. No countdown pressure anywhere in the app (shop, league reset, surprise boost) and no "expiring" notifications (the grant copy never mentions expiry). No roulette, closed-box or near-miss visuals: candidates are shown revealed. Pets never get sad, sick or die.
