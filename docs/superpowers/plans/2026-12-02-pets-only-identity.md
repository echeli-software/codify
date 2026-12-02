# Pets-only Identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the human avatar (DiceBear bust, dressing room, 48 part items) and make the active pet, with an account-level frame, habitat, trick and identity colour, the user's identity on every surface. Ship a 48-item pet-cosmetics catalog first, then add nickname moderation and reporting, the mentor rule for growth, and delete everything avatar-specific.

**Architecture:**
- One cosmetics registry in `libs/domain` (`cosmetics.ts`) holds habitat, frame, trick and pet-accessory keys and the sprite-token rules. The API validates against it and the clients render from it, as `AVATAR_PARTS` does today.
- All new art is code in `libs/avatar-art`. Habitats and frames are pet-independent SVG functions, accessories are draw functions placed on the body's `top` head line, and tricks are CSS.
- A single `cdf-pet-portrait` (ui-ionic) draws an identity at three sizes (`badge`, `card`, `scene`) and falls back to `cdf-app-avatar` initials. The API builds every public view with one pure `toPublicIdentity()` next to `toPublicPet()` in `pets/pet-views.ts`.
- Rollout is sink first (additive), then identity everywhere, then the mentor rule, then one destructive migration and the deletions, then docs. The avatar keeps working until Phase 2 switches the surfaces.

**Tech Stack:** Angular 21 + Ionic 8, NestJS + Prisma (Postgres), Nx 22, pnpm 10.28.0, Jest, Storybook 10, Puppeteer probes.

**Spec:** `docs/superpowers/specs/2026-12-02-pets-only-identity-design.md`. §13 is decided; do not reopen it. Read §2 (anti-goals), §5 (identity), §6 (catalog), §7 (mentor), §8 (moderation), §9–§10 (removal and re-homing) and §12 (phases) before starting.

## Global Constraints

**Tooling**
- Run Nx as `NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm nx …`. Jest ignores `--testPathPattern`.
- After every schema change: `pnpm prisma:generate && pnpm prisma:migrate`, then **restart the API**. The API consumes libs through a webpack alias, so a lib change also needs an API restart.
- Libs import SCSS by relative path and never use `pkg:`.
- 11 tests in `exercises/child-process.executor.spec.ts` already fail on macOS. Ignore them.
- No backward compatibility: there are no users. Destructive migrations are fine and there is no data migration.

**Every phase ends with** `nx` test, lint and build for the affected projects, then a headless Chrome run against the running dev stack (`pnpm dev`, seeded with `node tools/scripts/seed-shop.mjs`). A green build is not proof. The phase probe is `tools/scripts/probes/pets-identity-browser.mjs`, written in the style of `tools/scripts/probes/phase-8-browser.mjs` (Puppeteer, `authptr`, `must`, `sql`). Each phase adds a `--phase=N` section; running with no flag runs every phase so far.

**Catalog (spec §6, values the plan fixes within the §15 bands)**
- 48 sold items: 18 `BACKGROUND` habitats, 12 `FRAME`, 12 `PET_ACCESSORY`, 6 `EMOTE` tricks. The total is **28,650** coins, which must be ≥ 27,000 (and ≥ 27,360 today).
- Premium-only, exactly 10: habitats `castle`, `night-city`, `stage`, `space`; frames `circuit`, `laurel`; accessories `festa`, `cogumelo`; tricks `dance`, `sparkle`. No seasonal item is premium-only.
- Built-in accessory keys are never sold: `laranja`, `bandana`, `bruxa`, `gorro`, `fone`, `cartola`, `carnaval`, `folhas` and the country keys `c_*`.
- Sprite tokens: `habitat:<key>`, `frame:<key>`, `trick:<key>`, `petacc:<key>`, `color:#hex` (BACKGROUND and FRAME). `part:` and `emoji:` are removed in Phase 4. Uploaded sprites stay valid for BACKGROUND and FRAME only.
- Categories: `habitats`, `frames`, `pet-accessories`, `tricks`, `streak-rewards`.
- Level gates: entry items at 1, most at 3, `space`, `castle`, `dance` and `sparkle` at 8, `frame-legendary` at 30.

**Identity and privacy**
- The public identity carries no rarity, family, source, catalog key, XP or mood (§5.3), and no stage label.
- Nicknames are shown only on the owner's screens, the public profile and the owner's Day-2 push. They never appear on league or friends rows.
- The provider photo (`avatarUrl`) is never shown, read or cached.
- No countdown anywhere in the student app (shop, league reset, surprise boost — Task 7a). `ITEM_DROP` announces starts only.

**Anti-goals (§2):** nothing chance-based is bought with coins. No coin price in the nest. No timers or "expiring" copy. No guilt copy. No stereotype country items.

**i18n:** every string in en-US and pt-BR. Server copy uses the existing notification i18n.

**Motion:** tricks, hops and idle animations are off under OS reduced motion and `html.cdf-reduced-motion`.

## Review Focus

1. **Name filter false positives and evasion.** Real names in any script must pass, including `José`, `Zoë`, `Ngozi`, `さくら`, `O'Brien`, `Anne-Marie` and `Cassandra` (no substring matching inside words). Evasions must fail: zero-width joiners inside a blocked word, fullwidth letters, `@`/`4`/`3`/`0` leetspeak, repeated letters, and Cyrillic look-alikes folded by NFKC where NFKC folds them. The tests are in Task 9.
2. **Duplicate and abusive reports.** A double tap or two tabs on "Report" must create exactly one open row, enforced by a partial unique index, not just a read-then-write. A user can't report themselves, and the rate limit returns 429 without leaking whether the target exists. The tests are in Task 13.
3. **Seasonal habitats across a year boundary.** `cartola` runs Dec 30–Jan 7. The habitat must be buyable on Jan 3 of the next year, and the `ITEM_DROP` announcement must go out once per yearly occurrence, not once ever (the idempotency key includes the year). The tests are in Task 5.
4. **Stale offline state across the upgrade.** A device with queued `avatar_equip` or `avatar_config_update` events, or an old identity bundle with `avatarUrl`, must come up clean after the IndexedDB bump. A queued `identity_equip` for an item that no longer exists or is no longer owned is dropped with a toast, not retried forever. The tests are in Task 16.
5. **Equipped cosmetic disappears.** When an equipped item is soft-deleted, has an unknown token, or holds a pet key that left the catalog, every portrait still renders. The frame falls back to the plain primary ring, the habitat to the identity colour, and the pet to initials. The same rule applies on the owner's payloads and on public ones. The tests are in Tasks 4 and 10.

---

## Phase 1 — Sink first (additive)

### Task 1: Domain — cosmetics registry, identity palette, seasonal windows

**Files:**
- Create: `libs/domain/src/lib/cosmetics.ts` (+ `cosmetics.spec.ts`), `libs/domain/src/lib/identity-colors.ts` (+ spec), `libs/domain/src/lib/pets/event-window.ts` (+ spec)
- Create: `tools/scripts/shop-catalog.json`, the seed's data file, checked by `cosmetics.spec.ts` the way `avatar-part-keys.json` is checked today
- Modify: `libs/domain/src/lib/avatar-parts.ts`: move `PET_SHOP_ACCESSORY_KEYS`, `petAccessoryKeyOf` and `isValidSpriteForSlot` out to `cosmetics.ts`. `AVATAR_PARTS` and `partKeyOf` stay here until Task 23.
- Modify: `libs/domain/src/index.ts`; `apps/api/src/app/pets/pet-events.service.ts` (import `eventWindowAt` and `nextEventWindow` from domain, deleting the local copies at `:35-78`)

**Interfaces:**
- Produces:

```ts
export const HABITAT_KEYS: readonly ['sky','jungle','reef','library','dev-desk','mountain-lake','arcade','rooftop','night-city','stage','castle','space','pumpkin-patch','snowy-village','fireworks','carnival','code-fest','spring-meadow','ember-valley'];
export const FRAME_KEYS: readonly ['leaves','waves','clouds','stars','pixels','circuit','laurel'];
export const TRICK_KEYS: readonly ['spin','wiggle','double-hop','flip','dance','sparkle'];
export const PET_SHOP_ACCESSORY_KEYS: readonly ['laco','flor','estrela','coroa','oculos','gravata','antena','pena','chapeu','medalha','festa','cogumelo'];
export type HabitatKey = typeof HABITAT_KEYS[number]; // likewise FrameKey, TrickKey, PetShopAccessoryKey
export const HABITAT_SWATCH: Readonly<Record<HabitatKey, string>>;   // '#rrggbb' for the badge size
export type CosmeticToken =
  | { kind: 'habitat'; key: HabitatKey } | { kind: 'frame'; key: FrameKey }
  | { kind: 'trick'; key: TrickKey } | { kind: 'petacc'; key: PetShopAccessoryKey }
  | { kind: 'color'; hex: string } | { kind: 'upload'; ref: string };
export function parseCosmeticToken(spriteAssetId: string | null | undefined): CosmeticToken | null; // unknown key → null
export function petAccessoryKeyOf(spriteAssetId: string | null | undefined): PetShopAccessoryKey | null; // unchanged contract
export function isValidSpriteForSlot(spriteAssetId: string, slot: ItemSlot): boolean;
export function petCanWearShopAccessory(entry: { art: { accessory: string } }): boolean; // accessory === 'none'
export const SHOP_ACCESSORY_WEARERS: number; // computed from PET_CATALOG, expected 164

// identity-colors.ts
export const IDENTITY_COLORS: Readonly<Record<IdentityColorKey, string>>; // 12 keys c01..c12 → '#rrggbb'
export type IdentityColorKey = 'c01' | … | 'c12';
export function defaultIdentityColor(userId: string): IdentityColorKey; // FNV-1a(userId) % 12
export function resolveIdentityColor(userId: string, stored: string | null | undefined): IdentityColorKey; // invalid → default

// pets/event-window.ts (moved verbatim)
export interface EventWindow { startsAt: Date; endsAt: Date; year: number }
export function eventWindowAt(ev: { startsAt: Date; endsAt: Date }, at: Date): EventWindow | null;
export function nextEventWindow(ev: { startsAt: Date; endsAt: Date }, now: Date): EventWindow;
```

- `isValidSpriteForSlot` rules:
  - `PET_ACCESSORY` takes `petacc:` only.
  - `BACKGROUND` takes `habitat:`, `color:` or an upload.
  - `FRAME` takes `frame:`, `color:` or an upload.
  - `EMOTE` takes `trick:`, plus `emoji:` until Task 22.
  - Avatar slots take `part:` of the same slot until Task 23.
  - Each new prefix fits only its own slot.
- `ember-valley` is a habitat key but is never sold. It is the streak-100 reward.
- `shop-catalog.json` is an array of `{ slug, slot, token, category, rarity, costCoins, requiredLevel, isPremiumOnly, seasonEventKey?: PetEventKey, name, namePt, description, descriptionPt }`. The prices and keys:

| Slot | Items (key: price, L = level, P = premium, S = seasonal event) |
|---|---|
| Habitats (18) | sky 250 L1, jungle 250 L1, reef 350, library 350, dev-desk 400, mountain-lake 400, arcade 500, rooftop 600, night-city 800 P, stage 800 P, castle 1000 P L8, space 1500 P L8; seasonal at 450: pumpkin-patch S=bruxa, snowy-village S=gorro, fireworks S=cartola, carnival S=carnaval, code-fest S=fone, spring-meadow S=folhas |
| Frames (12) | `frame-gold` 700, `frame-wood` 300 L1, `frame-neon` 1400, `frame-legendary` 5000 L30, `founding-frame` 2000 (limited, as today); drawn: leaves 300 L1, waves 300 L1, clouds 300 L1, stars 500, pixels 500, circuit 700 P, laurel 900 P |
| Accessories (12) | laco, flor, estrela, coroa at 150 L1 (as today); oculos 200 L1, gravata 200 L1, antena 250, pena 250, chapeu 300, medalha 300, festa 350 P, cogumelo 400 P |
| Tricks (6) | spin 300 L1, wiggle 300 L1, double-hop 400, flip 500, dance 700 P L8, sparkle 800 P L8 |

  - The levels not listed are 3.
  - Slugs: `habitat-<key>`, `frame-<key>` for the drawn frames, `pet-acc-<key>`, `trick-<key>`.
  - Rarity follows the price: < 300 COMMON, < 600 UNCOMMON, < 1000 RARE, < 2000 EPIC, otherwise LEGENDARY. The five existing frames keep their current rarity.
  - The builder may rename display names. Keys and prices are fixed by this table so that the totals test holds.

- [ ] **Step 1: Failing tests:**
  - `cosmetics.spec.ts`:
    - `it('shop catalog has 48 items: 18 BACKGROUND, 12 FRAME, 12 PET_ACCESSORY, 6 EMOTE')`
    - `it('total price is 28,650 and ≥ 27,000')`
    - `it('exactly 10 premium-only, none seasonal')`
    - `it('every token is valid for its slot and parses to a known key')`
    - `it('never sells a built-in accessory key, ember-valley or frame-green')`
    - `it('6 seasonal habitats map one-to-one to the 6 PetEventKeys')`
    - `it('petacc/habitat/frame/trick prefixes fit only their own slot; uploads fit BACKGROUND and FRAME')`
    - `it('parseCosmeticToken returns null for unknown keys')`
    - `it('SHOP_ACCESSORY_WEARERS is 164')`
  - `identity-colors.spec.ts`:
    - `it('12 distinct colours')`
    - `it('defaultIdentityColor is stable per id and spreads 1,000 uuids over all 12 within ±40%')`
    - `it('resolveIdentityColor falls back to the default for unknown keys')`
  - `event-window.spec.ts`: move the existing window tests from `pet-events.service.spec.ts`, and add `it('cartola window contains Jan 3 of the following year')` (Review Focus 3).
- [ ] **Step 2:** Run `pnpm nx test domain`. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep `avatar-parts.ts` re-exporting nothing that moved; update its importers (`apps/admin/src/app/pages/items.page.ts`, `apps/api/src/app/pets/pet-views.ts`) to the index.
- [ ] **Step 4:** Run `pnpm nx run-many -t test --projects=domain,api`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(domain): pet cosmetics registry, identity palette, shared event windows`.

### Task 2: avatar-art — habitats and frames

**Files:**
- Create: `libs/avatar-art/src/lib/habitats/` with one file per habitat group (`ported.ts`, `places.ts`, `seasonal.ts`, `ember.ts`), `index.ts` and specs
- Create: `libs/avatar-art/src/lib/frames/frames.ts` (+ spec)
- Port: `background.sky`, `.castle`, `.night-city`, `.arcade`, `.stage` from `libs/avatar-art/src/lib/avatar/parts/{basics,medieval,futuristic,gamer,music}.ts`, and the flame motif from `parts/rewards.ts` for `ember-valley`. Copy the art; do not import from `avatar/**`, which Task 23 deletes.
- Modify: `libs/avatar-art/src/index.ts`

**Interfaces:**
- Produces:

```ts
/** A full-bleed scene on a 120×120 viewBox, behind the pet; no outline on the sky layer. */
export function renderHabitatSvg(key: HabitatKey, opts?: { idPrefix?: string }): string; // inner markup, no <svg>
/** A ring/border drawn over a 120×120 viewBox, inset 0–8 units; transparent centre. */
export function renderFrameSvg(key: FrameKey, opts?: { idPrefix?: string }): string;
export function renderCosmeticThumbnailSvg(token: string): string | null; // habitat/frame/trick/petacc → full <svg>, else null
```

- `renderCosmeticThumbnailSvg` absorbs `renderPetAccessoryThumbnailSvg`, which stays as a thin alias until Task 23. For `trick:` it draws `DEFAULT_SCENE_PET` with a motion glyph (static).
- Art rules: the pet style (outline `#2a2238`, `class="ol"`), no text, no logos, no flags. Country-themed art is limited to "something the country is proud of".

- [ ] **Step 1: Failing tests:**
  - `it('renders every HABITAT_KEYS and FRAME_KEYS entry as well-formed SVG with no <script>, <foreignObject>, on* attributes or external href')`
  - `it('ids are prefixed (two habitats on one page do not collide)')`
  - `it('ported backgrounds keep their shapes')`: snapshot the 5 ported habitats.
  - `it('thumbnail returns null for part:, emoji:, color:, uploads')`
- [ ] **Step 2:** Run `pnpm nx test avatar-art`. Expected: FAIL.
- [ ] **Step 3:** Draw the 19 habitats (18 sold + ember valley) and 7 frames.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(avatar-art): habitats and drawn frames`.

### Task 3: avatar-art — 8 accessories, tricks, head crop

**Files:**
- Modify: `libs/avatar-art/src/lib/accessories.ts` (8 new draw functions); `pet-art.types.ts` (`PetAccessory` gains the 8 keys); `libs/domain/src/lib/pets/pet-catalog.ts` (the mirrored `PetArtDef` accessory union; the existing assignability spec `pet-art-def.spec.ts` keeps them in step)
- Modify: `libs/avatar-art/src/lib/pet-animations.scss` (6 trick keyframes); `pet.component.ts`
- Create: `libs/avatar-art/src/lib/head-crop.ts` (+ spec)

**Interfaces:**
- Produces:
  - `cdf-pet` input `reaction: 'none' | 'hop' | TrickKey`. A trick plays once, for `TRICK_MS[key]` (≤ 1200 ms), as class `cdf-pet--trick-<key>`. Under reduced motion nothing plays, the same as `hop` (`pet.component.ts:79-87`).
  - `export const TRICK_MS: Readonly<Record<TrickKey, number>>`
  - `export function headCropViewBox(art: PetArt, stage: PetStage): string`. This is the viewBox for the `badge` crop: one entry per species in `species/index.ts` and per monster body (`round|egg|blob|pear`), adjusted for the stage scale in `render-pet.ts`.
  - `renderPetSvg` opts gain `viewBox?: string`, which overrides the default.
- The accessories anchor on `k.top` like the existing ones (`accessories.ts:38-63`). Nothing is gripped (spec §7.4 of the Pets 2.0 spec).

- [ ] **Step 1: Failing tests:**
  - `it('each new accessory renders on every species and monster body at 3 stages without throwing')`
  - `it('prototype parity unchanged')`: the existing `prototype-parity.spec.ts` must stay green.
  - `it('trick sets and clears its class; nothing under reduced motion')`
  - `it('headCropViewBox is inside 0 0 120 120 and contains the eyes for every species/body')`. Compare against the eye coordinates the species defs expose.
- [ ] **Step 2–4:** Run `pnpm nx test avatar-art`. Expected: FAIL, then PASS after implementing.
- [ ] **Step 5:** Commit: `feat(avatar-art): 8 pet accessories, tricks and badge head crop`.

### Task 4: ui-ionic — `cdf-pet-portrait`, item sprites, Storybook matrix

**Files:**
- Create: `libs/ui-ionic/src/lib/molecules/pet-portrait/pet-portrait.ts`, `pet-portrait.scss`, `pet-portrait.spec.ts`, `pet-portrait.stories.ts`
- Create: `libs/ui-ionic/src/lib/pets/cosmetics-matrix.stories.ts` (the product sign-off matrix)
- Modify: `libs/ui-ionic/src/lib/atoms/item-sprite/item-sprite.ts` (render `renderCosmeticThumbnailSvg` for the new tokens); `libs/ui-ionic/src/index.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:

```ts
export interface PortraitIdentity {
  displayName: string;
  pet: { art: PetArt; stage: PetStage; nickname?: string | null; names?: { 'en-US': string; 'pt-BR': string } } | null;
  frame: CosmeticRef | null;       // FRAME token (+ resolved upload URL)
  background: CosmeticRef | null;  // BACKGROUND token
  color: IdentityColorKey;         // already resolved
  trick?: TrickKey | null;         // own portrait only
}
export interface CosmeticRef { spriteAssetId: string; spriteUrl?: string | null }
@Component({ selector: 'cdf-pet-portrait' })
export class PetPortrait {
  identity = input.required<PortraitIdentity>();
  variant = input<'badge' | 'card' | 'scene'>('card');
  size = input<number>(); // default 32 / 80 / 160 by variant
  mood = input<PetMood | undefined>(); // scene only
  /** Follow the app-wide reactions (Today, profile, shell). Others' portraits never animate. */
  own = input(false);
  decorative = input(true); // aria-hidden; false → aria-label "{displayName}, with {nickname or species}"
}
```

- Rendering rules (§5.2):
  - `badge` is the head crop on a flat disc with a frame ring. The disc is the habitat swatch, else the `color:` value, else the identity colour. It is static.
  - `card` is the full pet over the habitat and frame, with the idle animation.
  - `scene` adds mood and reactions.
  - With no pet, or a pet the client cannot render, the portrait shows `cdf-app-avatar` initials on the identity colour inside the frame.
  - A frame with no item, or an unknown token, is a plain ring in `--cdf-color-primary`. An unknown habitat falls back to the identity colour (Review Focus 5).
  - An uploaded habitat or frame is drawn as an `<img>` in `card`/`scene` (through `SPRITE_URL_RESOLVER` and `safeImageUrl`). At `badge` it falls back to the colour disc.
- Reactions are wired in Task 14. In this task `own` only gates the idle animation.

- [ ] **Step 1: Failing tests:**
  - `it('badge draws the head crop on the habitat swatch with the frame ring and no animation class')`
  - `it('no pet → initials on the identity colour inside the frame')`
  - `it('unknown frame/habitat tokens fall back to ring/colour')` (Review Focus 5)
  - `it('decorative=false labels "{name}, with {nickname}" and falls back to the species name')`
  - `it('item-sprite renders habitat/frame/trick/petacc thumbnails')`
- [ ] **Step 2–4:** Run `pnpm nx test ui-ionic`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Add the stories:
  - `Pets/Cosmetics matrix` shows each accessory on the 10 species and 4 monster bodies × 3 stages (42 cells), and each habitat and frame at 32, 96 and 160 px in light and dark.
  - Add the new story ids to `tools/scripts/verify-storybook-ionic.mjs`.
  - Run it. Screenshot the matrix for product sign-off.
- [ ] **Step 6:** Commit: `feat(ui-ionic): cdf-pet-portrait and the cosmetics Storybook matrix`.

### Task 5: API — new tokens, seasonal habitats, start-only drops, ember habitat row

**Files:**
- Modify: `prisma/schema.prisma` `Item`: add `seasonEventKey String?` (a `PetEvent.key`, no FK). Fix the `spriteAssetId` doc comment (`:759-761`).
- Create: `prisma/migrations/<ts>_pet_cosmetics_season/migration.sql`. It adds the column and the categories `habitats`, `frames` and `tricks`, and inserts the inactive, never-sold item `streak-100-ember-habitat` (BACKGROUND, `habitat:ember-valley`, category `streak-rewards`, cost 0) in the style of `20261108120000_gamification_defaults`.
- Modify: `apps/api/src/app/items/items.dto.ts` (`SPRITE_REF`, `:49-52`: add `habitat:|frame:|trick:[a-z-]+`, and `seasonEventKey` on create/update DTOs validated against `PetEventKey`)
- Modify: `apps/api/src/app/items/items.service.ts`:
  - `shop` (`:278`), `purchase` (`:332`) and `announceDrops` (`:409`): resolve a seasonal item's effective window with `eventWindowAt`/`nextEventWindow` over its `PetEvent` row before `evaluatePurchase`/`isItemAvailable`
  - `dropCopy` (`:932`): start-only copy
- Modify: `apps/api/src/app/items/item-drops.service.ts` (the announce idempotency key becomes `item_drop:<itemId>:<year>` for seasonal items)

**Interfaces:**
- Produces: `ShopItem` gains `availableUntil: string | null` (ISO) and `returnsYearly: boolean`. For a seasonal item, `dropStartsAt` and `dropEndsAt` in responses are the **current or next occurrence**, never the stored first one.
- Start-only `ITEM_DROP` copy:
  - title as today
  - body `'Now in the shop.'` / `'Já na loja.'`
  - seasonal items add `' Returns every year.'` / `' Volta todo ano.'`
  - nothing about ending or limited time

- [ ] **Step 1: Failing tests** (in `items.service.spec.ts`, `item-drops.service.spec.ts`, `items.dto.spec.ts`):
  - `it('SPRITE_REF accepts habitat:/frame:/trick: and the service rejects them on the wrong slot')`
  - `it('seasonal habitat is buyable inside its event window and hidden outside it')`
  - `it('cartola habitat is buyable on Jan 3 of the following year')` (Review Focus 3)
  - `it('a seasonal drop is announced once per yearly occurrence')` (Review Focus 3)
  - `it('drop copy never mentions an ending or limited time')`
  - `it('shop returns availableUntil/returnsYearly for seasonal items')`
- [ ] **Step 2:** Run `pnpm nx test api`. Expected: FAIL.
- [ ] **Step 3:** Implement the schema and migration. Run `pnpm prisma:generate && pnpm prisma:migrate` and restart the API. Then implement the service.
- [ ] **Step 4:** Run `pnpm nx test api`. Expected: PASS, except the known failures. Build the api.
- [ ] **Step 5:** Commit: `feat(shop): cosmetic tokens, yearly seasonal habitats, start-only drop copy`.

### Task 6: Rewrite the shop seed

**Files:**
- Modify: `tools/scripts/seed-shop.mjs`:
  - Read `tools/scripts/shop-catalog.json` (Task 1) for the 48 items.
  - Categories become `habitats`, `frames`, `pet-accessories`, `tricks`, plus `basics` and the avatar collections **only** while the part section exists.
  - Drop `frame-green` (`:160-168`) and the `scifi`, `brazilian-flair`, `founding` and `animals`/`dev-culture` categories. The existing frames move to `frames`.
  - Seasonal habitats send `isLimitedDrop: true` and `seasonEventKey`.
  - The part section (`PART_KEYS`, `PART_TEXT`, `partItems`) stays until Task 23 so the dressing room keeps working.
  - The header comment describes the new catalog.

- [ ] **Step 1:** The Task 1 catalog tests already pin the data. Add a dry-run flag `--dry` that prints the bodies without calling the API, and run `node tools/scripts/seed-shop.mjs --dry | grep -c '"slug"'`. Expected: 48 cosmetics plus the part items.
- [ ] **Step 2:** Run the seed against the dev API twice. Expected: the first run creates 39 new items (the 4 existing accessories and the 5 kept frames already exist), the second run creates 0, and translations upsert.
- [ ] **Step 3:** `sql`: `SELECT sum("costCoins") FROM "Item" WHERE "deletedAt" IS NULL AND "isActive" AND "categorySlug" IN ('habitats','frames','pet-accessories','tricks')`. Expected: 28650.
- [ ] **Step 4:** Commit: `feat(seed): the 48-item pet cosmetics catalog`.

### Task 7: Student — shop without countdown, accessory fit, the "Look" section

**Files:**
- Modify: `apps/student/src/app/pages/shop.page.ts`:
  - The limited strip (`:245-269`) loses the countdown (`:254-256`, `countdown` `:575-585` and the `formatCountdown` import). Each limited card shows a plain date: "Available until 31 Oct. Returns next year." for `returnsYearly`, else "Available until {date}." Use the locale's short date format.
  - Pet accessory cards show "Fits {n} of your 200 possible pets" (`SHOP_ACCESSORY_WEARERS`). If the active pet can't wear the item, the buy sheet says so before purchase.
  - Leave `pages/shared/countdown.ts` alone: Today and League still use it.
- Create: `apps/student/src/app/pages/pets/look-panel.component.ts` (+ spec). Mount it in `pets.page.html` on the "Meus pets" tab, under the hero.
- Modify: `apps/student/src/app/pages/pets/pets.page.ts` (load the owned FRAME, BACKGROUND and EMOTE items from `ItemsClient.inventory()`, cached as `pets.look`)
- Modify: i18n `student.shop.availableUntil`, `student.shop.returnsYearly`, `student.shop.fitsPets`, `student.shop.cantWear`, `student.pets.look.*`; remove `student.shop.endsIn`.

**Interfaces:**
- `LookPanel` inputs: `identity: PortraitIdentity`, `owned: { slot: 'FRAME'|'BACKGROUND'|'EMOTE'; items: { id; name; token }[] }[]`, `offline: boolean`. Output: `equip: { slot; itemId: string | null }`.
- It shows a `card` portrait preview and three pickers (frame, habitat, trick) with "None" first and a link to the shop filtered by slot. Picking previews instantly and then equips.
- In Phase 1 the page equips through the existing `ItemsClient.equip(slot, itemId)` (`PUT /avatar/equip`), and offline through `OfflineSyncService.queueAvatarEquip`. Task 16 swaps both. The colour picker is added in Task 15.

- [ ] **Step 1: Failing tests:**
  - `shop.page.spec.ts`:
    - `it('limited strip shows a plain date and no countdown element')`
    - `it('seasonal card says it returns next year')`
    - `it('accessory card shows fits 164; buy sheet warns when the active pet has a built-in accessory')`
  - `look-panel.component.spec.ts`:
    - `it('lists owned frames/habitats/tricks with None first')`
    - `it('picking emits equip and previews immediately')`
    - `it('offline still emits (queued equip)')`
- [ ] **Step 2–4:** Run `pnpm nx test student`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(student): shop without countdown and the pet Look section`.

### Task 7a: No countdowns app-wide — league reset and surprise boost

User ruling 2026-12-02 (spec §13.8 extended): no live timers anywhere in the student app.

**Files:**
- Modify: `apps/student/src/app/pages/league.page.ts` — the reset line (`:155-160`, `countdown` `:564-570`) becomes a plain day from `resetAt`: "New week starts {weekday}" (locale weekday name), no ticking.
- Modify: `apps/student/src/app/pages/today.page.ts` — `leagueReset` (`:339-347`) and its template use the same plain-day copy; drop the `now()` ticker if nothing else needs it.
- Modify: `apps/student/src/app/reward-overlays.component.ts` — the surprise-boost chip (`countdown()` `:88-95`, `:616`, ticker `:641-645`, `runTicker` `:705-720`) shows "Boost active" (with the multiplier if shown today) and no time. Keep an expiry check that hides the chip once `endsAt` passes (a single `setTimeout` to `endsAt`, not a per-second ticker). `boostMinutes` copy that states minutes remaining is removed or reworded without a duration.
- Delete: `apps/student/src/app/pages/shared/countdown.ts` (+ spec) once no importer remains; grep `formatCountdown` and `countdown(` across `apps/` (also `engagement-prompts.component.ts`, `shell.page.ts`) and remove any remaining live-time rendering.
- Modify: i18n en-US/pt-BR — remove `student.league.resetsIn` and any boost-time keys; add `student.league.newWeekOn`, `student.boost.active`.

- [ ] **Step 1: Failing tests:** league page shows the weekday copy and no element updates over time (advance fake timers 61 s, DOM unchanged); Today league card same; reward overlay shows "Boost active" with no `mm:ss` text and hides after `endsAt`.
- [ ] **Step 2–4:** `pnpm nx test student`: FAIL, then PASS. `grep -rn "formatCountdown\|resetsIn\|endsIn" apps/student/src libs/i18n/src` returns nothing.
- [ ] **Step 5:** Commit: `feat(student): no countdowns — league reset and boost chip`.

### Task 8: Phase 1 verification

**Files:**
- Create: `tools/scripts/probes/pets-identity-browser.mjs` (Phase 1 section)
- Modify: `tools/scripts/probes/phase-8-browser.mjs` (`:55-60` asserts `limited-countdown`; assert the plain date instead)
- Modify: `BROWSER-TESTS.md` §4/§7 (Shop: no countdown; Pets: the Look section)

- [ ] **Step 1:** Run `pnpm nx run-many -t test lint --projects=domain,avatar-art,ui-ionic,api,student,admin`. Expected: PASS, except the known api failures.
- [ ] **Step 2:** Run `pnpm nx run-many -t build --projects=student,admin,api`. Expected: PASS.
- [ ] **Step 3:** Run the probe's Phase 1 section headless at 430px against the dev stack:
  - Reset dev-student and give 20,000 coins (premium on, via `sql`).
  - Shop: no `[data-testid="limited-countdown"]`. A limited card shows a date.
  - Buy a habitat, a frame and a trick. On `/pets`, equip all three in Look. Reload: all three are still selected and the preview shows them.
  - `sql`: 10 premium-only active cosmetics, none with `seasonEventKey`.
  - No console errors.
- [ ] **Step 4:** Product signs off the Storybook matrix (Task 4, Step 5). Do not start Phase 4 before this sign-off.
- [ ] **Step 5:** Commit: `test(probes): pets identity phase 1`.

---

## Phase 2 — Identity everywhere

### Task 9: Name filter and its enforcement

**Files:**
- Create: `libs/domain/src/lib/moderation/name-filter.ts` (+ spec), `libs/domain/src/lib/moderation/blocklist.v1.json` (pt-BR + en-US terms, stored already folded). Export from the domain index.
- Modify:
  - `apps/api/src/app/pets/pet-views.ts`: `cleanPetName` (`:78-85`) and `NAME_MAX` (`:41`, 30 → 20)
  - `apps/api/src/app/pets/pets.service.ts` `rename` (`:167`)
  - `apps/api/src/app/pets/nests.service.ts` `adopt` (`:209`)
  - `apps/api/src/app/pets/pets.dto.ts` (comments)
  - `apps/api/src/app/users/users.service.ts` `update` (`:68`) for `displayName`
  - `apps/api/src/app/auth/clerk.service.ts` `buildDisplayName` (`:42-55`)
- Modify the clients:
  - `apps/student/src/app/pages/pets/pets.page.ts` (`NAME_MAX` `:52` → `NICKNAME_MAX_LENGTH`) and the naming step in `nest-candidates.component.ts`
  - `apps/student/src/app/pages/profile.page.ts` display-name save (`:607-612`): inline error from `checkName`
- i18n: `student.pets.nameNotAllowed` "Pick another name." / "Escolha outro nome.", plus the same for the profile.

**Interfaces:**
- Produces:

```ts
export const NICKNAME_MAX_LENGTH = 20;
export const DISPLAY_NAME_MAX_LENGTH = 80; // today's UpdateMeDto limit (users.dto.ts:70); unchanged
export const NAME_BLOCKLIST_VERSION: number;
export type NameCheck = { ok: true; value: string | null } | { ok: false; reason: 'too_long' | 'chars' | 'digits' | 'blocked' };
export function normalizeName(raw: string): string; // NFKC, strip Cc/Cf incl. U+200B–U+200D/U+FEFF, collapse whitespace, trim
export function checkName(raw: string | null | undefined, opts: { maxLength: number }): NameCheck; // blank → { ok: true, value: null }
```

- Allowed characters: `\p{L}\p{M}\p{Nd}`, space, `-`, `'`, `.`. A run of 4+ digits is rejected (`digits`).
- Blocklist matching works on **whole tokens** after folding:
  - lowercase
  - strip diacritics
  - leetspeak `0→o 1→i 3→e 4→a 5→s 7→t @→a $→s`
  - collapse runs of 3+ identical letters to one
  - Also match against the string with spaces, `.` and `-` removed, to catch `f.o.o`.
- API rejects with `400 { code: 'pets.name_not_allowed' }` for nicknames and `400 { code: 'users.name_not_allowed' }` for display names. Never trim silently, except whitespace normalisation. A nickname over 20 is `pets.name_not_allowed` (`too_long`).
- Clerk sync: a provider-built name that fails `checkName` is stored as the existing fallback `'Learner'`. The user can rename it in Profile.

- [ ] **Step 1: Failing tests** (`name-filter.spec.ts`, plus API specs):
  - `it('accepts José, Zoë, Ngozi, さくら, O\'Brien, Anne-Marie, Cassandra, Dr. Who')` (Review Focus 1)
  - `it('rejects emoji, @, /, URLs, 4+ digit runs')`
  - `it('rejects a blocked word with zero-width joiners, fullwidth letters, leetspeak, repeated letters, dotted spelling')` (Review Focus 1)
  - `it('max 20 for nicknames; display names keep 80')`
  - `it('PUT /pets/:key/name and adopt with a blocked name → 400 pets.name_not_allowed, nothing stored')`
  - `it('PATCH /me displayName blocked → 400 users.name_not_allowed')`
  - `it('Clerk sync stores Learner for a blocked provider name')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=domain,api,student`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(moderation): name filter for pet nicknames and display names`.

### Task 10: Schema (additive), `toPublicIdentity()`, the base-material flag

**Files:**
- Modify: `prisma/schema.prisma`:
  - `User`: `+ identityColor String?`
  - new enums and model:

```prisma
enum UserReportReason { DISPLAY_NAME PET_NICKNAME OTHER }
enum UserReportStatus { OPEN RESOLVED DISMISSED }
model UserReport {
  id String @id @default(dbgenerated("uuid_generate_v7()"))
  reporterId String; reporter User @relation("ReportsMade", fields: [reporterId], references: [id], onDelete: Cascade)
  targetId   String; target   User @relation("ReportsReceived", fields: [targetId], references: [id], onDelete: Cascade)
  reason UserReportReason
  displayNameSnapshot String
  petKeySnapshot String?
  nicknameSnapshot String?
  status UserReportStatus @default(OPEN)
  resolution String?   // 'nickname_cleared' | 'display_name_reset' | 'dismissed'
  resolverId String?
  createdAt DateTime @default(now())
  resolvedAt DateTime?
  @@index([status, createdAt])
  @@index([reporterId, createdAt])
}
```

- Create: `prisma/migrations/<ts>_identity_and_reports/migration.sql`, adding `CREATE UNIQUE INDEX "UserReport_open_unique" ON "UserReport"("reporterId","targetId","reason") WHERE status = 'OPEN'`.
- Modify: `apps/api/src/app/gamification/gamification-config.service.ts`: `'identity.publicBaseMaterial': boolean` in `GamificationConfigValues`, default `false`, plus `coerce`.
- Modify: `apps/api/src/app/pets/pet-views.ts`: add `toPublicIdentity`, `IDENTITY_USER_SELECT` and `identityEquippedSelect`.
- Modify: `apps/api/src/app/pets/pets.dto.ts`: `PublicIdentity`.

**Interfaces:**
- Produces:

```ts
export interface PublicIdentity {
  displayName: string;
  pet: { art: PetArtDef; stage: PetStage; names: PetNames } | null; // no key, rarity, family, source, xp, mood, nickname
  frame: { spriteAssetId: string; spriteUrl: string | null } | null;
  background: { spriteAssetId: string; spriteUrl: string | null } | null;
  color: IdentityColorKey; // resolved
}
export function toPublicIdentity(
  user: { id: string; displayName: string; identityColor: string | null; activePet: ActivePetRow | null },
  equipped: { slot: 'FRAME' | 'BACKGROUND'; spriteAssetId: string; deletedAt: Date | null; spriteUrl: string | null }[],
  opts: { stageXp: { teen: number; adult: number }; publicBaseMaterial: boolean },
): PublicIdentity;
```

- With `publicBaseMaterial` on, `pet.art.material` is `'none'` and `aura` is dropped. `GET /pets` and `GET /me/identity` (owner views) never read the flag.
- Soft-deleted items, and tokens `parseCosmeticToken` rejects, are dropped (`null`). A pet whose key left the catalog becomes `null`.

- [ ] **Step 1: Failing tests** (`pet-views.spec.ts`, new):
  - `it('PublicIdentity keys are exactly displayName, pet, frame, background, color; pet keys exactly art, stage, names')`. This pins the shape.
  - `it('publicBaseMaterial strips material and aura; owner PetView unchanged')`
  - `it('deleted item / unknown token / retired pet key → null parts')` (Review Focus 5)
  - `it('color resolves the stored key or the hash default')`
- [ ] **Step 2:** Run `pnpm nx test api`. Expected: FAIL.
- [ ] **Step 3:** Implement. Run `pnpm prisma:generate && pnpm prisma:migrate` and restart the API.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(identity): PublicIdentity, identity colour and user reports schema`.

### Task 11: Identity API — `/me/identity`

**Files:**
- Create: `apps/api/src/app/identity/identity.module.ts`, `identity.controller.ts` (`@Controller('me/identity')`, STUDENT), `identity.service.ts`, `identity.dto.ts` and specs. Register the module in `apps/api/src/app/app.module.ts`.
- Move: `apps/api/src/app/items/avatar-lww.ts` → `apps/api/src/app/identity/identity-lww.ts` (rename `avatarWriteTime` → `identityWriteTime`), with its spec. Update the import in `items.service.ts:25`.
- Extract: the slot write from `ItemsService.equip` and `unequip` (`items.service.ts:617-718`) into `IdentityService.equipSlot`. Make `ItemsService.equip` delegate to it until Task 22 deletes it.
- Create: `libs/api-client/src/lib/identity.client.ts` and export it.

**Interfaces:**
- Produces:
  - `GET /me/identity` → `MeIdentity = { displayName; pet: PublicPet | null /* own, with nickname, never flag-stripped */; equipped: { FRAME?: EquippedRef; BACKGROUND?: EquippedRef; EMOTE?: EquippedRef }; color: IdentityColorKey | null /* stored */; stale?: true }`
  - `PUT /me/identity/equip { slot: 'FRAME'|'BACKGROUND'|'EMOTE'; itemId: string|null; clientTimestamp?: string }` → `MeIdentity`
    - Last-write-wins and tombstones exactly as today (`items.service.ts:610-718`).
    - Other slots → `400 identity.slot_invalid`. Not owned → `403`.
  - `PUT /me/identity/color { color: IdentityColorKey | null }` → `MeIdentity`. An unknown key → `400 identity.color_invalid`.
  - `IdentityService.equipSlot(userId, slot, itemId, clientTimestamp?): Promise<{ stale: boolean }>`
  - `IdentityClient`: `get()`, `equip(slot, itemId, opts?: { clientTimestamp?: string })`, `setColor(color)`

- [ ] **Step 1: Failing tests:** move `items/avatar-lww.spec.ts` and `items/avatar-tombstone.spec.ts` to `identity/identity-lww.spec.ts` and `identity/identity-tombstone.spec.ts` against the new routes. Add:
  - `it('GET /me/identity returns pet, FRAME/BACKGROUND/EMOTE and stored colour')`
  - `it('equip rejects TOP/HAT/PET_ACCESSORY with identity.slot_invalid')`
  - `it('color accepts the 12 keys and null; rejects others')`
  - `it('owner pet keeps rare material with publicBaseMaterial on')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=api,api-client`. Expected: FAIL, then PASS. Build the api.
- [ ] **Step 5:** Commit: `feat(identity): GET /me/identity, equip and colour`.

### Task 12: PublicIdentity on league, friends and profiles

**Files:**
- Modify: `apps/api/src/app/leagues/leagues.service.ts`:
  - `LeagueMemberView.avatar` (`:49-50`) → `identity: PublicIdentity`
  - the cohort query `:150` selects `identityColor` and `activePet`
  - the equipped map `:164-198` keeps only FRAME and BACKGROUND
  - `:212-217`
  - drop `normalizeAvatarConfig` (`:19`)
- Modify: `apps/api/src/app/leagues/profile.service.ts`:
  - `PublicProfile` (`:28`) gets `identity: PublicIdentity` and `nickname: string | null`. Keep the separate `pet`, since the species name is on `identity.pet.names`.
  - drop `avatar`, `normalizeAvatarConfig` (`:5`), `:77` and `:119-173`
  - **No Códex count** on the public profile (check that it isn't added)
- Modify: `apps/api/src/app/leagues/friends.service.ts`: `FriendView` and `FriendRequestView` (`:20-31`) gain `identity: PublicIdentity`, in one batched query per list (`list` `:378`, `incomingRequests` `:329`)
- Modify: `libs/api-client/src/lib/leagues.client.ts` (`:6-23`, `:75-106`): `LeagueMember.identity`, `Friend.identity`, `FriendRequest.identity`, `PublicProfile.identity` and `nickname`, using `PublicIdentity` from `identity.client.ts`
- Rewrite: `apps/api/src/app/items/avatar-social.spec.ts` → `apps/api/src/app/identity/identity-social.spec.ts`; `apps/api/src/app/leagues/avatar-seed.spec.ts` → delete (the hash colour is covered in Task 1)

- [ ] **Step 1: Failing tests:**
  - `it('league members carry identity and no nickname anywhere in the payload')`
  - `it('friends and requests carry identity, no nickname')`
  - `it('public profile carries identity + moderated nickname; no rarity/mood/xp/key/codex count')`. Deep-scan the JSON for forbidden keys.
  - `it('a member with no pet has identity.pet null')`
  - `it('publicBaseMaterial on: league identity has base material')`
  - Keep `apps/api/src/app/users/minor-defaults.spec.ts` green. Its assertions on minors' rows hold with `identity` in place of `avatar`.
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=api,api-client`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(identity): public identity on leagues, friends and profiles`.

### Task 13: Reports and staff moderation API

**Files:**
- Create: `apps/api/src/app/user-reports/user-reports.module.ts`, `user-reports.controller.ts`, `admin-user-reports.controller.ts`, `user-reports.service.ts`, `user-reports.dto.ts` and specs. Register the module.
  - **Note:** `admin/reports` is already taken by analytics (`apps/api/src/app/analytics/reports.controller.ts:26`), so the queue lives at `admin/user-reports`.
- Modify: `apps/api/src/app/pets/admin-pets.controller.ts` and `admin-pets.service.ts` (clear nickname)
- Modify: `apps/api/src/app/account/account-purge.service.ts`: null every `PetInstance.nickname`, and delete `UserReport` rows where the user is the reporter or the target. The purge anonymises rather than deleting the user row, so do it explicitly.
- Modify: `apps/api/src/app/account/account-export.service.ts`: export reports made by the user (`reason`, `createdAt`, `status`; no target id or snapshot)
- Create: `libs/api-client/src/lib/user-reports.client.ts`; extend `admin-pets.client.ts`

**Interfaces:**
- `POST /users/:id/report { reason: UserReportReason }` (STUDENT, idempotency-key header) → `{ ok: true }`. The service:
  - `400 reports.self` when the target is the reporter; `404` for an unknown or deleted target.
  - **Rate limit:** at most 10 reports per reporter per rolling 24 h, counted from `UserReport.createdAt` → `429 reports.rate_limited`. Check the limit before the target lookup, so a 429 leaks nothing.
  - Snapshots `displayName`, plus the active pet's key and nickname.
  - Inserts. A unique violation on `UserReport_open_unique` is a no-op success (Review Focus 2).
  - Hides nothing automatically.
- Admin, `@Roles('ADMIN', 'SUPPORT')`:
  - `GET /admin/user-reports?status=OPEN&cursor=` → `{ items: { id; reason; createdAt; status; reporter: { id; displayName }; target: { id; displayName; identity: PublicIdentity /* owner-view art, with rarity */; currentNickname: string|null; petKey: string|null }; snapshot: { displayName; nickname; petKey } }[]; nextCursor }`
  - `POST /admin/user-reports/:id/resolve { action: 'clear_nickname' | 'reset_display_name' | 'dismiss' }`
    - Audited `user.report_resolved` with the action.
    - Resolves **every open report on the same target and reason**.
    - Sends the reporter a neutral inbox notice: `kind: 'SYSTEM'`, `channels: { push: false, email: false }`, "Thanks. Our team took a look."
  - `DELETE /admin/users/:id/pets/:key/name`: audited `user.pet_name_cleared`; the target gets an inbox notice "Your pet's name was reset."
  - `PUT /admin/users/:id/display-name/reset` (no equivalent exists today): sets `'Learner'`, audited `user.display_name_reset`, and sends an inbox notice.
- The reported user's payloads don't change until staff act.

- [ ] **Step 1: Failing tests:**
  - `it('one open report per reporter/target/reason under 2 concurrent posts')` (Review Focus 2)
  - `it('self-report 400; rate limit 429 after 10 in 24h, before target lookup')`
  - `it('snapshot stores display name, pet key and nickname')`
  - `it('resolve clear_nickname clears, audits, notifies reporter and target, resolves siblings')`
  - `it('dismiss changes nothing on the target')`
  - `it('purge deletes reports by and about the user and nulls nicknames')`; `it('export lists reports made, without target')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=api,api-client`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(moderation): user reports, admin queue, clear nickname, reset display name`.

### Task 14: Reactions re-homed; leaderboard slots

**Files:**
- Create: `libs/ui-ionic/src/lib/molecules/pet-portrait/pet-reaction.service.ts` (+ spec). Port `avatar-reaction.service.ts`, keeping it import-free.
- Modify: `libs/ui-ionic/package.json`: add the `./pet-reactions` subpath. Keep `./avatar-reactions` until Task 23.
- Modify: `libs/gamification-engine/src/lib/avatar-reactions.ts` → rename the file to `pet-reactions.ts` with `PET_REACTIONS` and `PetReactions`; update `libs/gamification-engine/src/index.ts:18` and `reward-orchestrator.service.ts:9,146,306`
- Modify: `apps/student/src/app/app.config.ts:22,102-104`
- Modify: `libs/ui-ionic/src/lib/molecules/pet-portrait/pet-portrait.ts` (follow reactions when `own`)
- Modify: `libs/ui-ionic/src/lib/organisms/leaderboard-table/leaderboard-table.ts`: rename `LeaderboardAvatar`/`cdfLeaderboardAvatar` (`:42-50`, `:123-124`, `:177`) → `LeaderboardPortrait`/`cdfLeaderboardPortrait` and `.cdf-board__portrait`, and add `ng-template[cdfLeaderboardActions]` for a per-row trailing action

**Interfaces:**
- Produces:
  - `interface PetReactions { cheer(kind?: 'lesson' | 'levelUp'): void }`. This is still one method, with an optional argument.
  - `PetReactionService`:
    - `reaction: Signal<'none' | 'hop' | 'trick'>`
    - `lastCheerAt`, `isCheerRecent()`
    - `cheer(kind = 'lesson')`: `lesson` plays `hop` (`PET_HOP_MS`); `levelUp` plays `trick`
    - `PET_CHEER_REPLAY_MS = 4000`
    - `wave` is dropped
  - The orchestrator calls `cheer('levelUp')` when `c.levelUp`, else `cheer('lesson')` for lesson kinds.
  - Portrait with `own`: plays `hop`, or the identity's `trick ?? 'spin'` for `trick`. It replays within 4 s of mount or of coming into view, using the IntersectionObserver logic moved from `avatar-renderer.ts:330-380`. Tapping an own `card`/`scene` portrait plays the trick. Portraits without `own` never animate.

- [ ] **Step 1: Failing tests:**
  - `it('lesson cheer hops own portraits only')`
  - `it('level-up plays the equipped trick, spin by default')`
  - `it('replays a cheer within 4s of mount, not after')`
  - `it('nothing under reduced motion')`
  - `reward-orchestrator.spec.ts`: `it('passes levelUp vs lesson')`
  - `leaderboard-table`: `it('renders the portrait and actions templates per row')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=ui-ionic,gamification-engine,student`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `refactor(ui-ionic): pet reactions and leaderboard portrait slots`.

### Task 15: Student surfaces switched (§5.5)

**Files:**
- Modify:
  - `apps/student/src/app/pages/today.page.html:18-31`: a `scene` portrait (`own`, mood from `ActivePetService`) linking to `/pets` with aria `student.today.changeLook`, which replaces `student.today.editAvatar`.
  - `today.page.ts`: drop `avatar`, `equipped`, `loadAvatar` (`:308-335`, `:475`, `:594-600`) and read `IdentityCacheService`.
  - `today.page.scss`: `.hero__avatar` → `.hero__portrait`.
- Modify:
  - `apps/student/src/app/pages/profile.page.ts:165-185`: a `card` portrait (`own`), the nickname, and a "Change look" link to `/pets`.
  - Drop `AvatarRenderer`, `equippedSprites`, `loadAvatar` (`:571-601`); `.pf__avatar` → `.pf__portrait`.
- Modify: `apps/student/src/app/pages/user-profile.page.ts:81-93,261-270`:
  - a `card` portrait (`decorative=false`), the moderated nickname and the species name
  - an overflow button (`ellipsis-horizontal`) opening an action sheet with "Report"
- Modify: `apps/student/src/app/pages/league.page.ts`:
  - delete `hasAvatar` (`:80-89`) and the renderer map (`:513-530`)
  - the `cdfLeaderboardPortrait` template draws a `badge` portrait at 32 px
  - `cdfLeaderboardActions` shows a "Report" button on rows that aren't `isMe`
  - `.lg__avatar` → `.lg__portrait`
- Modify: `apps/student/src/app/pages/friends.page.ts:191,241`: a `badge` portrait in place of `cdf-app-avatar`, plus a "Report" action per row
- Modify: `apps/student/src/app/pages/shop.page.ts`:
  - the try-on (`:305-330`) uses a `card` portrait of the user's own identity with the selected item swapped in
  - `/avatar` links (`:128`, `:692`) → `/pets`
  - load `IdentityClient.get()` in place of `itemsClient.avatar()` (`:604`, `:735`), and equip through `IdentityClient.equip` (`:756`)
- Modify: `apps/student/src/app/pages/pets/look-panel.component.ts`: add the 12-colour picker (`IdentityClient.setColor`, online-only, disabled offline), and switch equip to `IdentityClient.equip`
- Create: `apps/student/src/app/components/report-sheet.ts`: `openReportSheet(targetId, displayName)` → an action sheet with the three reasons, then `UserReportsClient.report`, then the toast "Thanks. Our team will take a look." Online-only; disabled offline.
- Analytics via `TelemetryService.track`:
  - `identity_color_set { color }`
  - `user_report_sent { reason }` (no target id)
- i18n:
  - add `student.today.changeLook`, `student.profile.changeLook`, `student.report.*`, `student.pets.look.color*`
  - remove `student.today.editAvatar`

- [ ] **Step 1: Failing tests** (page specs):
  - `it('today hero is a scene portrait linking to /pets')`
  - `it('league rows render badge portraits and never a nickname')`
  - `it('report action hidden on my own row')`
  - `it('friends rows render badge portraits')`
  - `it('user profile shows nickname + species and a Report action')`
  - `it('report sends reason only and shows the confirmation; disabled offline')`
  - `it('no page imports AvatarRenderer')`: a spec that greps `apps/student/src` for `cdf-avatar-renderer`.
- [ ] **Step 2–4:** Run `pnpm nx test student`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(student): pet portrait on every identity surface, report action`.

### Task 16: Offline identity bundle; dressing room unlinked

**Files:**
- Modify: `apps/student/src/app/offline/identity-store.ts:43-78`: `CachedIdentity` drops `avatarUrl` and `avatar`, and gains `look?: { equipped: Record<'FRAME'|'BACKGROUND'|'EMOTE', CachedEquippedRef | undefined>; color: IdentityColorKey | null } | null`. `CachedActivePet` and `moodDate` are unchanged.
- Modify: `apps/student/src/app/offline/identity-cache.service.ts`:
  - `prime()` (`:57-90`) reads `IdentityClient.get()` in place of `items.avatar()`
  - remove `avatarUrl` (`:81`, `:155`, `:229-247`)
  - `prefetchAssets`/`storeNativeSprites` (`:134-192`) keep only the uploaded sprite URLs of equipped and owned items, and drop `avatar.config.baseUrl`
- Modify: `apps/student/src/app/offline/event-queue.ts:70-85`:
  - `QueuedAvatarEquip` → `QueuedIdentityEquip { kind: 'identity_equip'; slotChanges }`
  - delete `QueuedAvatarConfig`
- Modify: `apps/student/src/app/offline/offline-sync.service.ts`:
  - `queueAvatarEquip` → `queueIdentityEquip` (`:557-580`)
  - delete `queueAvatarConfig` (`:581-600`)
  - replay `identity_equip` through `IdentityClient.equip` (`:948-967`); a 403/404 on replay drops that slot change with a toast instead of retrying
  - delete the `avatar_config_update` case (`:970-976`)
  - `_avatarReconciled` → `_identityReconciled`
  - `noteAvatarStale` → `noteIdentityStale` (key `studentPlatform.sync.identityNewer`)
- Modify: `apps/student/src/app/offline/offline-indicator.component.ts:254-257`; `apps/student/src/app/offline/download.service.ts:719-740` (the avatar bundle → a look bundle, or remove it if `prime` covers it)
- Modify: `apps/student/src/app/offline/db.ts:14`: `DB_VERSION = 4`, whose upgrade clears the identity store and the queued `avatar_*` events
- Modify: `apps/student/src/app/pages/shell.page.ts`:
  - the header (`:174`) is a `badge` portrait (`own`) from the bundle
  - delete `avatarUrl` (`:549-552`) and the `avatar` nav entry (`:104-109`)
- Modify: `libs/auth/src/lib/types.ts:18-19`, `libs/auth/src/lib/auth.service.ts:130,271` (drop `avatarUrl`; nothing else reads it) and `auth.service.spec.ts`
- **Delete the dressing room now**, because it is a surface and Phase 2 requires that no surface render `cdf-avatar-renderer`:
  - `apps/student/src/app/pages/avatar.page.ts` and its spec
  - the route at `app.routes.ts:141-145`
  - `/avatar` then falls to the catch-all (`app.routes.ts:228`)
  - `avatar_randomize` goes with the page
- i18n: remove `studentPlatform.nav.avatar`, `studentPlatform.offline.event.avatarConfig` and `studentPlatform.sync.avatarNewer`; rename `avatarEquip` → `identityEquip`.

- [ ] **Step 1: Failing tests:**
  - `identity-cache.service.spec.ts`:
    - `it('prime reads /me/identity and stores look + colour, no avatarUrl')`
    - `it('never requests the provider photo')`: assert that no fetch or `<img>` uses `auth.user().imageUrl`.
  - `offline-sync.service.spec.ts`:
    - `it('identity_equip replays LWW with tombstones')`
    - `it('replay of an unowned/deleted item drops the change with a toast')` (Review Focus 4)
  - `db` spec: `it('v4 upgrade drops old bundles and queued avatar_* events')` (Review Focus 4)
  - `shell`: `it('header is a badge portrait; initials offline with no cached pet')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=student,auth`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Commit: `feat(offline): identity bundle without avatar or provider photo; remove dressing room`.

### Task 17: Admin — Reports queue, Pets tab, pet-based item preview, cosmetic pickers

**Files:**
- Create: `apps/admin/src/app/pages/user-reports.page.ts` (+ spec), with the route `user-reports` in `apps/admin/src/app/shell.routes.ts` and a nav entry in `apps/admin/src/app/pages/shell.page.ts`
- Modify: `apps/admin/src/app/pages/user-pets-tab.component.ts`: a `card` portrait with the rarity chip, a "Clear nickname" button per named pet (confirm dialog), and a link "Reports about this user" → `/user-reports?target=<id>`
- Modify: `libs/ui-bootstrap/src/lib/organisms/item-sprite-preview/item-sprite-preview.ts`:
  - render `cdf-pet-portrait` over a sample pet (`DEFAULT_SCENE_PET`) with a species picker (`SPECIES` keys plus 4 monster bodies) and a stage picker
  - drop the `@codify/ui-ionic/avatar-renderer` import (`:9-14`)
  - toggle labels `ui.item.onPet` and `ui.item.itemOnly`
- Modify: `apps/admin/src/app/pages/items.page.ts`:
  - `SpriteMode` (`:90`) gains `habitat`, `frame` and `trick`, each a select over the Task 1 keys
  - add a `seasonEventKey` select for limited BACKGROUND items
  - the `part` mode stays until Task 24

**Interfaces:**
- The queue page lists reports with reason, both names, the snapshot and the target `card` portrait. It has buttons "Clear nickname" (only when `petKey` is set), "Reset display name" and "Dismiss", each with a confirmation, through `AdminUserReportsClient`.

- [ ] **Step 1: Failing tests:**
  - `it('queue lists open reports and resolves with the chosen action')`
  - `it('clear nickname on the Pets tab calls DELETE and refreshes')`
  - `it('item preview renders the item on a pet and switches species/stage')`
  - `items.page.spec.ts`: `it('habitat/frame/trick modes build the right token')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=admin,ui-bootstrap,api-client`. Expected: FAIL, then PASS. Build admin.
- [ ] **Step 5:** Commit: `feat(admin): user reports queue, clear nickname, pet item preview`.

### Task 18: Phase 2 verification

- [ ] **Step 1:** Run `pnpm nx run-many -t test lint --projects=domain,avatar-art,ui-ionic,ui-bootstrap,gamification-engine,api-client,auth,api,student,admin`, then build student, admin and api. Expected: PASS.
- [ ] **Step 2:** `grep -rn "cdf-avatar-renderer" apps --include='*.ts' --include='*.html'`. Expected: nothing.
- [ ] **Step 3:** Add the Phase 2 section to `pets-identity-browser.mjs` and run it headless at 430px:
  - Complete a lesson and see the Today portrait hop (`.cdf-pet--hop` within 4 s).
  - Two dev students with the same common pet (`sql` sets `activePetId`) and different colours: their league rows at 32 px differ in background colour (`getComputedStyle`), and both names are visible.
  - No nickname text in league or friends rows.
  - Go offline and reload: the shell and Today still draw the portrait. A user with no pet shows initials on Today, the shell, league and profile.
  - Emulate `prefers-reduced-motion: reduce`: no `.cdf-pet--hop` or trick class appears.
  - Network log: no request to a provider photo host, online or offline.
  - Report a league row and see the confirmation. As admin, `/user-reports` lists it, and resolving it writes `user.report_resolved` to `AuditLog`.
  - Set `identity.publicBaseMaterial` on (admin config): a legendary pet's `GET /league/current` art has `material: 'none'`, and `GET /pets` doesn't change.
  - No console errors.
- [ ] **Step 4:** Update `BROWSER-TESTS.md` (Today, Profile, League, Friends, Report, admin Reports), then commit: `test(probes): pets identity phase 2`.

---

## Phase 3 — Mentor rule

### Task 19: Growth target, `User.mentoredPetId`, `PUT /pets/mentored`

**Files:**
- Modify: `prisma/schema.prisma` `User`: `mentoredPetId String? @unique` and `mentoredPet PetInstance? @relation("MentoredPet", fields: [mentoredPetId], references: [id], onDelete: SetNull)`, with the back relation on `PetInstance`
- Create: `prisma/migrations/<ts>_pet_mentor/migration.sql`
- Create: `libs/domain/src/lib/pets/growth-target.ts` (+ spec)
- Modify: `apps/api/src/app/gamification/gamification.service.ts:509-524` (block 4a)
- Modify: `apps/api/src/app/pets/pets.controller.ts` (new `@Put('mentored')`, declared **before** `@Put(':key/active')` so `mentored` isn't read as a key), `pets.service.ts`, `pets.dto.ts` (`PetsOverview` fields)
- Modify: `libs/api-client/src/lib/pets.client.ts` (`setMentored(key: string | null)`)

**Interfaces:**
- Produces:

```ts
export interface GrowthPet { id: string; xp: number; adoptedAt: Date }
/** Who receives the pet XP share; null = nobody (all adult). Also returns whether the stored choice must be cleared. */
export function pickGrowthTarget(input: {
  active: GrowthPet | null; owned: readonly GrowthPet[]; mentoredId: string | null; adultXp: number;
}): { targetId: string | null; clearMentored: boolean };
```

- Rules (§7):
  1. Active below adult → active.
  2. Active adult → the mentored pet if it is owned and below adult. Otherwise clear the choice and pick the non-adult pet with the most XP (ties: earliest `adoptedAt`).
  3. All adult → null.
  4. No active pet → null, as today.
- In `grantInTx` the user row is already locked. Load the user's instances (`id, xp, adoptedAt`), call `pickGrowthTarget`, increment the target, and if `clearMentored` set `mentoredPetId: null` in the same transaction. Also clear the choice when the increment takes the mentored pet to adult. `PET_EXCLUDED_XP_SOURCES` is unchanged.
- `PUT /pets/mentored { key: string | null }` → `PetsOverview`:
  - `404 pets.not_owned`
  - `400 pets.mentor_adult` when that pet is adult
  - `400 pets.mentor_active` when it is the active pet
- `PetsOverview` gains `mentoredKey: string | null` (the stored choice) and `growingKey: string | null` (who receives XP now).

- [ ] **Step 1: Failing tests** (`growth-target.spec.ts`, `gamification.service.spec.ts`, `pets.service.spec.ts`), the §12 Phase 3 list exactly:
  - `it('active below adult gets the share')`
  - `it('active adult, no choice → the non-adult pet with most XP, ties by adoptedAt')`
  - `it('active adult with a chosen pet → the chosen pet')`
  - `it('chosen pet reaches adult → choice cleared, automatic pick next time')`
  - `it('choosing a pet not owned or already adult is rejected')`
  - `it('all adult → nothing applied, nothing banked')`
  - `it('staff grant grows no pet')`
- [ ] **Step 2:** Run `pnpm nx run-many -t test --projects=domain,api`. Expected: FAIL.
- [ ] **Step 3:** Implement the schema. Run `pnpm prisma:generate && pnpm prisma:migrate` and restart the API. Implement the rest.
- [ ] **Step 4:** Run tests. Expected: PASS. Build the api.
- [ ] **Step 5:** Commit: `feat(pets): mentor rule for XP beyond adult, optional choice`.

### Task 20: Student — "Mentor this one", "Growing with …"

**Files:**
- Modify: `apps/student/src/app/pages/pets/pet-card.component.ts`: a "Mentor this one" button on non-adult, non-active owned pets (online-only), and the line "Growing with {active nickname or species}" on the card whose key equals `growingKey` when the active pet is adult
- Modify: `apps/student/src/app/pages/pets/pets.page.ts`: `setMentored`, analytics `pet_mentor_set { cleared: boolean }`
- i18n `student.pets.mentor.*`. No timers, no "XP wasted" copy.

- [ ] **Step 1: Failing tests:**
  - `it('mentor button only on non-adult, non-active pets; disabled offline')`
  - `it('Growing with line on the growingKey pet only when the active pet is adult')`
  - `it('choosing calls PUT /pets/mentored and tracks pet_mentor_set')`
- [ ] **Step 2–4:** Run `pnpm nx test student`. Expected: FAIL, then PASS.
- [ ] **Step 5:** Add the Phase 3 probe section and run headless:
  - `sql` makes the active pet adult and gives two baby pets different XP.
  - A lesson moves the XP bar of the higher-XP baby in `/pets`.
  - Tap "Mentor this one" on the other.
  - The next lesson moves that one.
  - No console errors.
- [ ] **Step 6:** Run test, lint and build for student and api. Commit: `feat(student): choose which pet grows with you`.

---

## Phase 4 — Removal

### Task 21: The destructive migration

**Files:**
- Modify: `prisma/schema.prisma`:
  - `User`: drop `avatarConfig` (`:94-95`) and `avatarUpdatedAt` (`:72-73`)
  - `avatarSlotTombstones` (`:112`) → `identitySlotTombstones`
  - `model AvatarSlotTombstone` (`:808`) → `IdentitySlotTombstone`
  - `enum ItemSlot` (`:701`) → `PET_ACCESSORY BACKGROUND FRAME EMOTE`
  - drop `UserItem.nickname` (`:786-787`)
  - fix the `08-avatar-and-shop.md` comments (`:94`, `:698`, `:761`) to `08-pets-and-shop.md`
- Create: `prisma/migrations/<ts>_remove_avatar/migration.sql`:
  1. Delete the `EquippedItem`, `UserItem`, `AvatarSlotTombstone` and `ContentTranslation` (entityType `ITEM`) rows for items in the 7 removed slots, `streak-100-blaze-hat`, `frame-green` and any `emoji:` EMOTE item. Then delete those `Item` rows.
  2. Delete the `ItemCategory` rows `basics`, `medieval`, `futuristic`, `gamer`, `music`, `world`, `scifi`, `brazilian-flair`, `founding`, `animals`, `dev-culture`, after moving `frame-legendary` and `founding-frame` to `frames`.
  3. Recreate `ItemSlot` with rename-and-swap, exactly as in `20261202100000_pets_v2/migration.sql:20-25`.
  4. `ALTER TABLE "AvatarSlotTombstone" RENAME TO "IdentitySlotTombstone"`, and rename its constraints and indexes.
  5. Drop the columns.
- Modify: `apps/api/src/app/gamification/gamification.service.ts:47-50`: `100: 'streak-100-ember-habitat'`, and update the doc comment
- Modify: `apps/api/src/app/account/account-export.service.ts:63` (export `identityColor`, the equipped FRAME/BACKGROUND/EMOTE slugs and `mentoredPetId` in place of `avatarConfig`) and `account-purge.service.ts:59,169` (null `identityColor` and `mentoredPetId`)
- Modify: `apps/api/src/app/users/minor-defaults.spec.ts:162,252`, `account-purge.service.spec.ts` fixtures

- [ ] **Step 1: Failing tests:**
  - `it('streak 100 grants streak-100-ember-habitat as PROMO, plus a treat')`
  - `it('export has identityColor and equips, no avatarConfig')`
  - `it('purge nulls identityColor, mentoredPetId, nicknames')`
- [ ] **Step 2:** Run `pnpm nx test api`. Expected: FAIL (compile errors included).
- [ ] **Step 3:** Run `pnpm prisma:generate && pnpm prisma:migrate` on a fresh DB (`prisma migrate reset`) and restart the API. Fix the compile errors only where the next tasks don't already delete the code.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(db)!: drop avatar config, avatar slots and part items`.

### Task 22: API deletions

**Files:**
- Modify: `apps/api/src/app/items/items.controller.ts:97-145`: delete `GET /avatar`, `PUT /avatar/config`, `PUT /avatar/equip` and `POST /avatar/random`
- Modify: `apps/api/src/app/items/items.service.ts`:
  - delete `getAvatar`, `saveConfig`, `equip`, `unequip`, `randomize`, `RANDOM_SLOTS` (`:69-80`) and `localizeEquipped` if unused
  - delete the `@codify/ui-core` avatar imports (`:18-23`) and the `avatar-lww` import
- Modify: `apps/api/src/app/items/items.dto.ts`:
  - delete `EquipDto`, `SaveAvatarConfigDto`, `RandomizeAvatarDto` and `AvatarResponse`
  - `ITEM_SLOTS` (`:19`) → the 4 slots
  - `SPRITE_REF` (`:49-52`) loses `part:` and `emoji:`
  - move `EquippedRef` to `identity.dto.ts`
- Modify: `libs/domain/src/lib/cosmetics.ts` `isValidSpriteForSlot`: drop the `part:` and `emoji:` branches
- Modify: `apps/api/src/app/flags/feature-flag.service.ts:42`: `'Pet cosmetics shop (docs/08): Shop tab and /shop API.'`
- Delete: `apps/api/src/app/items/avatar-social.spec.ts`, `avatar-tombstone.spec.ts`, `avatar-lww.ts` and its spec (moved in Task 11); `items.service.spec.ts` avatar cases
- Modify: `apps/api/src/app/pets/pet-views.ts:63`, `pets.dto.ts:79`, `pets.service.ts:185` (comments)

- [ ] **Step 1: Failing tests:**
  - `it('GET /avatar is 404')`
  - `it('creating an item with part: or emoji: or slot HAT is 400')`
- [ ] **Step 2–4:** Run `pnpm nx run-many -t test --projects=api,domain`. Expected: FAIL, then PASS. Build the api.
- [ ] **Step 5:** Commit: `refactor(api)!: remove the avatar endpoints`.

### Task 23: Library deletions and `@dicebear/*`

**Files:**
- `libs/avatar-art`:
  - delete `src/lib/avatar/**`
  - move `safe-image-url.ts` (+ spec) up to `src/lib/safe-image-url.ts`
  - `src/index.ts` drops the avatar exports and the `renderPetAccessoryThumbnailSvg` alias
  - `package.json:28-29` drops `@dicebear/*`
  - keep `@codify/ui-core` only if Task 1's palette contrast spec lives here (see Step 1)
- Root `package.json:115-116`: drop `@dicebear/*`; run `pnpm install`.
- `jest.config.cts` `transformIgnorePatterns`: drop `@dicebear` in `libs/avatar-art`, `libs/ui-ionic`, `libs/ui-bootstrap`, `apps/student` and `apps/admin`.
- `libs/ui-core`: delete `src/lib/avatar/**` and `src/index.ts:11`.
- `libs/domain`:
  - delete `avatar-parts.ts` and its spec
  - `items.ts:7-19` `ItemSlot` → 4 slots
  - delete `tools/scripts/avatar-part-keys.json`
- `libs/ui-ionic`:
  - delete `molecules/avatar-renderer/`, `molecules/avatar-option-grid/`, `molecules/avatar-with-frame/`, `organisms/avatar-builder/`, `avatar/avatar-anchors.stories.ts` and `pets/avatar-collections.stories.ts`
  - delete the `./avatar-renderer` and `./avatar-reactions` subpaths (`package.json:19-35`)
  - `src/index.ts:85-102,184-187`: delete the avatar exports
  - delete `roadmap-components.spec.ts:19,190-230` (AvatarBuilder)
  - `shop-item.ts:1,14,32` and `inventory.ts:11,22,230,245` use `ItemSlot` from `@codify/domain` in place of `AvatarSlot`
  - `level-badge.ts:23`: comment only
  - `tools/scripts/verify-storybook-ionic.mjs:30`: drop the avatar-with-frame story id
- `libs/api-client`:
  - `items.client.ts:8-24,107-155`: delete `AvatarResponse`, `AvatarWriteOptions` and the avatar methods
  - `src/index.ts`: update exports
- `libs/gamification-engine`: delete the old `avatar-reactions` re-export if Task 14 left an alias.
- `libs/i18n` en-US and pt-BR:
  - remove `student.avatar.*`, `student.profile.credits.adventurer*`, `student.profile.credits.dicebear`, `ui.avatar.*`, `ui.avatarBuilder.*` and the admin avatar strings (`admin.items.part*`)
  - the i18n parity specs must pass
- `tools/scripts/seed-shop.mjs`: delete the part section (`PART_KEYS`, `PART_TEXT`, `RARE`, `EPIC`, `PREMIUM`, `partItems`) and the avatar categories.

- [ ] **Step 1:** Decide where the palette contrast check lives, then write `libs/avatar-art/src/lib/identity-palette.spec.ts`. Use `contrastRatio` from `libs/ui-core/src/lib/color/contrast.ts:48`:
  - every `IDENTITY_COLORS` value is ≥ 3:1 against `#2a2238`
  - every value is ≥ 1.25:1 against both the light and the dark `--cdf-color-surface` from `libs/ui-tokens/src/scss/_color.scss`
  - every pair differs by ≥ 40 in RGB Euclidean distance

  If Task 1's palette fails, change the palette, not the thresholds.
- [ ] **Step 2:** Run `pnpm nx run-many -t test lint build --projects=domain,ui-core,avatar-art,ui-ionic,ui-bootstrap,api-client,gamification-engine,i18n,student,admin,api`. Expected: PASS.
- [ ] **Step 3:** Run `grep -rli dicebear apps libs tools package.json`. Expected: nothing; only `pnpm-lock.yaml` history may match.
- [ ] **Step 4:** Commit: `refactor(libs)!: delete the avatar renderer, builder, parts and DiceBear`.

### Task 24: App leftovers, probes, grep gate, first-run check

**Files:**
- `apps/student/src/app/pages/shared/avatar.ts`: move `toUiItem` to `apps/student/src/app/pages/shared/shop-items.ts` and delete the rest (`equippedSprites`). Update the importers `shop.page.ts:45`, `league.page.ts:50` and `profile.page.ts:49`.
- `apps/student/src/app/pages/profile.page.ts:346-376`: the credits drop the Adventurer CC BY line, its licence link and the DiceBear line. Kenney and fonts stay.
- `apps/admin/src/app/pages/items.page.ts:39-213,372-381,636-664`: delete the `part` mode, `COLLECTIONS` and `partGroupsForSlot`.
- Comments and wording that still say "avatar" in kept files:
  - `apps/student/src/app/offline/asset-cache.service.ts:4-6,98`, `native-sprites.ts:7-9`, `native-image-store.service.ts:248`
  - `apps/student/src/app/platform/app-session.service.ts:23`, `apps/student/public/codify-sw.js:7`
  - `apps/api/src/app/account/account-purge.service.ts:59`
  - `libs/ui-ionic/src/lib/organisms/leaderboard-table/leaderboard-table.scss`
- Probes:
  - `tools/scripts/probes/phase-8-browser.mjs`: the dressing-room steps `:12`, `:96-116` → equip a habitat in `/pets` Look
  - `phase-8b-offline.mjs:102-107`: the offline check uses `/pets` and the shell portrait
  - `phase-8b-shop-purchase.mjs:12,84-88`: `PUT /me/identity/equip` with a FRAME
  - `tools/scripts/verify-runtime.mjs:46,118,155-158`: drop the `/avatar` route check and `avatarUrl`
  - the `avatarUrl: null` stubs in `phase-5*`, `6*`, `7`, `9`, `10`, `11` and `12` probes: remove the key
- `BROWSER-TESTS.md:117` (the Avatar bullet → Pets Look) and `README.md` avatar mentions.

- [ ] **Step 1:** Run `grep -rniI avatar apps libs tools --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=out-tsc --exclude-dir=test-output`. Expected: only pet names, `AppAvatar`/`cdf-app-avatar`, ui-bootstrap `Avatar`/`cdf-avatar` (staff initials), the `avatar-art` lib name and its import paths/tsconfig references, and "avatar initials" token comments. Fix every other hit.
- [ ] **Step 2:** Run `pnpm nx run-many -t test lint build --projects=api,student,admin`. Expected: PASS.
- [ ] **Step 3:** Run the Phase 4 probe section headless at 430px on a **fresh database** (`prisma migrate reset`, restart the API, `seed-shop.mjs`):
  - sign in → onboarding (the Today flow) → first lesson → starter nest → adopt and name → Today (scene portrait) → shop (buy a habitat) → league (badge rows) → public profile
  - `/avatar` resolves to the catch-all (Today), and no `avatar` route exists in the router config. See the report: the app has no 404 page.
  - `sql` sets the streak to 99, then one lesson grants `streak-100-ember-habitat`.
  - The LGPD export downloads and has `identityColor`.
  - No console errors.
- [ ] **Step 4:** Commit: `chore!: remove the last avatar traces; probes and checklist`.

---

## Phase 5 — Docs and gates

### Task 25: `docs/08` → `docs/08-pets-and-shop.md`

**Files:**
- `git mv docs/08-avatar-and-shop.md docs/08-pets-and-shop.md`, then restructure per spec §11 row 1. Rewrite or remove §1–§5, §9 and §16, and make the current §10 (Pets) the core.
- Fix the inbound links in `docs/02`, `05`, `07`, `10` and `16`, and the schema comments (already done in Task 21). Check with `grep -rn "08-avatar-and-shop" docs prisma apps libs`. Expected: only history notes in `docs/superpowers/**`.

- [ ] **Step 1:** Write.
- [ ] **Step 2:** Grep the links. Commit: `docs(08): pets and shop`.

### Task 26: The other docs

**Files** (spec §11, rows 2–13):
- `docs/10-engagement.md`: §12, the §13 Day 7 copy (guilt-free), §3 `ITEM_DROP` start-only, and the §14 events
- `docs/07-gamification.md`: §1, §5:147, §13:350/358, §15:410, §16 (the mentor rule)
- `docs/05-student-app.md`: lines 15, 37, 47, 86, 167 onward, 257
- `docs/16-offline.md`: the lines listed in the spec
- `docs/02-data-model.md` (`identityColor`, `mentoredPetId`, `UserReport`, `IdentitySlotTombstone`, `Item.seasonEventKey`), `docs/03-shared-libraries.md` (lines 299–423), `docs/04-admin-app.md` (120, 153, Reports queue at `/user-reports`), `docs/11-i18n.md:121`, `docs/14-security.md` (138, 146, moderation, report flow, no provider photo), `docs/19-component-ownership.md`, `docs/00-vision.md` and `docs/01-architecture.md` wording
- `docs/superpowers/specs/2026-12-01-avatar-and-pets-design.md`: add a status note that §5 and the avatar parts of §6 and §8 are superseded

- [ ] **Step 1:** Write each doc.
- [ ] **Step 2:** Run `grep -rn "avatar_randomize\|GET /avatar\|dressing room" docs --include='*.md' | grep -v superpowers`. Expected: nothing.
- [ ] **Step 3:** Commit: `docs: pets-only identity as built`.

### Task 27: Release checklist and legal gate

**Files:**
- `docs/runbooks/release-checklist.md`:
  - line 105: the smoke path "shop + pets Look"
  - widen the §8 legal item to cover:
    - public display of chance-obtained pets and rare materials, with the `identity.publicBaseMaterial` switch
    - nickname moderation and reporting for minors
    - the countdown removal
    - ECA Digital art. 20, DSA art. 28, the UK Children's Code, COPPA for 12-year-olds, Belgium and the Netherlands
  - a blocking line: "No launch to minors before legal answers"

- [ ] **Step 1:** Write.
- [ ] **Step 2:** Run the full suite once more (`pnpm nx run-many -t test lint build --projects=api,student,admin`) and the whole probe (`node tools/scripts/probes/pets-identity-browser.mjs`). Expected: PASS.
- [ ] **Step 3:** Commit: `docs(release): legal gate for pets-only identity`.
- [ ] **Step 4 (owner, not the implementer):** Send the legal packet. Phase 5 is done when it has been sent.
