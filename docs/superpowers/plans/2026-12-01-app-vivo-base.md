# "App vivo" base: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the student app feel alive with:
- self-hosted fonts
- a shared motion language
- per-question quiz feedback with a progress bar
- a CC0 sound kit with a separate haptics preference
- pet-based spot illustrations

**Architecture:**
- Motion is CSS and WAAPI only. Recipes live in `ui-tokens`. Page transitions are a custom Ionic `navAnimation`.
- Quiz checks run on the client against salted answer hashes, which the lesson GET now returns. Locked checks persist in local storage. The final grade is still the existing server attempt endpoint.
- The approved pet renderer is ported to a new lib, `libs/avatar-art`. `ui-ionic` uses it to draw spot illustrations.

**Tech stack:**
- Angular 21 (signals, standalone, OnPush), Ionic 8 (`createAnimation`)
- NestJS + Prisma (API)
- Jest, Storybook 10
- Nx 22, pnpm 10
- ffmpeg, only for the one-off sound build script

**Spec:** `docs/superpowers/specs/2026-12-01-app-vivo-base-design.md`. It builds on the pet art rules in `docs/superpowers/specs/2026-12-01-avatar-and-pets-design.md` §7.4.

**Prototype sources (port, don't reinvent):** `docs/superpowers/specs/assets/pet-prototype/`.
- `core.js` holds the monstrinho renderer, species drawing, accessories and materials.
- `catalog.js` adds 5 species, the extra accessories (`coroa`, `laco`, `flor`, `estrela`, `cartola`, `carnaval`, `folhas`) and the country items.
- `codex-200.html` and `pets-editor.html` are the approved visuals.

## Global Constraints
- **Commands:** run every Nx command as `NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm nx …`, or through the `pnpm nx` script. pnpm is pinned at 10.28.0.
- **Motion durations:** press feedback ≤ 120 ms. Transitions ≤ 320 ms: forward 240 ms emphasized, leave 160 ms, tab crossfade 120 ms. Stagger: 200 ms fade-up of 8 px, 40 ms step, capped at 8 items.
- **Reduced motion:** when the OS `prefers-reduced-motion` is on, or `MotionAndSoundService.reducedMotion()` is true, every duration is 0 except opacity fades of 120 ms or less.
- **Answer key:** the client must never receive `correctOptionIds` or `explanation` before a passed attempt. Wrong-answer feedback must not reveal the right option.
- **Sound rules:** never play on navigation, scroll, typing or generic buttons. `tap` plays only on Finish, Adopt and Buy; Check plays `correct` / `wrong` instead (as built). Master volume defaults to 0.6. The same cue is throttled to once every 60 ms.
- **Assets:** sound files go under `apps/student/public/assets/sfx/` and fonts come in through SCSS `url()` (they land in `/media/`). Both paths are prefetched by `ngsw-config.json`. Never use `public/fonts/`.
- **i18n:** every new string gets an `en-US` source plus a `pt-BR` translation in `libs/i18n/src/strings/{en-US,pt-BR}/{ui,student}.json`.
- **Pet art:** outline `#2a2238`, width 1.6. Species viewBox `-8 -12 136 136`, monstrinho viewBox `-4 -8 128 128`. Pets never grip props.
- **Verification:** after each task, run the touched projects' tests. At the end, also run headless Chrome over the real app, because a green `nx build` is not enough.

## Review Focus
1. **Reload after a wrong check:** the question must still be locked as wrong. Covered by a test in Task 9.
2. **Lesson opened offline from a bundle:** checks must work from the bundle's hashes. Covered by a test in Task 11.
3. **Quiz kinds `match` and `order`:** the token form must match the server's hashing (`matchToken`, `orderAnswerTokens`), or every answer reads as wrong. Covered by a test in Task 9.
4. **Retry after a failed Finish:** checks are cleared and the questions unlocked. **Passed:** checks cleared and the store emptied. Covered by tests in Tasks 9 and 11.
5. **Sound muted or AudioContext missing (jsdom, old Safari):** no throw and no AudioContext created when muted. **Sample fetch fails:** falls back to the synth cue. Covered by tests in Task 6.

---

### Task 1: Self-hosted Inter and JetBrains Mono

**Files:**
- Modify: `package.json` (add deps), `apps/student/src/styles.scss`, `apps/admin/src/styles.scss`
- Modify: `libs/ui-tokens/src/scss/_typography.scss` (family names)

**Interfaces:**
- Produces: the CSS families `'Inter Variable'` and `'JetBrains Mono Variable'`, available app-wide through `--cdf-font-family-sans` and `--cdf-font-family-mono`.

- [ ] **Step 1:** `pnpm add -w @fontsource-variable/inter @fontsource-variable/jetbrains-mono`. Both are OFL 1.1; note that in the commit body.
- [ ] **Step 2:** In both app `styles.scss` files, `@use` or `@import` only the latin and latin-ext subset CSS files (`@fontsource-variable/inter/wght.css` is fine if the subsets can't be split). Set `$font-family-sans: 'Inter Variable', 'Inter', system-ui, …` and `$font-family-mono: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, …`. Add `font-feature-settings: "cv11","ss01"` on `body`, and a `.cdf-tabular { font-variant-numeric: tabular-nums }` utility, applied in `coin-counter`, `xp-bar`, `streak-chip`, `level-badge`.
- [ ] **Step 3:** Run `pnpm nx build student`, then `ls dist/apps/student/browser/media | grep -i inter`. Expected: at least one `inter-*.woff2`.
- [ ] **Step 4:** Run `pnpm nx build admin`. Expected: success.
- [ ] **Step 5:** Commit: `feat(ui): self-host Inter and JetBrains Mono (OFL)`.

### Task 2: Motion recipes, reduced-motion class and press feedback

**Files:**
- Create: `libs/ui-tokens/src/scss/_motion-recipes.scss`
- Modify: `libs/ui-tokens/src/scss/index.scss` (forward it), `apps/student/src/styles.scss` (global guard)
- Modify: `libs/gamification-engine/src/lib/motion-and-sound.service.ts`
- Modify the `.scss` of: `atoms/app-button`, `atoms/app-card`, `atoms/app-chip`, `molecules/course-card`, `molecules/lesson-item`, and the tab buttons in `organisms/app-shell/app-shell.ts`. Also the quiz options in `libs/ui-bootstrap/src/lib/organisms/lesson-block-renderer/*.scss`.
- Test: `libs/gamification-engine/src/lib/services.spec.ts`

**Interfaces:**
- Produces:
  - SCSS mixins `cdf-press()` (scale .97 on `:active` and `.cdf-pressed`, 120 ms standard), `cdf-hover-lift()` (only inside `@media (hover:hover)`, translateY(-2px) plus an elevation step) and `cdf-fade-up($i-var: --cdf-i)`.
  - The `html.cdf-reduced-motion` class, kept in sync by `MotionAndSoundService`.

- [ ] **Step 1: Failing test.** `it('mirrors reducedMotion onto <html> as cdf-reduced-motion')`: `setMotionPref('off')`, flush effects (`TestBed.flushEffects()`), then expect `document.documentElement.classList.contains('cdf-reduced-motion')` to be true. `setMotionPref('on')` makes it false.
- [ ] **Step 2:** Run `pnpm nx test gamification-engine --testPathPattern=services.spec`. Expected: FAIL.
- [ ] **Step 3:** Add an `effect()` in the `MotionAndSoundService` constructor that toggles the class. Guard `typeof document`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Write the recipes. In `styles.scss`, add the guard: under `@media (prefers-reduced-motion: reduce)` and under `html.cdf-reduced-motion`, set `*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }`. Explicitly allow `.cdf-fade-only { transition: opacity 120ms }`. Apply `cdf-press` and `cdf-hover-lift` to the listed components.
- [ ] **Step 6:** Run `pnpm nx test ui-ionic` and `pnpm nx test ui-bootstrap`. Expected: PASS, with no snapshot breaks (update snapshots only for class or style changes).
- [ ] **Step 7:** Commit: `feat(ui): motion recipes, press feedback and reduced-motion class`.

### Task 3: Page transitions

**Files:**
- Create: `apps/student/src/app/platform/nav-animation.ts`, `apps/student/src/app/platform/nav-animation.spec.ts`
- Modify: `apps/student/src/app/platform/ionic-root.component.ts:26` (`IONIC_CONFIG`)

**Interfaces:**
- Produces: `cdfNavAnimation(baseEl: HTMLElement, opts: { enteringEl: HTMLElement; leavingEl?: HTMLElement; direction?: 'forward' | 'back' }, reduced: () => boolean): Animation`. The second argument is Ionic's `TransitionOptions`.

- [ ] **Step 1: Failing tests:**
  - `it('forward: 240ms enter, translateY 12px→0 and opacity 0→1')`: `getDuration()` is 240, and the keyframes of the entering child animation hold those values.
  - `it('back: reverses')`: the entering element goes from -12 px.
  - `it('reduced motion: duration 0')`.
- [ ] **Step 2:** Run `pnpm nx test student --testPathPattern=nav-animation`. Expected: FAIL.
- [ ] **Step 3:** Implement with `createAnimation()` from `@ionic/angular/standalone` and the emphasized easing `cubic-bezier(0.3,0,0,1)`. Leaving: opacity 1→0 over 160 ms. Wire `navAnimation: (b, o) => cdfNavAnimation(b, o, () => motion.reducedMotion())` into the Ionic config, injecting `MotionAndSoundService`. For the tab crossfade, give `ion-tabs` an `ion-router-outlet` animation of 120 ms opacity only.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(student): custom page transitions`.

### Task 4: Stagger, value pop and skeleton crossfade

**Files:**
- Create: `libs/ui-ionic/src/lib/internal/stagger.directive.ts`, `…/stagger.directive.spec.ts` (export from `libs/ui-ionic/src/index.ts`)
- Modify: `molecules/streak-chip`, `molecules/level-badge` (pop on value change), `atoms/app-skeleton` (160 ms crossfade)
- Modify: `apps/student/src/app/pages/today.page.html`, `catalog.page.ts`, `my-courses.page.ts`, `shop.page.ts`, `league.page.ts` (add `cdfStagger` to the list containers)

**Interfaces:**
- Produces: the directive `[cdfStagger]` (selector `[cdfStagger]`, standalone). It sets `--cdf-i: min(index, 7)` on each direct element child once, after the first non-empty render. It adds the class `cdf-stagger` to the host, which applies `cdf-fade-up`.

- [ ] **Step 1: Failing tests:**
  - `it('sets --cdf-i 0..7 and caps at 7 for later children')` with 10 children.
  - `it('does not re-stagger when the list re-renders')`: change the children; the class has already been removed after `animationend`, or a `done` flag prevents re-adding it.
  - `it('streak-chip adds cdf-pop for one animation when value changes, not on first render')`.
- [ ] **Step 2:** Run `pnpm nx test ui-ionic --testPathPattern="stagger|streak-chip"`. Expected: FAIL.
- [ ] **Step 3:** Implement the directive with `afterNextRender` plus `MutationObserver`-free logic: read `host.children` once the host has children. Value pop: in `streak-chip` and `level-badge`, an `effect` on the value input toggles `cdf-pop` (keyframe scale 1→1.15→1 over 200 ms, bounce easing), skipping the first run. Skeleton: `app-skeleton` fades out over 160 ms (the `cdf-fade-only` class) when its host's content replaces it. Content that follows a skeleton gets a 160 ms opacity fade-in through the `.cdf-fade-only` utility.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Apply the directive in the listed pages (league: first 10 rows only, through `@if ($index < 10)` or a wrapper).
- [ ] **Step 6:** Commit: `feat(ui): staggered list entry, value pop and skeleton crossfade`.

### Task 5: Sound kit assets

**Files:**
- Create: `tools/scripts/build-sfx.mjs`, `tools/scripts/sfx-map.json`, `apps/student/public/assets/sfx/*.mp3`, `apps/student/public/assets/sfx/LICENSES.md`

**Interfaces:**
- Produces 14 files named exactly after the cues: `tap`, `toggle`, `correct`, `wrong`, `combo`, `coin`, `xp`, `reward`, `levelUp`, `badge`, `streak`, `chest`, `sheetOpen`, `success`, each `.mp3`.

- [ ] **Step 1:** Get Kenney's CC0 packs: *UI Audio*, *Interface Sounds*, *Digital Audio*, *Impact Sounds* (kenney.nl or the official kenney itch.io page; the download needs a browser, so ask the user if blocked). Unzip each into its own folder outside the repo, e.g. `~/Downloads/kenney/<pack>/`. Confirm the CC0 `License.txt` in each.
- [ ] **Step 2:** Write `sfx-map.json`: `{ "<cue>": { "src": "<pack>/<file>.ogg", "gainDb": <number> } }`. UI cues (`tap`, `toggle`, `sheetOpen`) at -6 dB relative to the others. Choose files by listening: `correct` bright and rising, `wrong` soft low thud (never harsh), `combo` a short sparkle, `levelUp` and `chest` the longest (≤ 1.2 s).
- [ ] **Step 3:** `build-sfx.mjs <packsRoot>`: for each cue, run `ffmpeg -i src -af "silenceremove=1:0:-50dB,afade=t=in:d=0.01,areverse,silenceremove=1:0:-50dB,areverse,afade=t=out:st=…:d=0.01,loudnorm=I=-16:TP=-1.5,volume=<gainDb>dB" -ac 1 -b:a 96k out.mp3`. It fails if any output is 30 KB or larger.
- [ ] **Step 4:** Run `node tools/scripts/build-sfx.mjs ~/Downloads/kenney`, then `ls -la apps/student/public/assets/sfx`. Expected: 14 mp3 files, each under 30 KB, about 300 KB total.
- [ ] **Step 5:** Write `LICENSES.md` (pack names, URL, CC0 1.0, "credit: Kenney (kenney.nl)").
- [ ] **Step 6:** Commit: `feat(student): CC0 sound kit (Kenney) and build script`.

### Task 6: SoundService v2

**Files:**
- Modify: `libs/gamification-engine/src/lib/sound.service.ts`, `libs/gamification-engine/src/lib/types.ts` (if cues live there), `libs/gamification-engine/src/index.ts`
- Modify: `apps/student/src/app/app.config.ts` (provide the sample base URL)
- Test: `libs/gamification-engine/src/lib/services.spec.ts`

**Interfaces:**
- Produces:
  - `type SoundCue = 'tap'|'toggle'|'correct'|'wrong'|'combo'|'coin'|'xp'|'reward'|'levelUp'|'badge'|'streak'|'chest'|'sheetOpen'|'success'`.
  - `SFX_BASE_URL: InjectionToken<string>`. Student provides `'/assets/sfx/'`; when it is absent there are no samples and the synth only.
  - `SoundService.playCue(cue: SoundCue): void`, `preload(): Promise<void>`, `setVolume(v: number): void` (clamped 0..1, default 0.6).
  - `CUE_FOR_KIND` stays and maps reward kinds onto these cues: lesson etc → `reward`, streak milestone → `streak`, badge → `badge`, levelUp and league → `levelUp`, chest → `chest`.
  - `SYNTH_FALLBACK: Record<SoundCue, keyof typeof SOUND_CUES>`. Add synth definitions for `correct` (two rising sine notes) and `combo` (three-note sparkle). Map `tap`, `toggle` and `sheetOpen` to a 40 ms soft tick.

- [ ] **Step 1: Failing tests** (fake `AudioContext` and `fetch`):
  - `it('does not create an AudioContext when muted')`
  - `it('preload fetches and decodes every cue once, after the first pointerdown')`
  - `it('playCue uses the decoded buffer with per-cue gain × master volume')`
  - `it('throttles the same cue within 60ms but not different cues')`
  - `it('falls back to synth when the sample failed to load')`
  - `it('resumes a suspended context before playing a sample')`
- [ ] **Step 2:** Run `pnpm nx test gamification-engine --testPathPattern=services.spec`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - one `GainNode` master;
  - per cue, a gain of 1, except `tap`/`toggle`/`sheetOpen` at 0.5, applied on top of the baked dB;
  - a `document.addEventListener('pointerdown', …, { once: true })` that triggers `preload()`;
  - `registerSample` kept for back-compat, now keyed by `SoundCue`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Wire the remaining cues. Keep docs/07 §11's rule: at most one SFX per orchestration call.
  - `BottomSheet` (`libs/ui-ionic/src/lib/molecules/bottom-sheet`) plays `sheetOpen` on open. Inject `SoundService` there; ui-ionic already imports `@codify/gamification-engine`.
  - Shop Buy plays `tap` on press and `coin` on a successful purchase (`apps/student/src/app/pages/shop.page.ts`).
  - Theme, sound and vibration toggles play `toggle`, only when sound is being turned on or is on.
  - Non-quiz "Mark complete" plays `success` when no reward celebration follows.
  - Test: `it('bottom sheet plays sheetOpen once per open')`.
- [ ] **Step 6:** Commit: `feat(gamification): sample-based SoundService with preload, throttle and fallback`.

### Task 7: Haptics preference

**Files:**
- Modify: `libs/gamification-engine/src/lib/motion-and-sound.service.ts`, `haptics.service.ts`
- Modify: `apps/student/src/app/pages/profile.page.ts` (settings row next to sound, ~:503-577), `apps/student/src/app/pages/lesson.page.ts` (settings sheet, ~:463-471)
- Modify: `libs/i18n/src/strings/{en-US,pt-BR}/student.json`
- Test: `libs/gamification-engine/src/lib/services.spec.ts`

**Interfaces:**
- Produces: `MotionAndSoundService.hapticsEnabled: Signal<boolean>` and `setHapticsPref(p: 'on' | 'off')`, stored in localStorage `codify.haptics`, default `'on'`.
- i18n keys:
  - `student.settings.haptics`: "Vibration" / "Vibração"
  - `student.lesson.settings.haptics`: same text

- [ ] **Step 1: Failing tests:**
  - `it('haptics default on, persists off')`
  - `it('HapticsService.impact is a no-op when haptics are off')`: the adapter is not called.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Add the toggle rows; the `data-testid`s are `profile-haptics-toggle` and `lesson-haptics-toggle`.
- [ ] **Step 4:** Run `pnpm nx test gamification-engine` and `pnpm nx test student --testPathPattern="profile|lesson"`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: separate vibration (haptics) preference`.

### Task 8: Lesson GET returns quiz answer hashes

**Files:**
- Modify: `apps/api/src/app/lessons/lessons.service.ts:126-141` (`getById`, student branch), plus the lesson DTO/response type
- Modify: `libs/api-client/src/lib/*lessons*` (response type)
- Test: `apps/api/src/app/lessons/lessons.service.spec.ts` (or the existing lessons spec)

**Interfaces:**
- Produces: `LessonResponse.quizAnswerHashes?: { algorithm: 'sha256'; salt: string; hashes: Record<string, string> }`. Present only for a STUDENT whose doc has at least one quiz. It uses a fresh `randomUUID()` salt per request and `buildQuizAnswerHashes(doc, salt)`, the same as the offline bundle.

- [ ] **Step 1: Failing test:** `it('student GET of a quiz lesson includes quizAnswerHashes and still strips the key')`:
  - Use the kitchen-sink fixture.
  - `contentJson` has no `correctOptionIds` and no `explanation`.
  - The `hashes` keys equal the 4 quiz ids.
  - `checkQuizAnswerHash(hashes[id], salt, id, quizKeyTokens(q))` is true for each, and false for a wrong token set.
  - Also `it('non-quiz lesson has no quizAnswerHashes')`.
- [ ] **Step 2:** Run `pnpm nx test api --testPathPattern=lessons`. Expected: FAIL.
- [ ] **Step 3:** Implement. Add the field to the api-client type.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(api): lesson GET returns salted quiz answer hashes for instant checks`.

### Task 9: Quiz check logic and persistence

**Files:**
- Create: `apps/student/src/app/pages/lesson/quiz-checks.ts`, `apps/student/src/app/pages/lesson/quiz-checks.spec.ts`

**Interfaces:**
- Consumes: `quizAnswerHash`/`checkQuizAnswer` from `apps/student/src/app/offline/quiz-hash.ts`, and the `quizAnswerHashes` shape from Task 8.
- Produces:
  - `interface QuizCheck { answer: string[]; correct: boolean }`
  - `type QuizChecks = Record<string, QuizCheck>`
  - `async function checkQuiz(hashes: { salt: string; hashes: Record<string, string> }, quizId: string, answerTokens: readonly string[]): Promise<boolean>`
  - `function comboCount(order: readonly string[], checks: QuizChecks): number`: consecutive correct checks ending at the most recently checked question, in check order.
  - `class QuizCheckStore { load(userId, lessonId): QuizChecks; save(userId, lessonId, checks): void; clear(userId, lessonId): void }`, using localStorage key `codify.quizChecks.<userId>.<lessonId>` (as built: scoped per user; no user id → nothing saved or restored). Invalid JSON loads as `{}`; storage throwing is swallowed.

- [ ] **Step 1: Failing tests:**
  - `it('single/multiple: correct when tokens match the key regardless of order')`
  - `it('match: uses matchToken(option,target) tokens')` and `it('order: uses orderAnswerTokens(sequence)')`. Build the hashes with `hashQuizAnswer` from `@codify/lesson-schema` and `quizKeyTokens` from the kitchen-sink fixture, so the test proves parity with the server.
  - `it('wrong answer → false')`
  - `it('store round-trips, survives reload (new instance), clear empties it, bad JSON → {}')`
  - `it('comboCount counts trailing correct checks: [c,c,w,c,c,c] → 3')`
- [ ] **Step 2:** Run `pnpm nx test student --testPathPattern=quiz-checks`. Expected: FAIL.
- [ ] **Step 3:** Implement. The answer tokens are the renderer's `QuizAnswers[quizId]` value, which is already in token form (see `sanitizeQuizAnswer` in `libs/lesson-schema/src/lib/quiz.ts:106`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(student): per-question quiz check logic and local persistence`.

### Task 10: Renderer per-question Check UI

**Files:**
- Modify: `libs/ui-bootstrap/src/lib/organisms/lesson-block-renderer/lesson-block-renderer.ts` (new inputs and output, passed down), `lesson-interactive-blocks.ts` (`LessonQuiz`), `lesson-quiz-kinds.ts` (lock match and order when checked), the renderer `.scss`
- Modify: `libs/i18n/src/strings/{en-US,pt-BR}/ui.json`
- Test: `libs/ui-bootstrap/src/lib/organisms/lesson-block-renderer/*.spec.ts`

**Interfaces:**
- Produces, on `LessonBlockRenderer`:
  - `checkEnabled = input(false)`
  - `quizChecks = input<Record<string, { correct: boolean }>>({})`
  - `quizCheck = output<string>()`, which emits the quiz id.
- Behaviour:
  - When `checkEnabled` is on and a question is answered but not checked, show a `Check` button (`ui.lesson.quiz.check`: "Check" / "Verificar").
  - Once checked: inputs disabled, fieldset classes `cdf-quiz--checked cdf-quiz--checked-correct|--checked-wrong`, and a `role="status"` feedback line:
    - `ui.lesson.quiz.checkCorrect`: "Correct!" / "Correto!"
    - `ui.lesson.quiz.checkWrong`: "Not quite — keep going" / "Não exatamente — continue"
  - Keyframes: `cdf-quiz-pop` (scale 1→1.04→1 over 200 ms) and `cdf-quiz-shake` (translateX ±6 px, 3 cycles, 300 ms).
  - A server `quizResult` still overrides the display, as today.
  - Admin preview leaves `checkEnabled` false, so nothing changes there.

- [ ] **Step 1: Failing tests:**
  - `it('shows Check only when answered and checkEnabled')`
  - `it('emits quizCheck with the quiz id')`
  - `it('locks inputs and shows the wrong message without any "Correct answer" tag when checked wrong')`
  - `it('match/order kinds are locked when checked')`
- [ ] **Step 2:** Run `pnpm nx test ui-bootstrap --testPathPattern=lesson`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS. The i18n key-usage spec (`libs/i18n/src/lib/keys-used.spec.ts`) also passes.
- [ ] **Step 5:** Commit: `feat(lesson-renderer): per-question Check with locked feedback states`.

### Task 11: Lesson page: checks, progress bar, combo, Finish

**Files:**
- Create: `apps/student/src/app/pages/lesson/lesson-progress.component.ts` (+ `.spec.ts`)
- Modify: `apps/student/src/app/pages/lesson.page.ts`: header and progress bar (~:190-210); renderer binding (~:327-339); footer (~:549-571); `submitQuiz` (~:1243); `applyQuizResult` (~:1277); `retryQuiz` (~:1298); offline bundle path
- Modify: `libs/i18n/src/strings/{en-US,pt-BR}/student.json`
- Test: `apps/student/src/app/pages/lesson/lesson-state.spec.ts` (or a new `lesson-quiz-flow.spec.ts`)

**Interfaces:**
- Consumes:
  - Task 9: `checkQuiz`, `comboCount`, `QuizCheckStore`, `QuizChecks`.
  - Task 10: renderer inputs and output.
  - Task 6: `SoundService.playCue`.
  - Task 7: `HapticsService.impact`.
  - Task 8: `LessonResponse.quizAnswerHashes`.
  - The existing `confetti()` from `@codify/gamification-engine`.
- Produces: `cdf-lesson-progress` with `value = input<number>(0)` (0..1) and `pulse = input<number>(0)` (bump to replay the pulse). It is a slim sticky bar, 4 px high, using primary colour and standard easing.
- Behaviour:
  - Hashes come from the lesson GET, or from `offlineBundle.quizAnswerHashes` when the lesson was loaded offline.
  - `onQuizCheck(id)`:
    1. compute the result;
    2. set and save the checks;
    3. play `correct` or `wrong` plus `light` or `medium` haptics;
    4. if `comboCount` is 3 or more, show the chip `student.lesson.quiz.combo` ("{count} in a row!" / "{count} seguidas!") for 1.5 s, play `combo`, and run `confetti` from the block, 12 particles.
  - Progress:
    - quiz lessons: checked questions out of the total;
    - other lessons: `ion-content` scroll ratio (`scrollEvents` on, rAF-throttled).
  - Footer label becomes `student.lesson.quiz.finish` ("Finish" / "Concluir"). It is enabled when every quiz is checked, replacing `allQuizzesAnswered` for this gate. `submitQuiz` sends the locked answers, unchanged, and plays `tap`.
  - On pass: `store.clear(lessonId)`. On `retryQuiz`: clear the checks and the store.
  - Hydrate the checks from the store when the lesson loads.

- [ ] **Step 1: Failing tests:**
  - `it('restores locked checks from storage on load')`
  - `it('Finish disabled until all checked')`
  - `it('wrong check plays wrong + medium haptic, correct plays correct + light')`
  - `it('third consecutive correct shows combo chip and plays combo')`
  - `it('retry clears checks and storage; pass clears storage')`
  - `it('offline bundle hashes are used when the lesson came from the bundle')`
  - `lesson-progress`: `it('renders width = value*100%')`
- [ ] **Step 2:** Run `pnpm nx test student --testPathPattern="lesson"`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(student): instant quiz feedback, lesson progress bar and combo`.

### Task 12: `libs/avatar-art`: pet renderer core

**Files:**
- Create the lib, mirroring `libs/gamification-engine`'s layout: `package.json` (`@codify/avatar-art`, type module), `jest.config.cts`, `tsconfig*.json`, `eslint.config.mjs`, `README.md`, `src/index.ts`
- Create: `src/lib/pet-art.types.ts`, `src/lib/color.ts`, `src/lib/monstro.ts`, `src/lib/species/*.ts` (10 files), `src/lib/accessories.ts`, `src/lib/materials.ts`, `src/lib/render-pet.ts`, `src/lib/pet.component.ts`, `src/lib/pet-animations.scss`, `src/lib/*.spec.ts`
- Modify: `tsconfig.base.json` paths, root `package.json` (`"@codify/avatar-art": "workspace:*"`), `docs/03-shared-libraries.md`

**Interfaces:**
- Produces:

```ts
export type PetMaterial = 'none' | 'gold' | 'galaxy' | 'holo';
export type PetRarePart = 'none' | 'crystal' | 'wings' | 'halo';
export type PetAccessory = 'none' | 'laco' | 'flor' | 'estrela' | 'coroa' | 'laranja' | 'bandana' | 'bruxa' | 'gorro' | 'fone' | 'cartola' | 'carnaval' | 'folhas' | 'c_br' | 'c_mx' | 'c_jp' | 'c_gr' | 'c_cn' | 'c_cr';
export type SpeciesKey = 'capivara' | 'sapo' | 'morcego' | 'coruja' | 'pato' | 'robo' | 'axolote' | 'polvo' | 'gato' | 'dragao';
interface PetArtCommon { c1: string; c2: string; material: PetMaterial; rarePart: PetRarePart; accessory: PetAccessory; aura?: boolean; eyes?: 'open' | 'sleepy' }
export interface SpeciesArt extends PetArtCommon { kind: 'species'; species: SpeciesKey }
export interface MonstroArt extends PetArtCommon { kind: 'monstro'; body: 'round'|'egg'|'blob'|'pear'; eyes: 'two'|'one'|'three'|'sleepy'; mouth: 'smile'|'open'|'fang'|'tongue'; top: 'none'|'cat'|'round'|'antenna'|'horns'; pattern: 'none'|'belly'|'spots'|'stripes'|'patch' }
export type PetArt = SpeciesArt | MonstroArt;
export interface RenderPetOptions { outlineWidth?: number /* 1.6 */; idPrefix?: string; seed?: number /* deterministic sparkles/spots */; mood?: 'happy' | 'sleepy' }
export function renderPetSvg(art: PetArt, opts?: RenderPetOptions): string;
export const DEFAULT_SCENE_PET: SpeciesArt; // { kind:'species', species:'capivara', c1:'#b5835a', c2:'#7a5233', material:'none', rarePart:'none', accessory:'none' }
// Angular: <cdf-pet [art] [size]="px" [animate]="true" [mood]> (selector 'cdf-pet', OnPush; sets innerHTML via DomSanitizer.bypassSecurityTrustHtml on our own generated SVG only)
```

- Port rule: translate the prototype's `petSVG`/`speciesSVG`/`SP`/`ACC` with these renames: `ears` → `top`, `rare` → `rarePart`, `acc` → `accessory`, `olw` → `outlineWidth`. Ids come from `idPrefix` (default: an incrementing counter), never from globals. The output must stay visually identical to `codex-200.html`.

- [ ] **Step 1: Failing tests:**
  - `it('species uses viewBox -8 -12 136 136; monstro uses -4 -8 128 128')`
  - `it('same art + same idPrefix/seed → identical string')`
  - `it('two renders without idPrefix never share ids')`
  - `it('outline class carries stroke width from outlineWidth')`
  - `it('every SpeciesKey and PetAccessory renders without throwing')`, looping over all keys
  - `it('sleepy mood renders closed-eye paths')`
- [ ] **Step 2:** Run `pnpm nx test avatar-art`. Expected: FAIL (the lib exists, the functions don't).
- [ ] **Step 3:** Implement by porting the prototype.
- [ ] **Step 4:** Run. Expected: PASS. Also add a Storybook story under `libs/ui-ionic` ("Pets/Gallery") that renders all 10 species, with each material and rare part, and compare it by eye to `codex-200.html`.
- [ ] **Step 5:** Commit: `feat(avatar-art): outlined pet renderer (species + monstrinhos)`.

### Task 13: Spot illustrations wired into empty, error, offline and onboarding

**Files:**
- Create: `libs/ui-ionic/src/lib/molecules/spot-illustration/{spot-illustration.ts,scenes.ts,spot-illustration.scss,spot-illustration.stories.ts,spot-illustration.spec.ts}`
- Modify: `molecules/empty-state/empty-state.ts`, `molecules/error-state/*.ts`, `molecules/offline-state/*.ts` (add `scene` input), `organisms/onboarding-carousel/onboarding-carousel.ts`
- Modify every usage listed in the spec's research table, in `apps/student/src/app/pages/**`, `platform/offline-gate.component.ts` and `notifications/*.ts`

**Interfaces:**
- Consumes: `renderPetSvg`, `DEFAULT_SCENE_PET` and `PetArt` (Task 12).
- Produces:
  - `type SpotScene = 'empty'|'search'|'notFound'|'error'|'offline'|'allDone'|'locked'|'welcome1'|'welcome2'|'welcome3'`.
  - `<cdf-spot-illustration [scene] [pet]="PetArt (default DEFAULT_SCENE_PET)">`: 160 px, or 200 px at 768 px and up; `aria-hidden="true"`.
  - The states take `scene = input<SpotScene | null>(null)`. When it is set, the icon is not rendered.
- Scene mapping:

  | Scene | Composition | Usages |
  |---|---|---|
  | `empty` | sleepy mood + "Zzz" | my-courses, shop, friends, notifications, downloads, league, skills, today no-course |
  | `search` | magnifier beside the arm | catalog no results |
  | `notFound` | map lying in front | lesson, course, profile not found |
  | `error` | cable loops around the body | all error states |
  | `offline` | unplugged plug and a small cloud | all offline states and the gate |
  | `allDone` | hop and confetti | review caught-up, lesson completion |
  | `locked` | key hanging on a string | forbidden, subscription no-plans |
  | `welcome1` / `welcome2` / `welcome3` | book / flame / nest | onboarding slides 1–3 |

  Props sit beside or in front; pets never grip.

- [ ] **Step 1: Failing tests:**
  - `it('renders the pet svg plus the scene prop group for each SpotScene')`, looping over all scenes and asserting `[data-prop]`.
  - `it('empty-state with scene renders the illustration and no cdf-icon')`.
- [ ] **Step 2:** Run `pnpm nx test ui-ionic --testPathPattern="spot-illustration|empty-state"`. Expected: FAIL.
- [ ] **Step 3:** Implement the scenes, then switch every listed usage to its `scene`.
- [ ] **Step 4:** Run `pnpm nx test ui-ionic` and `pnpm nx test student`. Expected: PASS. Then run `node tools/scripts/test-storybook.mjs` (the a11y run). Expected: PASS.
- [ ] **Step 5:** Commit: `feat(ui): pet spot illustrations for empty, error, offline and onboarding`.

### Task 14: Lesson completion card

**Files:**
- Modify: `apps/student/src/app/pages/lesson.page.ts` (done strip, ~:505-546) and its styles
- Modify: `libs/i18n/src/strings/{en-US,pt-BR}/student.json` if the copy changes

**Interfaces:**
- Consumes: `cdf-spot-illustration` scene `allDone` (Task 13), `cdfStagger` and the recipes (Tasks 2 and 4).
- Produces: the done strip becomes a card containing:
  - the illustration;
  - for quizzes, a score ring (SVG circle, `stroke-dashoffset` animated over 600 ms, decelerate easing);
  - the XP and coin badges and the next-lesson button, as today.

  The card enters with fade-up over 320 ms, emphasized easing. The `RewardOrchestrator.grant` calls are unchanged.

- [ ] **Step 1: Failing test:** `it('completion card shows allDone illustration and score ring at scorePct')`. The ring's `stroke-dashoffset` corresponds to `scorePct`.
- [ ] **Step 2:** Run `pnpm nx test student --testPathPattern=lesson`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(student): animated lesson completion card`.

### Task 15: Docs, sound board story and full verification

**Files:**
- Create: `libs/ui-ionic/src/lib/demo/sound-board.stories.ts`, with one button per `SoundCue` calling `SoundService.playCue`
- Modify:
  - docs/05 (lesson player as built: Check, progress, Finish, completion card)
  - docs/07 §11 (answer feedback in the timeline)
  - docs/10 §4 (sound kit, rules, haptics preference)
  - docs/03 (`avatar-art` lib)
  - docs/16 (lesson GET hashes; offline checks)

- [ ] **Step 1:** Write the story and the docs.
- [ ] **Step 2:** Run `pnpm nx run-many -t test lint --projects=student,api,ui-ionic,ui-bootstrap,gamification-engine,avatar-art,i18n,ui-tokens`. Expected: all PASS.
- [ ] **Step 3:** Run `pnpm nx run-many -t build --projects=student,admin,api`. Expected: PASS.
- [ ] **Step 4:** Headless Chrome against `pnpm dev` (with `ALLOW_DEV_AUTH`):
  - Today: cards stagger in, and the font loads from `/media/`.
  - Open the kitchen-sink lesson. Check one wrong answer (shake, no key shown), reload, and confirm it is still locked. Check the rest, see the combo at 3, Finish, see the completion card.
  - Catalog with nonsense search: `search` scene.
  - Toggle offline: `offline` scene.
  - Expected: no console errors. Save screenshots under `.playwright-mcp/`.
- [ ] **Step 5:** Commit: `docs: app vivo base as built; sound board story`.
