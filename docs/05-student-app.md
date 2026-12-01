# 05 — Student App

Single Ionic + Capacitor + Angular codebase. Three deploy targets:

- **iOS** (App Store)
- **Android** (Play Store)
- **Web/PWA** at `codify.app` (Cloudflare Pages)

Same routes, same components — divergence only via responsive layout and Capacitor-availability checks.

## 1. Responsive philosophy (the non-trivial bit)

Ionic is mobile-optimized by default. To make the web experience comfortable on big screens, we apply three rules:

1. **AppShell adapts**: tabs at the bottom on mobile, transformed into a left sidebar at `md` (768px+); a header bar appears on desktop with breadcrumb + global search + avatar/level summary.
2. **Content is bounded**: every route has `max-width: 720px` for reading content and `max-width: 1280px` for grid screens (catalog, shop, leaderboard). Centered with adaptive gutters. No edge-to-edge text on a 27" monitor.
3. **Multi-column where it pays**: catalog → 1 col mobile, 2 col `sm`, 3 col `md`, 4 col `lg`. Lesson player stays single-column even on desktop (reading is single-column). Shop → 2 col mobile, 4 col `md`, 6 col `lg`. Inventory → grid scales similarly.

We **do not** build a separate web layout. Same components, responsive directives, breakpoint-aware containers from `ui-ionic`.

### Breakpoints (from `ui-tokens`)

| Token | Min width |
| ----- | --------- |
| `xs`  | 0         |
| `sm`  | 480px     |
| `md`  | 768px     |
| `lg`  | 1024px    |
| `xl`  | 1280px    |
| `xxl` | 1536px    |

### Specific responsive treatments

- **Bottom tabs → side rail**: `<ion-tab-bar slot="bottom">` shown `< md`; sidebar nav shown `≥ md`. Implemented with a single `AppShell` organism that swaps internally.
- **Lesson player**: side rail with module outline appears `≥ lg`; on smaller screens, outline lives behind a hamburger button.
- **Bottom sheets → side panels**: `BottomSheet` molecule renders as `<ion-modal>` on mobile, as a side `Drawer` (right-edge) on `≥ md`.
- **Avatar / dressing room**: avatar canvas on the left, item grid on the right at `≥ md`; stacked on mobile.
- **Typography scales** with breakpoint via fluid type tokens (CSS `clamp()`).
- **Hover states** only for `(hover: hover)` — never on touch.

## 2. Navigation map

```
Tabs (mobile) / Sidebar (desktop)
├── Today          (home / next-up)
├── Learn          (catalog → course → lesson)
├── Avatar         (dressing room)
├── Shop
└── Profile
        └── (drawer / sub-routes)
            ├── Inventory
            ├── Friends
            ├── League
            ├── Subscription
            ├── Achievements
            ├── Settings
            └── Sign out
```

Notifications bell (top-right on desktop, `Today` header on mobile) opens an in-app inbox.

## 3. Screens

### Onboarding (first launch only)

0. **Date of birth** (launch decision 2026-11, 12+): when the account has none, onboarding opens with "When were you born?". It can't be skipped.
1. **Welcome carousel** (3 slides, swipeable; auto-advance on tap).
2. **Goal picker**: "Why are you here?" — career change / new tech / AI tooling / soft skills. Recorded; influences first-recommended courses.
3. **Track picker**: top-3 recommended courses based on goal. Pick one to start (others suggested later).
4. **Schedule**: choose daily reminder time (default 8 PM local).
5. **First lesson**: launches the first lesson of the chosen course; lesson is short and winnable.
6. **First reward**: lesson complete → coin + XP shower → free starter nest → adopt and name a pet (docs/08 §10) → return to Today.

Total: ≤ 60 seconds to first reward (excluding lesson read time). Skip allowed at any step except sign-in and date of birth.

**As built — date of birth (docs/14 "Minors").** `cdf-birth-date-form` has three labelled fields (day, month name, year) in one fieldset, in the locale's order (pt-BR dd/mm/aaaa, en-US mm/dd/yyyy). It has no date picker, and errors are announced with `role="alert"`. It sends `PUT /me/birth-date` once. The date is checked on the device first and then by the API on the account's time zone. Under 12, the API deletes the account at once and answers 403 `AGE_BELOW_MINIMUM`. The app then ends the session (`AppSessionService.endDeletedAccount`: auth first, then the local queue, identity cache and downloads, with no telemetry) and shows `/account/too-young`, "Codify is for ages 12 and up", signed out. Existing users with no date get the same form as a one-time blocking modal `<dialog>` over the shell (`cdf-birth-date-gate`; Escape does not close it). On Today it waits while first-run onboarding decides or shows, because onboarding asks first.

### Today

- Greeting with user's display name, current streak chip (with freezes), level + XP bar.
- "Continue learning" card — last lesson resume button.
- Daily quests (3 cards with progress bars).
- "Recommended next" — 1–3 lessons based on track + drop-off prediction.
- League rank widget (current tier, current rank, time-to-reset).
- Coin balance + "Open shop" link.
- The active pet beside the avatar; it hops after a lesson. The free starter nest sheet shows after the first lesson (docs/08 §10).
- Friends activity feed (opt-in; small).

### Learn → Catalog

- Search bar (debounced; queries courses + categories).
- Filter chips (categories, difficulty, free-trial-available, premium-only, language).
- Sort: recommended, newest, most popular, shortest.
- Course cards with cover, title, category chips, lesson count, duration, "free preview available" badge, "included in [Plan]" mini chip.

_As built:_ `GET /courses` takes `q` (server-side search over course titles
/ descriptions in any locale, slug and category names), `difficulty` (1–5),
`free=true` (has a free preview lesson), `premium=true` (no free lessons),
`language` (source locale or a translated title) and `sort`
(`recommended` = default order, `newest`, `popular` = enrollments,
`shortest`); list and detail items carry `hasFreePreview`. Cards show the
cover (`coverUrl`), the free-preview badge and "premium only". The desktop
header (≥ 768 px) has the breadcrumb (≥ 1024 px) and a global search over
courses and lessons — `GET /catalog/search?q=` (any signed-in user; ≥ 2
chars; published content, titles only, in the caller's locale) →
`{ courses: [{ id, slug, title }], lessons: [{ id, title, type, isFree,
courseId, courseSlug, courseTitle }] }`. Today's "Recommended next" ranks
courses by the onboarding goal and the categories of enrolled courses.
The goal (`career` | `newTech` | `ai` | `softSkills`) is stored on the
account as `User.onboardingGoal`: `PATCH /me { onboardingGoal }` (one of
the four, `null` clears it) at onboarding, returned by `GET /me`. Today
reads it from `/me`; when the account has none it uses the goal the device
saved at onboarding (localStorage) and sends that up once.

### Learn → Course detail

- Hero: cover, title, author, difficulty, duration, total lessons.
- Action: "Continue" (if enrolled) or "Start free preview" (if free lessons exist) or "Subscribe to start" (paywalled).
- "Plans that include this course" chips (each a tappable detail).
- Curriculum: collapsible modules → lessons. Free lessons marked clearly. Premium lessons show a small lock with the cheapest plan that unlocks them.
- Reviews / ratings (later phase).
- Related courses.

### Learn → Lesson player

- Header: progress in module, "Exit" (with confirm if unsaved), settings (text size, audio toggle).
- Body: `LessonBlockRenderer` rendering the `LessonDoc` JSON.
- For interactive blocks: inline within the flow.
- Footer (sticky): "Mark complete" / "Next" once read; "Submit" / "Run" for exercise-type lessons.
- On complete: optimistic UI + reward orchestration → navigate to next lesson or course summary.
- _As built:_ header buttons for the module outline (sheet below 1024 px; a
  side rail at ≥ 1024 px) and reading settings (text size S / M / L / XL,
  remembered per device; sound effects on/off via `SoundService`). Leaving
  with answered-but-unsubmitted quiz questions asks first (route
  `canDeactivate` + `beforeunload`).
- _As built (quiz lessons):_ each question has a **Check** button. The
  answer is compared on the device against the lesson's salted hashes
  (`quizAnswerHashes`, see docs/16) and the question locks with feedback:
  correct (cue + light haptic) or wrong (shake + cue + medium haptic).
  Wrong feedback never reveals the right option or the explanation; those
  arrive only after a passed submit. Locked answers persist per user and
  lesson in local storage (`codify.quizChecks.<userId>.<lessonId>`; another
  account on the device never sees them), so a reload does not
  allow re-checking; they clear on a passed submit or on Retry. A progress
  bar (`cdf-lesson-progress`, repeated with a percent label at the top of
  the ≥ 1024 px side rail) tracks checked questions, a combo chip with a
  12-particle burst appears from 3 correct in a row, and **Finish** submits
  the locked answers (the server still re-grades). With no hashes (older
  API) the page falls back to the plain Submit gate. Completing a lesson
  shows `LessonCompletionCard` in the footer: a compact row (~88 px tall on
  phones) with the `allDone` pet scene, score ring, status and rewards.
  Non-quiz lessons use "Mark complete" with the `success` cue.
- _Exercise editor:_ Monaco (lazy chunk, JS / TS / Python / HTML / CSS
  grammars) on devices with a fine pointer; on touch-only devices the native
  textarea stays — Monaco lists mobile browsers as unsupported and its
  selection / IME handling on soft keyboards is unreliable.

### Learn → Quiz / Exercise / Scenario

Each lesson type has a dedicated runner:

- **Quiz**: question, options (radio/checkbox/match), instant per-question Check (as built: see the Lesson player notes above — wrong feedback never reveals the right option; explanations arrive after a passed submit). Score stored as `Progress.scorePct`.
- **Exercise** (`ExerciseRunner`): Monaco editor (themed), visible tests panel, "Run" (visible only) and "Submit" (all tests). Verdict UI animates in. Hidden tests reveal after pass.
- **AI prompt** (`AiPromptPlayground`): user composes a prompt, submits. Server runs against a graded rubric (deterministic checks first; LLM-judged later). Rubric items light up green as criteria are met.
- **Scenario** (`ScenarioRunner`): branching dialogue with choices; outcome scored on a rubric; can replay with different choices.

### Avatar (dressing room)

- Live-rendered avatar in center.
- Slot picker on the left (`md+`) or top tabs (mobile): hair, top, bottom, shoes, hat, glasses, accessory, frame, background, emote.
- Item grid on the right (`md+`) or below (mobile): owned items per slot. Tap to preview, swipe to revert.
- "Save" persists `EquippedItem` rows.
- "Browse shop for [slot]" link.

### Shop

- Tabs / chip filters by item category.
- Filter by rarity, affordability, premium-only, limited-drop.
- Item card: thumbnail, name, rarity glow, cost (with affordability check), required level if any.
- Limited-drop section pinned at top with countdown.
- Item detail sheet (bottom on mobile, side on desktop): big preview, full description, "Try on" (preview on dressing room without buying), "Buy" CTA with coin balance check.
- After buy: coin debit animation + unlock toast + offer to equip immediately.

### Inventory

- Grouped by slot, then by acquisition date.
- Equip / unequip per item; multi-select bulk equip set.

### League

- Current tier badge, week countdown.
- Leaderboard table (virtualized, current user pinned to bottom or own row highlighted).
- Promotion / relegation thresholds visualized.
- Past weeks history.
- As built (docs/14 "Minors"): every row shows the display name. Members with `profileVisible: false` (minors, or members with no date of birth, who aren't the viewer's friend) get no link to their profile.

### Friends

- Friends list with quick "nudge" (sends `FRIEND_NUDGE` notification) and "compare" (mini side-by-side stats).
- Add by email / by share link (`?ref=<userId>`).
- Friend requests inbox.
- As built (docs/14 "Minors"): the "share my activity" toggle is disabled for users under 18 (or with no date of birth), with the reason shown. The API refuses the opt-in with 403 `AGE_RESTRICTED`.

### Profile

- Public profile preview (what others see).
- As built (docs/14 "Minors"): a minor's profile (`GET /users/:id/profile`) is visible only to them and their friends. Anyone else gets the same 404 as for an unknown user, and the app shows "not found".
- Stats: total XP, level, longest streak, courses completed, badges, items owned.
- Achievements / badges grid.

### Subscription

- Current plan card (or "Free" placeholder with primary CTA).
- "Upgrade" → plan picker with comparison.
- Manage payment method → Stripe Customer Portal in `<ion-modal>` with in-app browser fallback.
- Billing history (`GET /billing/payments`): date, amount, method (card / PIX / boleto / store), status (paid / failed / refunded / partially refunded) and the receipt link, paged.
- Cancel subscription (no dark patterns: single-screen confirm with "you'll keep access until [date]").
- As built (docs/09 "Guardian step"): on the web, a minor's checkout sheet shows the parent / guardian confirmation (`cdf-guardian-consent`) first, and "Continue to payment" stays disabled until it is recorded. In the native apps, minors see an "ask a parent" note and the stores' family controls apply.

### Settings

- Account (Clerk-managed link).
- Language (also accessible globally).
- Theme: system / light / dark.
- Notifications: per-channel toggles, reminder time, "fewer like this" feedback per kind.
- Reduced motion / reduced sound toggles.
- Data & privacy (`/settings/privacy`, linked from Profile): download a JSON export; delete the account from one confirm sheet that explains the 14-day restore window, the 30-day anonymisation, and that web auto-renewal stops while App Store / Google Play subscriptions must be cancelled in the store. A deleted (restorable) account lands on `/account/restore`; a suspended one on `/account/suspended` (docs/14 §13.1).
- Help / support / about.

### Notifications inbox

- In-app feed of recent notifications.
- Read / unread, group by day.
- Per-notification quick action (e.g. "Open daily quest", "Send back nudge").

## 4. Lesson rendering & gating

`LessonPlayer` resolves access via `libs/domain/access.canUserAccessLesson`. If denied:

- Show `PaywallSheet` (slide up on mobile, side panel on desktop).
- List the cheapest plans that include this course.
- "Start free preview" if any lesson in the course is free and not yet completed.

Gating decisions are _displayed_ on the client but _enforced_ server-side. The lesson `contentJson` is never sent to a client without access; preview content for paywalled lessons is a teaser placeholder.

## 5. Offline behavior

Full spec in [16-offline.md](./16-offline.md). Highlights:

- **Sign-in always requires connection.** After first online sign-in, the device is "bonded" to the user; offline use works thereafter.
- **Download** lessons explicitly via course / module / lesson UI, or auto-download via Settings → Downloads. Downloaded content includes `LessonDoc` JSON, inline images, quiz keys, scenario trees, and exercise stubs (never reference solutions or hidden tests).
- **Reading + quiz + scenario** lessons work offline (graded locally; rewards queued).
- **Exercise + AI prompt + shop + payments + social** require connection; UI clearly disables those actions offline.
- Reward events queued in `OfflineEventQueue` (IndexedDB) and flushed on reconnect with idempotency keys; server enforces uniqueness on `Progress (userId, lessonId)` to prevent double-credit across devices.
- **Streak grace**: completion events carry `clientTimestamp`; server normalizes to user-local TZ — a 23:55 local completion synced at 00:30 still counts for the prior day.
- **Token expired offline**: cached identity stays valid for offline reads; sync queue holds until same-user re-sign-in. If a _different_ user signs in, the queue is discarded with an explanatory toast.
- **Asset caching**: avatar (config + equipped items + base body) is always cached so the user's identity renders offline, even after eviction of older course downloads.
- **Storage manager** (Settings → Downloads): per-course size, total used vs budget, Wi-Fi-only and auto-update toggles, LRU eviction.

## 6. Animations & feedback

Everything routes through `RewardOrchestrator`. The canonical event → visual / sound / haptic mapping lives in [10-engagement.md §4](./10-engagement.md). API surface and timeline live in [03-shared-libraries.md](./03-shared-libraries.md). Both `prefers-reduced-motion` and the per-user "reduced sound" flag are honored.

## 7. Capacitor surface

| Plugin                   | Use                                                                           |
| ------------------------ | ----------------------------------------------------------------------------- |
| Haptics                  | All reward events on iOS/Android                                              |
| Push Notifications       | Streak reminder, daily quest, friend nudge, league result, item drop, billing |
| Local Notifications      | Backup for push if the user disables remote                                   |
| App                      | Background / foreground state for streak grace + telemetry                    |
| Network                  | Offline detection                                                             |
| Preferences              | Local cache of UI prefs                                                       |
| Browser                  | Open Stripe Customer Portal in in-app browser                                 |
| Filesystem               | Optional offline lesson cache (large)                                         |
| StatusBar / SplashScreen | Theme-aware                                                                   |

Web fallbacks: every Capacitor call wrapped in `libs/ui-ionic/platform.ts` so calls no-op or fall back gracefully on web.

**As built (student `native/`).** `NativeShellService`: Local Notifications
schedule a repeating daily reminder (id 7001) at `reminderMinute` (default
20:00) whenever remote push is not granted — synced after sign-in and from
the onboarding schedule step, cancelled on sign-out; Browser opens the Stripe
Customer Portal in the in-app browser (a new tab on the web); the status bar
follows the `<html>` theme classes (dark/light/system); the splash hides
once the app boots (`launchAutoHide` 3 s is the safety net). All of it is a
no-op on the web.

## 8. In-app purchases (later)

Apple and Google require their billing for digital subscriptions inside their apps. We will integrate **RevenueCat** to unify Stripe (web) + StoreKit + Play Billing under one entitlement, mirrored to our `Subscription` table via webhook. Architectural prep: `Subscription.source` enum (deferred to phase 11) so our access logic remains payment-provider-agnostic.

## 9. Telemetry

- Page views, screen time per route.
- Funnel events: `onboarding_step_complete`, `lesson_started`, `lesson_completed`, `exercise_submit`, `paywall_shown`, `paywall_cta_tap`, `subscribe_started`, `subscribe_succeeded`.
- Reward events emitted by the orchestrator (kind, xp, coins, multiplier, breakdown).
- Latency: TTFB to API, time-to-render lesson, animation FPS sample.

## 10. Out of scope (initial)

- Live chat / cohort chat (defer; brings moderation cost).
- User-generated lessons.
- Course downloads as a marketed feature (offline reading is a happy side effect, not promoted).
- Apple Watch / Wear OS companions.
- Tablet-specific layouts beyond responsive breakpoints (tablet uses desktop layout).
