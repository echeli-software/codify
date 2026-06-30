# Student Activation / First-Run Onboarding — Design Spec

**Date:** 2026-06-30
**Status:** Approved design, ready for implementation planning
**Phase:** A — Activation (first of a 5-phase retention overhaul)

## 1. Context & goal

The Student app has a complete gamification engine (XP/levels, coins, streaks+freezes,
daily quests, badges, multipliers, weekly leagues, reward orchestration) but the
retention *loop* is not plugged in: there is no first-run experience, no goal-setting,
notification delivery is dev-stubbed, and the Today page is a demo harness. This phase
builds the **front door** — a first-login activation flow that turns a visitor into a
committed daily user and captures the data (goal, interests, skill level, timezone,
push consent) that later phases (real Today home, re-engagement engine) depend on.

Optimization target chosen by the user: **ship-ready retention** (server-persisted, so
Phase C's server-side notification cron can read goal/consent/timezone).

## 2. Scope

**In scope (Phase A):**
- First-run gate that redirects to a full-screen onboarding flow when onboarding is incomplete.
- A 5-step activation flow: intro → interests → skill level → daily goal → notification opt-in.
- Server persistence of onboarding outcome on the `User` record + a dedicated submit endpoint.
- A curated interest-topic taxonomy (clean `Category` records) for the picker.
- One editable daily-goal row in Settings so the commitment is changeable.

**Out of scope (later phases, referenced for context):**
- Phase B: the real Today home + daily-goal ring + progress visualization.
- Phase C: notification preference store, streak-reminder cron, web/native delivery, win-back, new message types.
- Phase D: Mystery Chest variable reward, avatar/identity surfacing.
- Phase E: catalog seed-data cleanup, i18n applied to UI chrome, visual nits (frozen-streak icon, level-badge clip, shop urgency), social activity surfacing.

## 3. Key decisions (from brainstorming)

| Decision | Choice |
|---|---|
| Daily-goal unit | **Daily XP goal**, tiered (reuses XP + daily quests; no new tracking) |
| Goal legibility | Each tier shows XP **translated to effort** ("≈ 2 lessons · ~10 min"), grounded in `Lesson.baseXp=10` / `estimatedMinutes=5` |
| Flow steps | Intro carousel → interest topics → skill level → daily goal → notification opt-in |
| Endowed head start | **Not included** (avoid gimmick) |
| Goal ↔ streak coupling | **Forgiving**: streak advances on any activity; hitting the goal is a distinct celebrated event ("goal met"), not a streak gate |
| Push target | **Native (Capacitor)**; web opt-in captures consent intent only (no real prompt/token on web) |
| Persistence | **Server-side** on `User` + join table for interests; atomic submit endpoint |
| Implementation approach | Dedicated `/onboarding` route outside the tab shell (Approach 1) |
| Skip/resume | Steps skippable with defaults; goal pre-selected (Regular 20); abandoned flow **restarts** next launch (no partial resume) |

## 4. Architecture

### 4.1 Data model (Prisma `User` additions + migration)
- `onboardedAt DateTime?` — null = first run; the gate keys off this.
- `dailyXpGoal Int?` — committed goal (10/20/30/50).
- `startingLevel` enum `StartingLevel { NEW | SOME | EXPERIENCED }`.
- `timezone String?` — captured from device (`Intl.DateTimeFormat().resolvedOptions().timeZone`); Phase C's cron needs it.
- `pushConsentAt DateTime?` — records the opt-in decision. Full preference store is Phase C; Phase A reuses existing `POST /devices` for the token on native.
- **Interests:** new `UserInterest` join table (`userId` ↔ `Category`, unique pair, cascade on user delete).

### 4.2 Interest taxonomy (curated categories)
- **Chosen mechanism:** add a `featured Boolean @default(false)` flag to `Category` (queryable, survives Phase E catalog cleanup). The picker queries `featured = true` only, so existing seed-junk categories don't leak in.
- Seed exactly 8 featured categories with name + `iconName` + `colorToken` (the `Category` model already has these fields):
  **Frontend, Backend, Mobile, AI & LLMs, Data, DevOps, Security, Soft skills.**
- The seed is idempotent (upsert by slug) so re-running it doesn't duplicate. Broader catalog cleanup is Phase E.

### 4.3 First-run gate
- `onboardingGuard` (Angular functional guard) runs **after** `authGuard` on the shell routes.
- If `me.onboardedAt == null` → redirect to `/onboarding`. Otherwise pass through.
- `/onboarding` itself is guarded so a fully-onboarded user is redirected to `/today` (no re-entry).

### 4.4 Routes & API
- `/onboarding` lives **outside** the tab shell (full-screen, no tab bar).
- `GET /api/me` extended to return: `onboardedAt`, `dailyXpGoal`, `startingLevel`, `interests[]`, `pushConsentAt`, `timezone`.
- **`POST /api/me/onboarding`** — atomic submit: writes goal/level/interests/timezone/consent and stamps `onboardedAt` in one transaction. Idempotent (re-submit overwrites; if already onboarded, returns current state without error). DTO validated (goal ∈ allowed set, level ∈ enum, interest slugs ∈ featured set).

### 4.5 Components
- **Reuse:** `OnboardingCarousel` (ui-ionic) for the intro slides.
- **New presentational (ui-ionic):** `InterestPicker`, `SkillLevelStep`, `DailyGoalStep`, `NotificationOptInStep` — pure inputs/outputs, no data fetching.
- **New orchestration (apps/student):** `OnboardingPage` — holds step state (signal-based step machine), a shared progress bar, collects answers, and fires the single `POST /api/me/onboarding` on completion, then routes to `/today`.

## 5. The activation flow (screens, copy, rationale)

A persistent progress bar spans steps 2–5 (goal-gradient effect — the end feels in sight).

1. **Intro** — existing 3-slide value-prop carousel ("Learn by doing / Build a streak / Earn rewards"). Skippable. CTA: *Get started*.
2. **Interests** — "What do you want to learn?" Multi-select chips from the 8 featured topics. Personalizes first course + recommendations. Skippable (→ generic recs). CTA: *Continue*.
3. **Skill level** — "How much experience?" New / Some experience / Experienced (one tap). Pitches first-lesson difficulty (too-easy/too-hard first lesson is a top early-churn cause). Default: New. CTA: *Continue*.
4. **Daily goal** — "Set your daily goal." Four tiers, each XP value **translated to effort**:
   - Casual **10 XP** — ≈ 1 lesson · ~5 min/day
   - Regular **20 XP** — ≈ 2 lessons · ~10 min/day *(default, "Popular")*
   - Serious **30 XP** — ≈ 3 lessons · ~15 min/day
   - Intense **50 XP** — ≈ 5 lessons · ~25 min/day

   Pre-selected at Regular; subtext "change it anytime" so it isn't a trap. CTA reflects selection: *Commit to Regular*.
5. **Notification opt-in** — "Stay on track." Framed around protecting the goal/streak. On **native**: CTA *Turn on reminders* fires the OS permission prompt + registers token via `POST /devices` + stores `pushConsentAt`. On **web**: stores consent intent only (no OS prompt). Easy *Maybe later* (stores declined). Then submit + route to `/today`.

## 6. Mechanics & edge cases

- **Goal↔streak coupling:** forgiving (see §3). "Goal met" is a celebrated event via the reward orchestrator; surfaced as a ring on the Today home in Phase B.
- **Skip/resume:** steps skippable with defaults; goal always has a value. Nothing persists until the final atomic submit. Abandoned mid-flow → `onboardedAt` stays null → gate restarts onboarding next launch (flow is <60s; no partial resume).
- **Editing later:** Phase A adds one editable daily-goal row in Settings (Settings section already exists). Deeper interest/level editing rides with Phase B/E.
- **Web vs native:** the full flow renders and is verifiable on web (dev loop); only the native permission prompt + token registration are device-only. The opt-in step must degrade gracefully on web (no thrown errors, consent intent still stored).
- **Timezone capture:** read once at submit from the browser/device; stored on `User.timezone`.
- **Idempotency / re-entry:** a user who somehow reaches `/onboarding` after completing it is redirected to `/today`. Re-submit is safe.

## 7. Testing strategy

- **Domain/unit:** DTO validation (goal set, level enum, interest-slug membership); `onboardingGuard` redirect logic (null vs set `onboardedAt`); `POST /api/me/onboarding` transaction (atomic write, idempotent re-submit, rejects invalid goal/slug).
- **Component (ui-ionic, jest):** each step component emits the right output on selection; `DailyGoalStep` renders correct XP→effort translations and default selection; `NotificationOptInStep` emits granted/declined and no-ops cleanly on web.
- **Integration (api):** `GET /api/me` returns new fields; submit endpoint persists and flips `onboardedAt`; seed creates the 8 featured categories.
- **E2E / manual (Playwright, this dev loop):** first login → redirected to `/onboarding`; complete all steps → lands on `/today` with goal reflected; reload → not re-shown onboarding; Settings shows the editable goal. Verify on the 390px viewport.

## 8. Analytics / funnel events

Lightweight activation-funnel events (reuse or add a minimal client event hook), to make retention measurable for later phases:
`onboarding_started`, `onboarding_step_completed {step}`, `onboarding_skipped {step}`,
`goal_selected {xp}`, `interests_selected {count}`, `notif_opt_in {granted}`, `onboarding_completed`.
Wiring to a real analytics sink can follow the repo's existing dev-stub-seam pattern.

## 9. Dependencies / risks

- **Seed dependency:** the interest picker needs the 8 featured categories seeded; ship the seed change with this phase.
- **Auth reality:** login is a dev-only role switch (real auth deferred to Phase 4b). "First run" keys off the per-user `onboardedAt`, which works with dev-token users today and survives real auth later.
- **Native-only verification gap:** the permission prompt + token registration can only be fully exercised in the Capacitor shell; web verifies everything else. Record this in test notes.
- **Forward-compatible with Phase C:** goal, consent, and timezone all land server-side so the reminder cron can consume them without rework.
