# "App vivo" base: motion, sound, imagery and lesson feedback

Status: draft for approval · 2026-12-01 · Project 1 of 3 of the "app vivo" review. Projects 2 and 3 are in `2026-12-01-avatar-and-pets-design.md`.

## 1. Why
The student app works but feels static:
- **Type:** the Inter font is never loaded, so text renders in system fonts.
- **Motion:** navigation uses Ionic's default transitions, and buttons and cards don't respond to touch.
- **Lesson flow:** the lesson is a long scroll with no progress indicator. The quiz gives feedback only after one "Submit" for the whole lesson.
- **Sound:** sounds are oscillator beeps, and they play only on rewards. The `wrong` cue exists but is never played.
- **Imagery:** every empty, error and offline state is an icon.

The goal is to make the whole app feel alive, and to set the motion, sound and illustration language that the avatar and pets projects reuse.

## 2. Goals, non-goals, anti-goals
**Goals**
- Self-hosted Inter (plus JetBrains Mono for code).
- One coherent motion language: page transitions, press feedback, staggered list entry, and lesson progress. All of it respects reduced motion.
- Per-question instant feedback in quizzes, with sound, haptics and animation, plus a lesson progress bar.
- A real sound kit made from CC0 samples, with sounds for answers, taps and rewards. Haptics get their own preference.
- Spot illustrations for every empty, error and offline state and for the onboarding carousel. They use the app's own cast (pets, and later the avatar).

**Non-goals**
- Layout redesigns of pages. Dark-mode palette changes.
- New animation libraries: no Motion, GSAP or Lottie.
- The avatar and pets features themselves (projects 2 and 3).

**Anti-goals**
- Sound on every navigation or scroll. Noise trains people to mute.
- Animations that delay the user. A press response stays under 120 ms, and no transition is over 320 ms.
- Leaking the quiz answer key, or letting instant feedback turn every quiz into a guaranteed pass.

## 3. Constraints (from the code)
- **CSP:** `font-src 'self' data:` (`infra/web/security-headers.mjs:76`), so fonts must be self-hosted.
- **PWA:** the service worker prefetches `/assets/**`, root-level font files, and `/media/**`, where SCSS `url()` assets land (`apps/student/ngsw-config.json`). New assets must sit under those paths. `public/fonts/` would not be cached.
- **Answer key:** the client never receives `correctOptionIds` or `explanation` (`stripQuizAnswers`, `libs/lesson-schema/src/lib/quiz.ts:257`). A failed attempt returns only per-question `correct` booleans (`quizzes.service.ts:201`).
- **Offline bundles already ship salted answer hashes** (`quizAnswerHashes`, `lessons.service.ts:272`, checked by `offline/quiz-hash.ts`).
- **Each quiz block is one question.** A lesson mixes several quiz blocks with content in a single scroll.
- **The motion tokens exist** (`libs/ui-tokens/src/scss/_motion.scss`): durations 0/120/200/320/500/800 ms, easings standard, emphasized, decelerate, accelerate and bounce.
- **Reduced motion and sound preferences** live in `MotionAndSoundService`.

## 4. Approaches (decided 2026-12-01)

| Area | Options considered | Picked | Why |
|---|---|---|---|
| Motion | Native WAAPI/CSS + Ionic `navAnimation`; Motion (motion.dev); GSAP | **Native + Ionic** | Zero dependencies. The `RewardOrchestrator` already uses WAAPI, and reduced-motion handling is already in place. |
| Sound | Kenney CC0 sample packs; a better synth; a paid UI pack | **Kenney CC0** | Real recorded sounds, free, commercial-safe. The synth stays as a fallback. |
| Imagery | Our own cast (pets/avatar) as illustrations; unDraw / Storyset | **Own cast** | One visual language, no style clash, and it reinforces the pets. |
| Quiz UX | Per-question instant check; keep submit-only | **Per-question check** | The biggest single "game feel" gain. |

## 5. Design

### 5.1 Typography
- Add `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` (both OFL 1.1). Import them in `apps/student/src/styles.scss` and `apps/admin/src/styles.scss` (as built: via `pkg:@codify/ui-tokens/scss/fonts`, which declares only the latin + latin-ext faces), so the woff2 files are bundled to `/media/` and prefetched by the service worker.
- Use `font-display: swap`. Load only the latin and latin-ext subsets, which cover English and pt-BR.
- Turn on `font-feature-settings: "cv11", "ss01"` for Inter's straighter digits, plus tabular numbers on counters (XP, coins, timers).

### 5.2 Motion language
A new partial, `libs/ui-tokens/src/scss/_motion-recipes.scss`, holds the shared recipes. A blanket reduced-motion guard goes in `styles.scss`: under `prefers-reduced-motion` or the in-app "reduce motion" setting, all durations become 0 except opacity fades of 120 ms or less.

- **Page transitions:** a custom Ionic `navAnimation` in `ionic-root.component.ts`.
  - Forward: the entering page fades in and rises 12 px over 240 ms, with emphasized easing. The leaving page fades out over 160 ms.
  - Back: the reverse.
  - Tab switches: a 120 ms crossfade.
  - Reduced motion: no transition.
- **Press feedback:** primary buttons, cards, chips, quiz options and tab buttons scale to 0.97 over 120 ms, on `:active` or a pointer-down class for touch. A hover lift of 2 px with a shadow step appears only under `(hover: hover)`. This lives in the `ui-ionic` atoms and molecules, not per page.
- **List entry stagger:** a `cdfStagger` directive sets `--i` on children. A CSS fade-up of 8 px runs over 200 ms with a 40 ms step, capped at 8 items, so long lists don't wait. It runs only on first render, not on refresh.
  - Used on: Today cards, catalog grid, my-courses, shop grid, league rows (first 10).
- **Number changes:** the existing counter tweens (XP, coins) stay. Streak and level chips get a 1.15× pop when their value changes.
- **Skeleton to content:** a 160 ms crossfade instead of a hard swap.

### 5.3 Lesson flow
- **Progress bar:** a slim sticky bar under the lesson header. For a quiz lesson it shows answered questions out of the total. For other lessons it shows scroll progress.
  - The bar fills with the standard easing and gives a small pulse when a question is checked.
  - On desktop (1024 px and wider) the existing side rail gets the same progress.
- **Per-question check:**
  - Each quiz block gets a **"Check"** button, enabled once an answer is chosen. Checking **locks that question**.
  - The result comes from a local hash check against `quizAnswerHashes`, the same salted hashes the offline bundle uses. To make this work online, the lesson GET now includes `quizAnswerHashes`. That exposes nothing new, because any student can already download the offline bundle.
  - Correct answers get a green state, a check icon, a pop (scale 1 → 1.04 → 1 over 200 ms), the `correct` sound and a light haptic.
  - Wrong answers get a red state, a 6 px horizontal shake (3 cycles, 300 ms), the `wrong` sound and a medium haptic. The text says "Not quite — keep going", **without revealing the right option**. The answer key is still revealed only after a passed submit (current server behaviour).
  - **Combo:** 3 or more correct in a row shows a small "3 in a row!" chip, plays the `combo` sound and runs a short confetti burst from the block (the existing `confetti.ts`, 12 particles). This is client-only feedback with no XP. All rewards stay server-authoritative.
- **Finish:** the footer button becomes "Finish" once every question is checked. It submits all locked answers to `POST /lessons/:id/quiz/attempts`, unchanged. The server's score is authoritative, and if the local check ever disagrees, the server wins (it shouldn't). Retry after a fail behaves as today: all answers are cleared.
- **Offline:** the same per-question check works offline from the bundle hashes, and submission queues as today.
- **Completion moment:** the existing done strip becomes a card that enters with the emphasized easing. A cast illustration cheers (§5.5), and the score shows as an animated ring. It stays compact in the lesson footer: one row (illustration ~72 px, ring 56 px, status and rewards; ≲ 160 px of footer with the next-lesson button on phones), larger from 768 px. The `RewardOrchestrator` grant flow is unchanged.

### 5.4 Sound and haptics
- **Kit:** about 14 cues built from Kenney CC0 packs (UI Audio, Interface Sounds, Digital Audio, Impact Sounds):

  | Group | Cues |
  |---|---|
  | Taps | `tap`, `toggle` |
  | Answers | `correct`, `wrong`, `combo` |
  | Rewards | `coin`, `xp`, `reward`, `levelUp`, `badge`, `streak`, `chest` |
  | Navigation | `sheetOpen`, `success` (generic completion) |

  - Processing: trim, 10 ms fades, mono, loudness-normalised with ffmpeg `loudnorm` so all cues sit level, and the quieter UI cues 6 dB lower.
  - Encoded as `.mp3` at 96 kbps, which plays everywhere including iOS Safari. Each file is under 30 KB; about 300 KB total.
  - Stored in `apps/student/public/assets/sfx/`, so the service worker prefetches them. A `LICENSES.md` there lists the source packs.
- **When sounds play:**
  - Answer checks, rewards, combo, and opening a sheet.
  - `tap` plays only on primary "commit" actions: Finish, Adopt, Buy. Check plays `correct` / `wrong` instead (as built).
  - Never on navigation, scrolling, typing or every button.
- **`SoundService` changes** (`libs/gamification-engine`):
  - A cue → sample registry, with preload and decode after the first user gesture.
  - Per-cue gain, a master volume (default 0.6), and `resume()` before playing samples.
  - At most one sound every 60 ms of the same cue.
  - Falls back to the synth cue if a sample fails.
  - `playCue` gains the new cue names.
- **Haptics:** a new preference, `codify.haptics` (`on`/`off`, default on), kept separate from sound. It appears in Profile → Settings and in the lesson settings sheet. A light haptic plays on correct, medium on wrong, and the existing reward intensities stay.

### 5.5 Illustrations: own cast
- **Pet renderer first:** the outlined pet renderer from the pets prototype (approved art rules, avatar-and-pets design §7.4) is productionised **in this project** as `libs/avatar-art` (pet core only). Project 3 extends it.
- **`cdf-spot-illustration`** (in `ui-ionic`) draws a pet plus a prop and an action. Until project 3 ships, it uses a fixed default catalog pet; afterwards, the user's active pet. Each scene is a small SVG composition with idle motion, static under reduced motion.

  | Scene | Composition | Used in (today's icon) |
  |---|---|---|
  | `empty` | pet sleeping, Zzz | my-courses, shop, friends, notifications, downloads, league, skills |
  | `search` | pet with magnifying glass | catalog no results |
  | `notFound` | pet holding a map upside down | lesson/course/profile not found |
  | `error` | pet tangled in a cable | every `cdf-error-state` |
  | `offline` | pet next to an unplugged plug, small cloud | every `cdf-offline-state`, offline gate |
  | `allDone` | pet celebrating with confetti | review "all caught up", lesson completion |
  | `locked` | pet holding a key | forbidden, premium lock |
  | `welcome` 1–3 | pet reading, pet with flame (streak), pet beside a nest | onboarding carousel slides |

- The `cdf-empty-state`, `cdf-error-state` and `cdf-offline-state` molecules get an optional `scene` input that replaces the icon. Every usage listed in §3's research is switched over.
- Sizes: 160 px on mobile, 200 px from 768 px up. `aria-hidden` (the text carries the meaning).

### 5.6 Storybook and docs
- Stories for each scene (light and dark), the press and stagger recipes, the quiz check states, and a "sound board" story that plays every cue.
- Update docs/05 (lesson player as built), docs/07 §11 (timeline incl. answer feedback), docs/10 §4 (sound design: kit and rules), and docs/03 (`avatar-art` lib).

## 5.7 Calls settled after the builder check
- **Lock persistence:** locked answers and their check results are saved per user and lesson in local storage (`codify.quizChecks.<userId>.<lessonId>`, scoped like the offline response cache so another account on the device never restores them) and restored when the lesson reopens. They are cleared on a passed submit (or an offline Finish queued with every answer locally correct), or on "Retry" after a failed submit.
  - This stops a casual reload from re-checking. Server-side check records are out of scope: deliberately failing and retrying already reveals per-question correctness today.
  - The anti-goal is about not revealing the right option and not making the pass free. It is not about building a tamper-proof client.
- **`libs/avatar-art` pet core:** the full outlined renderer from the prototype, ported to typed TypeScript.
  - Inputs match project 3's catalog art JSON exactly: `{ kind: 'species', species, c1, c2, material, rarePart, accessory }` and `{ kind: 'monstro', genes… }`.
  - Included: the 10 species, the monstrinho part system, materials, rare parts and accessories.
  - Not included (project 3 adds them): the catalog seed, persistence, nest logic.
- **Default scene pet:** the base "Capybara" catalog entry (`kind: 'species', species: 'capivara'`), until project 3 provides the user's active pet.
- **Scene props sit beside or in front of the pet. Pets don't grip.** For example, the magnifying glass is held up at the side of its stubby arm, the map lies in front, and the key hangs on a string. Sleeping uses the existing `sleepy` eyes plus Zzz. Celebrating uses a hop plus the existing confetti. No new limbs are needed.

## 6. Testing
- **Unit:**
  - quiz-check logic (hash match per kind, lock rules, combo counting)
  - `SoundService` (registry, throttle, fallback, gain)
  - `HapticsService` preference
  - stagger cap
  - `navAnimation` returns no-op under reduced motion
- **API:** the lesson GET includes `quizAnswerHashes`, and the answer key is still stripped.
- **Headless Chrome** (per project practice, a green build isn't enough):
  - Load Today, a lesson and the catalog; check that the fonts load from `/media/`.
  - Check a right and a wrong answer, then Finish.
  - Open each empty, error and offline scene.
  - No console errors.
- **Storybook a11y run stays green.**

## 7. Left to the builder
- Which exact Kenney files map to which cue, including the gain values.
- Scene art details, within the approved pet art rules.
- The progress-bar visual details and the exact transition curves, within the tokens.
- Getting the Kenney packs: kenney.nl's download flow is JavaScript-only, so fetch them manually or from the official itch.io page. Check the CC0 notice inside each pack.
