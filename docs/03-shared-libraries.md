# 03 — Shared Libraries (Atomic Build)

This is the **build order**. Each library has a "Done when" gate — no app feature work begins until the libraries it depends on hit their gate.

```
ui-tokens ─┬─► ui-core ─┬─► ui-bootstrap (admin)
           │            ├─► ui-ionic (student)
           │            └─► gamification-engine
           │
           ├─► avatar-art ───────────► used by ui-ionic (pets, spot illustrations)
           │
           ├─► lesson-schema ──────► used by ui-bootstrap (editor) + ui-ionic (renderer)
           │
           ├─► auth ─────────────────► used by all apps
           ├─► i18n ─────────────────► used by all apps
           ├─► api-client ───────────► used by admin + student (hand-written)
           ├─► billing ──────────────► used by admin + student (formatting only)
           └─► domain ───────────────► used by api + ui-* (where pure)
```

## `libs/ui-tokens/`

**Purpose**: single source of truth for design tokens. SCSS only — no TypeScript.

**Structure**:

```
ui-tokens/
├── _color.scss        Brand, semantic, surface, text, state, gamification
├── _spacing.scss      4px scale: 0, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64
├── _radius.scss       sm, md, lg, xl, pill, circle
├── _shadow.scss       elevation 0–4
├── _typography.scss   font families, weights, sizes, line-heights
├── _breakpoints.scss  xs, sm, md, lg, xl, xxl
├── _motion.scss       durations + easing curves
├── _z.scss            z-index scale
├── _bootstrap-map.scss  Maps tokens → Bootstrap SCSS variables
├── _ionic-map.scss      Maps tokens → Ionic CSS custom properties
└── index.scss          Re-exports + theme builders (`@mixin theme-light`, `theme-dark`)
```

As built: the partials live in `libs/ui-tokens/src/scss/` (`src/index.ts` is an empty TS entry so Nx treats it as a library).

**Conventions**:

- Tokens exposed both as Sass variables (`$color-primary-500`) and as CSS custom properties (`--codify-color-primary-500`) — Sass for compile-time, CSS vars for runtime theme switching.
- Semantic tokens (`--color-coin`, `--color-xp`, `--color-premium`) layer on top of palette tokens.
- Dark theme is a CSS-var override — every component must read tokens via CSS vars, never hardcoded colors.

**Done when**:

- ✅ Light + dark themes render identical demo page in admin shell (Bootstrap) and student shell (Ionic).
- ✅ Storybook page documenting every token group exists.
- ✅ A11y check: all `text on surface` token pairs ≥ 4.5:1 contrast.

---

## `libs/ui-core/`

**Purpose**: framework-agnostic utilities used everywhere. No DOM, no Angular.

**Modules**:

- `format/` — `formatCurrency(cents, currency, locale, opts?)`, `formatInstallments({totalCents, count, currency, locale})`, `formatXp(n, locale)`, `formatCoins(n, locale)`, `formatDuration(ms, locale)`, `formatRelativeDate(date, locale)`.
- `level/` — `levelFromXp(xp)`, `xpToNextLevel(xp)`, `levelProgressPct(xp)` — encodes the XP curve from [07-gamification.md](./07-gamification.md). Pure functions; tested.
- `validate/` — zod schemas for primitives reused FE+BE: `Email`, `Slug`, `LocaleCode`, `Currency`, `HexColor`.
- `color/` — `getContrastingTextColor(hex)`, palette adjusters.
- `random/` — seeded RNG for reproducible animations (e.g. cohort-deterministic confetti).
- As built, `color/contrast.ts` also holds the contrast checks the 12-colour identity palette is validated with (light and dark, against the `#2a2238` outline and each other). The Avatar 2.0 `avatar/` module (AvatarConfig v2, allow-lists, random) was deleted by the pets-only identity. Each module is a secondary entry point `@codify/ui-core/<module>`.

**Done when**:

- ✅ 100% unit-test coverage on `level/` (it's load-bearing for every reward).
- ✅ Tree-shakable (each module a separate entry point).
- ✅ Zero Angular / DOM imports verified by lint rule.

---

## `libs/lesson-schema/`

**Purpose**: defines the Tiptap document JSON shape and is the contract between admin (author) and student (renderer). See [06-content-authoring.md](./06-content-authoring.md) for the block catalog.

**Exports**:

- `LessonDoc` TypeScript type — full discriminated union of block nodes.
- `lessonDocSchema` zod validator.
- `LESSON_BLOCK_REGISTRY` — metadata per block: `{ name, allowedIn, hasInteractive, version, migrate? }`.
- `migrateLessonDoc(doc)` — runs versioned migrations (e.g. v1 → v2 schema bumps).
- `tiptapExtensions` — the array of Tiptap node + mark extensions, importable by admin.
- `BlockRendererProtocol` — TS interface that the student renderer implements.
- As built, also the quiz rules (`gradeQuiz`, `stripQuizAnswers`, offline answer hashes; docs/06), URL allowlists and structure checks. The Tiptap extensions are not here: they live with the editor in `libs/ui-bootstrap` (`organisms/lesson-block-editor/tiptap/`).

**Done when**:

- ✅ Round-trip test: random valid doc → admin save → student render → no data loss.
- ✅ Schema versioning works: a v1 doc loads through `migrateLessonDoc` cleanly.
- ✅ Storybook shows every block in isolation (within admin context).

---

## `libs/api-client/`

**Purpose**: typed HTTP client generated from the API's OpenAPI spec.

**As built:** hand-written, not generated. The API emits no OpenAPI spec; `libs/api-client/src/lib/` holds one injectable `*.client.ts` per area (courses, lessons, billing, …) with its request/response types next to it, plus `interceptors.ts`, `idempotency.ts` (`withIdempotency()`), `problem-details.ts` and `provider.ts`. A contract change means editing the API DTO and the matching client in the same PR. The original pipeline follows.

**Pipeline**:

1. NestJS emits `openapi.json` at build (via `@nestjs/swagger`).
2. CI step runs `openapi-typescript-codegen` → outputs to `libs/api-client/src/generated/`.
3. Hand-written wrapper layer in `libs/api-client/src/` adds Angular `HttpClient` interceptor integration (auth header, locale header, idempotency key generation, retry policy).
4. Both apps depend on `libs/api-client`; never call `HttpClient` directly for backend endpoints.

**Wrapper additions**:

- `IdempotencyInterceptor` — generates UUID v4 for any POST/PUT/PATCH that the caller marks via `withIdempotency()`.
- `LocaleInterceptor` — injects `Accept-Language` from `i18n` service.
- `AuthInterceptor` — pulls Clerk JWT from `auth` lib.
- `ProblemDetailsErrorMapper` — converts RFC 7807 responses into typed errors.

**Done when**:

- ✅ Codegen runs on every API change in CI; PR fails if `api-client` is out of date with `openapi.json`.
- ✅ Both apps build only against the wrapper, not the generated types directly.

---

## `libs/auth/`

**Purpose**: Clerk integration as an Angular library.

**Exports**:

- `provideAuth()` — standalone provider function configuring Clerk SDK.
- `AuthService` — signals: `user`, `role`, `isAuthenticated`, `loading`. Methods: `signIn()`, `signOut()`, `openProfile()`.
- `authGuard(roles?)` — route guard factory.
- `RoleDirective` — `*codifyIfRole="['ADMIN','TEACHER']"`.
- `withAuthInterceptor()` — function provider for HttpClient.

**Done when**:

- ✅ Both apps boot, sign in, role-guard a route, log out, all in dev.
- ✅ Token refresh works silently across a long session.
- ✅ E2E test for the full Clerk flow against dev tenant.

---

## `libs/i18n/`

**Purpose**: ngx-translate setup + shared keys + content-translation helper.

**Exports**:

- `provideI18n(opts)` — registers loader, missing-handler, default + supported locales.
- `I18nService` — signals: `currentLocale`, `availableLocales`. Methods: `setLocale(locale)`, `t(key, params?)`, `tContent(entityType, entityId, field, opts?)`.
- `LocalePipe` — `{{ 'home.greeting' | t:{name} }}`.
- `ContentTranslatePipe` — `{{ courseId | tContent:'COURSE':'title' }}`.
- `setHtmlLangDir()` — sets `<html lang>` and `dir` attributes on locale change. As built: no separate function; `I18nService` sets both on every locale change from `LOCALE_META[locale].dir` (docs/11 §5).
- `currencyForLocale(locale)`, `defaultDateFormat(locale)`.

**Shared key namespaces** (lives here, not duplicated across apps):

- `common.*` — buttons, errors, validation messages.
- `time.*` — relative dates, durations.
- `gamification.*` — XP, coins, streak labels.
- `billing.*` — currency, plan terminology.

**Done when**:

- ✅ Locale switch updates UI without reload, including content translations.
- ✅ Missing-key handler logs to Sentry in prod, warns in dev.
- ✅ RTL flip works (verified with Hebrew test locale even if not user-facing).

See [11-i18n.md](./11-i18n.md) for full strategy.

---

## `libs/domain/`

**Purpose**: pure business logic that must not diverge between API and clients.

**Modules**:

- `access/` — `canUserAccessLesson(user, lesson, course, subscriptions, enrollments): AccessResult`. Single source of truth referenced by the API enforcement and by the client UI gating.
- `plans/` — `coursesIncludedInPlan(plan, courses, categories)`, `plansIncludingCourse(course, plans)`.
- `multipliers/` — `resolveMultiplier({ user, lesson, course, streak, now }): { value, breakdown }`. Returns the effective multiplier and a human-readable breakdown for "why am I getting 4x?" UI.
- `level/` — wraps `ui-core/level` for symmetry.
- `progress/` — `courseCompletionPct(progressRows, lessonsInCourse)`.

As built: flat modules in `libs/domain/src/lib/` rather than folders: `domain.ts` (access: `canUserAccessLesson`, `enrollmentGrantsAccess`, `subscriptionGrantsAccess`, `planIncludesCourse`, `plansIncludingCourse`), `multipliers.ts` (`resolveMultiplier`), `earning.ts`, `streaks.ts`, `leagues.ts`, `items.ts`, `exercises.ts`, `browser-exercise.ts`, `scenarios.ts`, `ai-grading.ts`, `certificates.ts` (`isCourseComplete`, serials). Pets-only identity adds `cosmetics.ts` (the cosmetic registry: `HABITAT_KEYS`, `FRAME_KEYS`, `TRICK_KEYS`, `PET_SHOP_ACCESSORY_KEYS`, `HABITAT_SWATCH`, `parseCosmeticToken`, `isValidSpriteForSlot`, `petCanWearShopAccessory`, `SHOP_ACCESSORY_WEARERS`; it replaced `avatar-parts.ts`), `identity-colors.ts` (`IDENTITY_COLORS`, `defaultIdentityColor`, `resolveIdentityColor`), `moderation/` (`checkName`, `normalizeName`, the versioned `blocklist.v1.json`) and, in `pets/`, `pickGrowthTarget` (the mentor rule) and the shared yearly event windows (`eventWindowAt`, `nextEventWindow`; `isItemAvailable` in `items.ts` uses them). `ItemSlot` is `PET_ACCESSORY | BACKGROUND | FRAME | EMOTE`. Level math stays in `ui-core/level` (no wrapper).

**Done when**:

- ✅ Every function is pure (no I/O, no `Date.now()` — clock injected).
- ✅ Property-based tests for `resolveMultiplier` covering combinatorial cases.
- ✅ API and client share identical results for the same inputs (verified by snapshot test).

---

## `libs/billing/`

**Purpose**: payment provider abstraction so we can swap Stripe later if needed.

**Exports**:

- `BillingProvider` interface: `createCheckoutSession`, `createPortalSession`, `getSubscription`, `cancelSubscription`, `verifyWebhookSignature`, `parseWebhookEvent`.
- `StripeBillingProvider` implementation.
- `formatPrice(price, locale, opts)` — handles installment display (`R$ 9,99/mês ou 12x de R$ 99,90 sem juros`).
- `PaymentMethodIcon` data — for rendering Visa/Mastercard/Elo/PIX/Boleto badges.
- `BR_INSTALLMENT_DEFAULTS` — recommended installment counts and interest curves for Brazil.

As built: the lib is formatting only (`formatPrice`, `formatMoney`, `splitInstallments`, `annualSavings`, `currencyDecimals`). The `BillingProvider` interface and its Stripe and dev implementations live in the API (`apps/api/src/app/billing/`), next to webhook verification and the RevenueCat (store) webhook.

**Done when**:

- ✅ Both apps render plan + price + installments without referencing Stripe types directly.
- ✅ Webhook verification + parsing tested against Stripe's official fixtures.

See [09-billing.md](./09-billing.md).

---

## `libs/gamification-engine/`

**Purpose**: client-side orchestration of every reward event. Server is authoritative; this lib coordinates the experience.

**Exports**:

- `RewardOrchestrator` (Angular service): the **only** path through which a UI plays a reward animation.

  ```ts
  orchestrator.grant({
    kind: 'lessonComplete',
    canonical: { xp: 20, coins: 10, multiplier: 2.0, breakdown },
    levelUp?: { newLevel },
    badgesUnlocked?: BadgeRef[],
    sourceEl?: HTMLElement,   // origin of the coin-fly animation
  })
  ```

  Internally schedules: haptic → visual cue → coin trail → counter increment → optional level-up modal → optional badge overlay → audio. All sequenced via GSAP timeline.

- `XpService`, `CoinService`, `StreakService`, `QuestService`, `LeagueService` — Angular services that mirror the server state (signals) and accept reconciliation events.
- `RewardQueue` — when offline or rapid-fire events stack, reduces to a coherent celebration (e.g. 3 lessons in a row → one "3 lessons!" payload, not three separate confetti bursts). As built: inside `RewardOrchestrator` (`collapse()` over a `REWARD_COLLAPSE_WINDOW_MS` window), not a separate service.
- Animation primitives: `coinFlyDirective`, `confettiBurst()`, `levelUpOverlayService`, `badgeUnlockService`.
- Sound: `SoundService` — preloaded short SFX, respects user mute, falls back gracefully.
- Haptics: thin wrapper around `Capacitor/Haptics` (no-op on web).
- Pet reactions: the `PET_REACTIONS` token (`cheer(kind?: 'lesson' | 'levelUp')`, one method) lets `RewardOrchestrator` make the user's own pet portraits play their species' cheer on a lesson or quiz completion and play the equipped trick on a level-up without depending on `ui-ionic`; the student app binds `PetReactionService` to it. Off under reduced motion.

**Done when**:

- ✅ All reward events go through `RewardOrchestrator` (lint rule enforces).
- ✅ Replaying a sequence is deterministic given a seed (testable).
- ✅ Reduced-motion + reduced-sound preferences honored.
- ✅ A standalone "RewardOrchestrator demo" page in Storybook plays each reward kind on demand.

See [07-gamification.md](./07-gamification.md) and [10-engagement.md](./10-engagement.md).

---

## `libs/avatar-art/`

**Purpose**: renders the outlined pets (10 hand-drawn species + modular "monstrinhos") and the code-drawn cosmetics that dress them (habitats, frames, accessories, tricks) as SVG and CSS. There is no human avatar: DiceBear and the Adventurer bust were removed by the pets-only identity (docs/08). The lib keeps its name for now; the rename to `pet-art` is a mechanical follow-up. A port of the approved prototype in `docs/superpowers/specs/assets/pet-prototype/`; art rules in [the avatar & pets spec §7.4](./superpowers/specs/2026-12-01-avatar-and-pets-design.md).

**Exports**:

- Types: `PetArt` (`SpeciesArt | MonstroArt`), `SpeciesKey`, `PetMaterial`, `PetRarePart`, `PetAccessory`, `RenderPetOptions`, plus the key lists `SPECIES_KEYS`, `PET_ACCESSORIES`, `PET_MATERIALS`, `PET_RARE_PARTS`.
- `renderPetSvg(art, { outlineWidth = 1.6, idPrefix, seed, mood })` → SVG string. Species use viewBox `-8 -12 136 136`, monstrinhos `-4 -8 128 128`. Internal ids come from `idPrefix` (default: a fresh counter), sparkles/spots/stars from `seed`, so output is deterministic. `mood: 'sleepy'` closes the eyes. Colours must be `#rrggbb` (throws otherwise).
- `DEFAULT_SCENE_PET` — the capybara used in spot illustrations when the user has no pet.
- `<cdf-pet [art] [size] [animate] [mood]>` — OnPush component; injects the generated SVG (`bypassSecurityTrustHtml` on our own markup only). Decorative (`aria-hidden`); label the surrounding element when the pet carries meaning.
- **Cosmetics API.** `renderHabitatSvg(key, …)` (a pet-independent scene; 18 sold habitats plus `ember-valley`), `renderFrameSvg(key, …)` (the 7 drawn frames), `renderCosmeticThumbnailSvg(token, …)` (shop and inventory thumbnails), `headCropViewBox(art)` (the head crop used by the `badge` portrait), `TRICK_MS` and `PET_HOP_MS` (the trick and hop durations). The 12 shop accessories (`PET_SHOP_ACCESSORY_KEYS`) are draw functions in `accessories.ts`, placed by each body's head line and drawn with the pet; the file also draws the built-in accessories (`bandana`, `laranja`, the event ones), which are never sold. The tricks (spin, wiggle, double-hop, flip, dance, sparkle) are CSS only, in `scss/pet-animations`. The keys live in `libs/domain` (`cosmetics.ts`); `part:` and `emoji:` tokens no longer exist.
- `safeImageUrl(url, { allowLocalHttp? })` for uploaded sprites (allows `https:`, `data:image/(png|webp|jpeg|gif)`, `blob:`, `capacitor://localhost/` and same-origin `/` paths; plain `http:` only for `localhost` / `127.0.0.1` with `allowLocalHttp`, i.e. dev builds).
- `scss/pet-animations` — idle/blink/wing/halo/aura/sparkle/holo/tail/lantern/ball animations and the `#2a2238` outline, scoped by the root `.cdf-pet-art` class. Loaded by `<cdf-pet>`; stilled by `[animate]="false"`, `prefers-reduced-motion` and `html.cdf-reduced-motion`.

**Done when**:

- ✅ Output matches the prototype markup (a parity spec runs the prototype JS against every species × accessory × material × rare part and 600 random monstrinhos).
- ✅ Storybook "Pets/Gallery" (in `ui-ionic`) shows every species with each material and rare part, and the cosmetics matrix shows each accessory on 10 species and 4 monster bodies at 3 stages, and each habitat and frame at 32, 96 and 160 px in light and dark.

---

## `libs/ui-bootstrap/` (admin only)

**Purpose**: every visual primitive admin uses.

As built: not strictly admin-only. `LessonBlockRenderer` (with its code block and `LessonRefSlot`) lives here and the student lesson player imports it from `@codify/ui-bootstrap`.

### Atoms

| Component                     | Notes                                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Button`                      | variants: `primary`, `secondary`, `ghost`, `danger`, `link`; sizes `sm/md/lg`; `loading`, `disabled`, `iconOnly` |
| `IconButton`                  | wrapper                                                                                                          |
| `Icon`                        | thin wrapper over a single icon set (Phosphor or Lucide)                                                         |
| `Input`                       | text/email/url/number; affixes                                                                                   |
| `Textarea`                    | autosize variant                                                                                                 |
| `Select`                      | single + multi                                                                                                   |
| `Combobox`                    | typeahead with async source                                                                                      |
| `Checkbox`, `Radio`, `Toggle` | accessible                                                                                                       |
| `Tag`, `Badge`, `Chip`        | with optional remove                                                                                             |
| `Avatar`                      | initials, size variants (staff have no pet)                                                                      |
| `Spinner`, `Skeleton`         |                                                                                                                  |
| `ProgressBar`                 | linear                                                                                                           |
| `Tooltip`, `Popover`          | ng-bootstrap-backed                                                                                              |
| `Divider`, `KBD`              |                                                                                                                  |

### Molecules

| Component                          | Notes                                             |
| ---------------------------------- | ------------------------------------------------- |
| `FormField`                        | label + control slot + help + error               |
| `SearchBar`                        | debounced input + clear                           |
| `Pagination`                       | numeric + cursor variants                         |
| `Modal`, `Drawer`, `ConfirmDialog` | service-driven                                    |
| `Toast`                            | service: `toasts.success/error/info/warn`         |
| `EmptyState`                       | illustration + CTA                                |
| `FileUploader`                     | drag+drop, progress                               |
| `ImageCropper`                     | for course covers, item thumbnails                |
| `DataTable`                        | sortable, paginated, row actions, bulk select     |
| `KeyValueList`                     | for detail panels                                 |
| `LanguageSwitcher`, `ThemeToggle`  |                                                   |
| `BreadcrumbBar`                    |                                                   |
| `PriceTag`                         | `{ amountCents, currency, period, installments }` |
| `PlanFeatureList`                  | bullet list + included-categories                 |
| `MoneyInput`                       | masked BRL input                                  |
| `DateRangePicker`                  | for promotions                                    |
| `AssetPicker`                      | inline media library opener                       |

### Organisms

| Component                   | Notes                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `AppShell`                  | sidebar + topbar + content slot                                                                                    |
| `LessonBlockEditor`         | Tiptap host with custom blocks (paragraph, heading, code, callout, quiz, exercise, AI-prompt, image, embed, video) |
| `BlockToolbar`, `BlockMenu` | floating + side menus                                                                                              |
| `MediaLibrary`              | grid + uploader                                                                                                    |
| `ItemSpritePreview`         | renders an `Item` over a sample pet (`DEFAULT_SCENE_PET`) with a species and stage picker                          |
| `MultiplierEditor`          | builds a `Multiplier` row visually                                                                                 |
| `CategoryAssignmentMatrix`  | toggle grid of categories × plans                                                                                  |
| `JsonEditor`                | for advanced fields (badge rules, exercise tests)                                                                  |

**Naming**: every component is `Cdf` prefixed in selectors (`cdf-button`) but exported as `Button` in TS to avoid noise.

**Done when**:

- ✅ Storybook documents every component with all variants.
- ✅ A11y checks pass (axe via Storybook addon).
- ✅ Two demo admin pages (Course list + Lesson editor) built using only this lib + tokens.

---

## `libs/ui-ionic/` (student only)

**Purpose**: every visual primitive the student app uses, branded over Ionic primitives where appropriate.

### Atoms

| Component                       | Notes                                                            |
| ------------------------------- | ---------------------------------------------------------------- |
| `AppButton`                     | wraps `<ion-button>` with token styling, `kind`/`size`/`loading` |
| `AppCard`                       | wraps `<ion-card>`, padding tokens, hover state on web           |
| `AppInput`, `AppSelect`         | wrap Ionic equivalents                                           |
| `AppCheckbox`, `AppToggle`      |                                                                  |
| `AppAvatar`                     | initials on a colour: the portrait's no-pet fallback; sizes      |
| `AppBadge`, `AppTag`, `AppChip` | rarity-aware (color tokens)                                      |
| `AppSpinner`, `AppSkeleton`     |                                                                  |
| `Icon`                          | same icon set as admin                                           |
| `XpBadge`, `CoinBadge`          | inline icon + number; reused everywhere                          |

### Molecules

| Component                                  | Notes                                                                                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FormField`                                | analogous to admin                                                                                                                                                                |
| `SearchBar`                                | debounced + voice (capacitor)                                                                                                                                                     |
| `LessonItem`                               | row in module list: title, status icon, free-flag                                                                                                                                 |
| `CourseCard`                               | mobile + desktop variants (responsive grid)                                                                                                                                       |
| `PlanCard`                                 | with included-categories chips, price, installments                                                                                                                               |
| `PriceTag`                                 | identical contract to admin                                                                                                                                                       |
| `XpBar`                                    | linear progress with level label                                                                                                                                                  |
| `CoinCounter`                              | imperative `addCoins(n, fromEl?)` triggers fly animation                                                                                                                          |
| `LevelBadge`                               | level number with tier ring                                                                                                                                                       |
| `StreakChip`                               | flame icon + day count + freeze indicator                                                                                                                                         |
| `PetPortrait`                              | `cdf-pet-portrait`: the user's identity as `badge` (24-48 px), `card` or `scene`; pet + habitat + frame + trick; initials fallback; own-portrait reactions (`PetReactionService`) |
| `RewardToast`                              | small "+10 XP +5 coins" pill                                                                                                                                                      |
| `BottomSheet`                              | mobile-first; expands to side panel on desktop                                                                                                                                    |
| `EmptyState`, `ErrorState`, `OfflineState` |                                                                                                                                                                                   |
| `LanguageSwitcher`, `ThemeToggle`          |                                                                                                                                                                                   |

### Organisms

| Component            | Notes                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `AppShell`           | tabs (mobile) / sidebar (desktop ≥ md), header, slot                                             |
| `LessonPlayer`       | renders `LessonDoc` JSON via `BlockRendererProtocol` implementations                             |
| `QuizRenderer`       | radio/checkbox/match question types, immediate feedback                                          |
| `ExerciseRunner`     | Monaco editor + visible-tests panel + run/submit buttons + verdict UI                            |
| `ScenarioRunner`     | branching dialogue, choice scoring                                                               |
| `AiPromptPlayground` | textarea + "send" + rubric checklist that lights up                                              |
| `LeaderboardTable`   | virtualized; current-user pinned row; a portrait slot per row and a report action                |
| `CourseThumb`        | course initial on its catalog cover tone, for dense lists                                        |
| `ShopGrid`           | virtualized; rarity filters (`rarityFilter` off when the host page filters); affordability badge |
| `Inventory`          | grouped by slot; rarity filter, name search, bulk equip                                          |
| `DailyQuestList`     | three quests with progress bars                                                                  |
| `StreakWidget`       | calendar dots last 14 days, freezes shown                                                        |
| `LevelUpModal`       | full-screen celebration overlay                                                                  |
| `BadgeUnlockOverlay` | full-screen, GSAP timeline                                                                       |
| `MysteryChestOpener` | shake-to-open animation, rarity reveal — _deferred to chest phase, see 07 §10_                   |
| `PetGrowthOverlay`   | a pet's old stage, a flash, the new one, its name                                                |
| `CelebrationOverlay` | confetti + Lottie + SFX coordinator                                                              |
| `OnboardingCarousel` | swipeable, 3-step intro                                                                          |
| `CoursePreviewModal` | shows free-lesson list + plans-included                                                          |
| `PaywallSheet`       | for content gated by plan; lists plans-that-include and CTA                                      |

### Spot illustrations

`<cdf-spot-illustration [scene]>` renders pet-based scenes (`empty`, `search`, `notFound`, `error`, `offline`, `allDone`, `locked`, `welcome1` to `welcome3`, `birthday`) using `avatar-art` pets with `DEFAULT_SCENE_PET` as fallback. Used by the empty / error / offline states, onboarding, the date-of-birth form and `LessonCompletionCard`.

### Truly shared visuals (single source)

These ship as framework-agnostic Angular standalone components and are re-exported by both `ui-bootstrap` and `ui-ionic` so they look identical:

As built there is no separate shared lib: `LessonBlockRenderer` lives in `ui-bootstrap` and is imported by the student app. The pet portrait lives in `ui-ionic` (`molecules/pet-portrait`, also published as the secondary entries `@codify/ui-ionic/pet-portrait` and `@codify/ui-ionic/pet-reactions`, which `ui-bootstrap` imports for the admin item preview). The old `AvatarRenderer`, `AvatarBuilder`, `AvatarWithFrame` and the `./avatar-renderer` and `./avatar-reactions` entries were deleted.

- `PetPortrait` — draws the active pet (art, stage, accessory) on its habitat or the identity colour, inside the frame, from a `PortraitIdentity` (`PublicIdentity` plus the owner extras). Inputs: `identity`, `variant`, `size?`, `mood?`, `own`, `decorative`. Used in admin (item preview) and student (every identity surface; see docs/08 §4).
- `LessonBlockRenderer` (read-only) — given a `LessonDoc` and a host config, renders the canonical view. Used in admin preview and student player.

**Done when**:

- ✅ Storybook (web build) documents every component.
- ✅ Reduced-motion and high-contrast modes verified.
- ✅ Two demo student screens (Today + Course detail) built using only this lib + tokens.
- ✅ Responsive: every component renders correctly at xs (320px), md (768px), and xl (1280px+) widths — no Ionic primitive stretched to look weird.

---

## Build sequencing (atomic-design discipline)

The point of doing this before features: when Phase 5 (course delivery) starts, **no one is making a button decision in a feature PR**. Every primitive exists, themed, accessible, in Storybook.

Recommended order within Phase 2/3:

1. Tokens.
2. `ui-core` formatters.
3. Atoms in both libs (parallel work, two devs).
4. `lesson-schema` (so admin editor + student renderer can begin in parallel).
5. Molecules.
6. `gamification-engine` skeleton + `RewardOrchestrator` API + animation primitives (in parallel with molecules).
7. Organisms — admin shell + lesson editor; student shell + lesson player.
8. Demo pages in each app, hand-built from primitives, signed off by design.

Only after step 8 do we open the gates on Phase 5+ feature work.
