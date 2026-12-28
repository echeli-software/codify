# 05 — Student App

Single Ionic + Capacitor + Angular codebase. Three deploy targets:

- **iOS** (App Store)
- **Android** (Play Store)
- **Web/PWA** at `codify.app` (Cloudflare Pages)

Same routes, same components — divergence only via responsive layout and Capacitor-availability checks.

## 1. Responsive philosophy (the non-trivial bit)

Ionic is mobile-optimized by default. To make the web experience comfortable on big screens, we apply three rules:

1. **AppShell adapts**: tabs at the bottom on mobile, transformed into a left sidebar at `md` (768px+); a header bar appears on desktop with breadcrumb + global search + the user's pet badge and level summary.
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
- **Today**: two columns under the hero at `≥ lg`, max width 1120 px. Left
  (about 2/3): continue learning, reviews due, recommendations. Right (about
  1/3, at least 300 px): streak week, daily quests, XP and coins, league,
  friends' activity. The hero, promo banner and cached-data chip span both.
  The DOM order is the phone order, so tab order does not change; the right
  column is one run of it. A skeleton holds the streak week's place while
  loading.
- **Lesson player**: side rail with module outline appears `≥ lg`; on smaller screens, outline lives behind a hamburger button.
- **Bottom sheets → side panels**: `BottomSheet` molecule renders as `<ion-modal>` on mobile, as a side `Drawer` (right-edge) on `≥ md`.
- **Pets / Look**: the portrait preview on the left, the frame, habitat, trick and colour pickers on the right at `≥ md`; stacked on mobile.
- **Typography scales** with breakpoint via fluid type tokens (CSS `clamp()`).
- **Hover states** only for `(hover: hover)` — never on touch.

## 2. Navigation map

```
Tabs (mobile) / Sidebar (desktop)
├── Today          (home / next-up)
├── Learn          (catalog → course → lesson)
├── Pets           (collection, Códex, nests, Look)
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
3. **Track picker**: top-3 recommended courses based on goal. Pick one to start (others suggested later). _As built_ (`recommendForGoal`, also ranking Today's "Recommended for you"): courses in a category the admin tagged for the goal (`Category.goals`, Admin → Categories → "Onboarding goals") come first, then keyword matches on the title or category name, then the rest in catalog order.
4. **Schedule**: choose daily reminder time (default 8 PM local).
5. **First lesson**: launches the first lesson of the chosen course; lesson is short and winnable.
6. **First reward**: lesson complete → coin + XP shower → free starter nest → adopt and name a pet (docs/08 §10) → return to Today.

Total: ≤ 60 seconds to first reward (excluding lesson read time). Skip allowed at any step except sign-in and date of birth.

**As built — a modal.** The flow (`cdf-onboarding-flow`) is a modal `<dialog>` over the whole app, like the date-of-birth gate: the tab bar, the side rail and Today under it cannot be focused or clicked until the flow ends or is skipped, and Escape does not close it. It follows the router, so it closes when the app leaves Today (the under-12 exit) and nothing modal is left over the next page. On the web the cookie banner is docked inside the dialog under the step (`cdf-consent-banner mode="docked"`), so the choice can be made during onboarding and the banner never covers a step's buttons; the banner under the dialog closes with it (`ConsentPrompt`).

**As built — date of birth (docs/14 "Minors").** `cdf-birth-date-form` has three labelled fields (day, month name, year) in one fieldset, in the locale's order (pt-BR dd/mm/aaaa, en-US mm/dd/yyyy). It has no date picker, and errors are announced with `role="alert"`. It sends `PUT /me/birth-date` once. The date is checked on the device first and then by the API on the account's time zone. Under 12, the API deletes the account at once and answers 403 `AGE_BELOW_MINIMUM`. The app then ends the session (`AppSessionService.endDeletedAccount`: auth first, then the local queue, identity cache and downloads, with no telemetry) and shows `/account/too-young`, "Codify is for ages 12 and up", signed out. Existing users with no date get the same form as a one-time blocking modal `<dialog>` over the shell (`cdf-birth-date-gate`; Escape does not close it). On Today it waits while first-run onboarding decides or shows, because onboarding asks first.

### Today

- Greeting with user's display name and level. The streak count is in the shell
  header; the hero shows a streak chip only when the streak week cannot be shown
  (offline with a cached week from another day).
- "Continue learning" card — last lesson resume button. _As built:_ it sits directly under the greeting, as the one filled (violet) block on the page.
- "Reviews due" card, only when `reviewsDue > 0` and online, linking to `/skills/review`.
- The streak week (`cdf-streak-widget`): the last seven days with weekday and state, and how many more days earn the next adoption invite. A lesson queued offline already counts for today; a cached week from another day is hidden. Banked freezes show in its header.
- Daily quests (one card, three rows with progress bars), above the XP and coins card, with a closing line when all are done.
- "Recommended next" — 1–3 lessons based on track + drop-off prediction.
- League rank widget (current tier, current rank, the plain reset day, no countdown).
- Coin balance + "Open shop" link.
- The user's pet portrait in its habitat scene (`scene` size, with mood and reactions; before there is a pet, the mascot with one line: finish a lesson to meet your first pet, or a button to the waiting nest), linking to `/pets`. It hops after a lesson and plays the equipped trick on a level-up. The free starter nest sheet shows after the first lesson (docs/08 §10). There is no human avatar.
- Friends activity feed (opt-in; small).

- _As built (savings goal):_ the XP and coins card shows the shop item being
  saved for: picture, name, bar, "120 of 250 coins" or "You can get it now",
  and a plain end date when its sale ends. Tapping it opens the item in the
  shop (`/shop?item=<id>`). Hidden with the shop flag off.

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
- Curriculum: a winding path per module (`cdf-lesson-path`). Nodes are done (green check), current (pulsing, with the learner's pet beside it), open, or premium (lock). Tapping a node selects it; a card pinned to the bottom shows that lesson with Open / Review / See plans and its offline download. Free and premium lessons are labelled under the title.
- Course cards without an uploaded cover draw one (`cdf-course-card`): one of six tones picked from the title, plus the title's initial.
- Reviews / ratings (later phase).
- Related courses.

### Learn → Lesson player

- Header: progress in module, "Exit" (with confirm if unsaved), settings (text size, audio toggle).
- _As built (focus mode):_ on phones, inside `/lessons/:id` the shell hides its stats header and the tab bar (`ShellPage.focus`; the header stays in the DOM for the reward fly targets). The lesson toolbar is back arrow, a 12 px progress pill in place of the title, outline and settings. Desktop keeps the sidebar and header.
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
  arrive only after a passed submit. A failed submit explains the questions
  answered right, and says nothing more about the missed ones. Locked answers persist per user and
  lesson in local storage (`codify.quizChecks.<userId>.<lessonId>`; another
  account on the device never sees them), so a reload does not
  allow re-checking; they clear on a passed submit. **Try again**
  keeps the right answers and reopens only the missed questions; after a
  failed submit only the right ones stay stored, so leaving and coming back
  finds the same. A progress
  bar (`cdf-lesson-progress`, repeated with a percent label at the top of
  the ≥ 1024 px side rail) tracks checked questions, a combo chip with a
  12-particle burst appears from 3 correct in a row, and **Finish** submits
  the locked answers (the server still re-grades). With no hashes (older
  API) the page falls back to the plain Submit gate. Completing a lesson
  shows `LessonCompletionCard` in the footer: a compact row (~88 px tall on
  phones) with the `allDone` pet scene, score ring, status and rewards.
  When the reward grew a pet (`RewardResult.petGrowth`) the card also says by
  how much, or that it reached a new stage; offline there is no such line.
  The card also lists what else the reward brought (docs/07 §11), so no
  toast covers it. A
  learner with no pet yet gets "Meet your first pet" (to the starter nest on
  Today) before "Next lesson".
- _As built (Today, quests done):_ see docs/07 §8. Today also reloads when it
  is entered or reopened on a new day, or by another learner, so old quests do
  not stay on screen, and asks for the quests again once offline lessons sync.
- _As built (hints):_ a wrong answer shows the author's `hint` under "Not
  quite", also offline, and keeps it in sight during the retry (docs/06).
- _As built (finished quiz):_ a completed quiz opens as a study page: the
  latest passed attempt with the learner's answers, the right ones and every
  explanation (`GET /lessons/:id/quiz/attempts/passed`, 204 when there is
  none). The page waits for the course progress before drawing a quiz, so the
  questions never flash up blank. The copy is cached per user for offline.
  **Practice again** starts a clean run with its own footer; it needs the
  network, is never queued, stores no checks, pays nothing and cannot undo the
  completion. A failed run says so, and "Back to my answers" (or leaving)
  brings the study page back.
- _As built (study buddy):_ `cdf-study-buddy` sits beside the quiz button: the
  learner's pet (the Capybara before the first adoption) hops on a right
  answer and says one line on each check, how many were right after a failed
  submit, and what is left. It is `aria-hidden`: the question's own feedback
  is what screen readers announce.
- _As built (announcements):_ a live region must be on the page before its
  text, or TalkBack skips it. Where the answers lock in the same moment (a
  quiz check, a review result) even that is not enough: use the CDK
  `LiveAnnouncer`, which waits a little.
- _Completing:_ non-quiz lessons use "Mark complete" with the `success` cue.
- _Exercise editor:_ Monaco (lazy chunk, JS / TS / Python / HTML / CSS
  grammars) on devices with a fine pointer; on touch-only devices the native
  textarea stays — Monaco lists mobile browsers as unsupported and its
  selection / IME handling on soft keyboards is unreliable.

### Learn → Quiz / Exercise / Scenario

Each lesson type has a dedicated runner:

- **Quiz**: question, options (radio/checkbox/match), instant per-question Check (as built: see the Lesson player notes above — wrong feedback never reveals the right option; explanations arrive on submit, for the questions answered right). Score stored as `Progress.scorePct`.
- **Exercise** (`ExerciseRunner`): Monaco editor (themed), visible tests panel, "Run" (visible only) and "Submit" (all tests). Verdict UI animates in. Hidden tests reveal after pass.
- **AI prompt** (`AiPromptPlayground`): user composes a prompt, submits. Server runs against a graded rubric (deterministic checks first; LLM-judged later). Rubric items light up green as criteria are met.
- **Scenario** (`ScenarioRunner`): branching dialogue with choices; outcome scored on a rubric; can replay with different choices.

### Pets (`/pets`)

There is no Avatar tab and no avatar editor: `/avatar` is gone and falls to the catch-all redirect to Today. The pet is the user's identity (docs/08 §1), so its page is where the look is set.

- Tabs **Meus / Codex / Ninho**: the collection (rarity and family are visible to the owner only), the Códex with silhouettes and a counter, and the nest panel (revealed candidates, the odds table, one free reroll, adopt and name). Choosing the active pet, naming (moderated, max 20), the accessory and "Mentor this one" are here; all are online-only (docs/16).
- **Mentor rule.** The pet that receives the shared XP shows "Growing with {active pet nickname}"; once the active pet is adult, any non-adult pet has "Mentor this one", and a "Let it pick for me" action clears the choice (docs/08 §10).
- **Look section**: a live preview of the user's own portrait and pickers for **frame**, **habitat**, **trick** and **identity colour** (12 free colours), plus the pet's accessory, each with a "Find more in the shop" link. Frame, habitat and trick equips are instant and work offline; colour and accessory need a connection and say so. With no pet: "Adopt a pet to dress it up", and the colour picker still works.

### Shop

- Tabs / chip filters by item category.
- Filter by rarity, affordability, premium-only, limited-drop. What the learner can buy now is listed first, owned items last.
- Item card: thumbnail, name, rarity glow, cost (with affordability check), required level if any.
- _As built:_ "Within reach" (three cheapest items the learner could get with coins) comes first. The detail sheet has "Save for this" (docs/08 §7).
- Limited-drop section pinned under it. It shows a plain date ("Available until 31 Oct. Returns next year."), never a countdown.
- Item detail sheet (bottom on mobile, side on desktop): big preview, full description, "Try on" (preview over the user's own pet portrait without buying; an accessory card says "Fits N of your 200 possible pets" and the sheet warns if the active pet can't wear it), "Buy" CTA with coin balance check.
- After buy: coin debit animation + unlock toast + offer to equip immediately.

### Inventory

- Grouped by slot, then by acquisition date.
- Equip / unequip per item; multi-select bulk equip set.

### League

- Current tier badge and the plain reset day ("New week starts Sunday" in Brazil: the weekday of the reset time in the device's timezone), no countdown.
- Leaderboard table (virtualized, current user pinned to bottom or own row highlighted).
- Promotion / relegation thresholds visualized.
- Past weeks history.
- Each row shows the member's **pet portrait** (`badge`, 32 px, the habitat as its swatch colour) and the display name; never a nickname, rarity or mood. A "Report" action sits on other members' rows (docs/14 §13.3).
- As built (docs/14 "Minors"): every row shows the display name. Members with `profileVisible: false` (minors, or members with no date of birth, who aren't the viewer's friend) get no link to their profile.

### Friends

- Friends list with quick "nudge" (sends `FRIEND_NUDGE` notification) and "compare" (mini side-by-side stats).
- Add by email / by share link (`?ref=<userId>`).
- Friend requests inbox.
- Rows and requests show the friend's pet portrait (`badge`) and display name, with a "Report" action (docs/14 §13.3).
- As built (docs/14 "Minors"): the "share my activity" toggle is disabled for users under 18 (or with no date of birth), with the reason shown. The API refuses the opt-in with 403 `AGE_RESTRICTED`.

### Profile

- The user's own `card` portrait with the pet's nickname and a "Change look" link to `/pets`; the **public profile** preview shows what others see: the portrait, the moderated nickname and the species name, never rarity, mood, stage or a Códex count. A "Report" action is in the overflow menu of other people's profiles.
- Credits (Versilian Studios, Kenney, fonts) in "Art & licenses" (pt-BR "Arte e licenças"); the old Adventurer and DiceBear lines are gone.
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

### Weekly recap (`/recap`)

- _As built:_ last week's numbers (`GET /me/weekly-recap`, docs/10 §1) and the
  lesson to go on with, the same one as on Today. A week with nothing studied
  (204) shows a calm empty state and still offers a start. The last answer is
  cached per user for offline. Not in the menu: it is reached from the Monday
  card on Today (decided from `streak.studiedLastWeek` in the summary, no request of its own), the inbox
  and the email.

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
- **Identity bundle**: the active pet, the equipped frame, habitat and trick, the identity colour and the display name are always cached (IndexedDB) so the portrait renders offline, even after eviction of older course downloads. Pet, habitat and frame art is code, so nothing is prefetched for it; only uploaded item sprites live in the `codify-assets-v2` cache. The auth provider's photo is never read or cached. With no cached pet the shell draws the initials portrait.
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
