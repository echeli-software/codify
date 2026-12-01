# 08 — Avatar & Shop

The avatar is the user's persistent identity in the app and the carrier of cosmetic progression. Inspired by Habitica's pixel-pet collecting energy.

## 1. Avatar concept

A 2D character composed of stacked SVG layers. Slot-based: each slot holds at most one item. The base character (body + skin tone + base hair) is provided free at signup; everything else is unlocked through coins, level requirements, and (sparingly) premium-only items.

## 2. Slots & layer order

```
Top of stack
─── frame             (decorative ring around avatar in profile)
─── glasses
─── hat
─── front-accessory   (e.g. necklace, microphone)
─── hair              (drawn around head; replaces base hair if equipped)
─── top
─── bottom
─── shoes
─── back-accessory    (e.g. backpack, wings)
─── pet               (rendered to the side, not stacked)
─── base body         (always present)
─── background        (full-bleed behind avatar)
─── emote             (transient overlay; not equipped persistently)
Bottom of stack
```

`emote` is a special slot — equipping it just plays a one-shot animation (used as profile flair, in chat reactions later).

**As built (Avatar 2.0):** `ItemSlot` is `PET_ACCESSORY` (worn by the active pet, §10), `BACKGROUND, TOP, HAT, HAIR, GLASSES, ACCESSORY, FRAME, EMOTE, HELD, BACK`. The stack above is superseded: `BOTTOM` and `SHOES` are gone (the avatar is a bust; migration `20261201120000_avatar_v2` drops them), `HELD` (the item in the hand, at the bust's hand anchor) and `BACK` (backpack, wings, guitar case) are new. `renderAvatarSvg` paints BACKGROUND, BACK, body (TOP), HAIR, GLASSES, HAT, ACCESSORY, HELD, with the FRAME ring and the pet outside the stack (the pet is not an item: §10). `ACCESSORY` is a single chest-anchored slot.

**HAIR / GLASSES (spec §8a).** A shop HAIR or GLASSES item replaces the base Adventurer option while it is equipped (the renderer sets `hidesHair` / `hidesGlasses` and omits the head's own layer); the Adventurer hairs and glasses themselves are free in the dressing room. HAT items do not hide hair: accepted decision, tall spiky hair may poke out above a hat.

## 3. Asset format

- **SVG** preferred. Single-file per item, with named groups so we can recolor/restyle.
- **Anchor system**: every slot's SVG is authored against a 256×256 canvas with documented anchor points (e.g. `hat` anchors to `(128, 60)` of the base body). Items declare their slot; the renderer knows the placement.
- **Rarity glow**: a CSS filter / SVG `<filter>` applied via the renderer based on `Item.rarity`, not baked into the asset.
- **Recolorable asset variants** (later): assets can include `data-recolor="primary|secondary"` groups; user can pick a color from a palette per-slot.

Fallback: PNG sprite sheets supported but discouraged (no scaling, no recoloring).

**As built:** SVG uploads are rejected (docs/14 §3 wins), so uploaded sprites are PNG or WebP (≤ 1 MB). Vector art exists only where the client draws it: the base body, inline `color:` tokens and the rarity glow `<filter>` in `cdf-avatar-renderer`.

**Sprite references (as built).** `Item.spriteAssetId` is either an inline
token rendered by the client (`emoji:🧢`, `color:#ffd700`), the id of an
uploaded `Asset` (create/update reject an id that isn't a confirmed asset —
400 `item.sprite_asset_unknown`) or an uploaded asset's URL. Every API response that carries a sprite — `GET /shop`,
`GET /inventory`, `GET /avatar` (+ `PUT /avatar/equip|config`),
`POST /shop/:id/purchase`, the admin `/items` endpoints, `GET /league/current`
members' avatars and `GET /users/:id/profile`
— also returns a resolved **`spriteUrl`**: `Asset.url` for an uploaded sprite
(resolved in one query per response), the value itself for an `http(s)://` or
`/path` reference, and `null` for inline tokens or an unknown asset id. The
student renderers (`cdf-item-sprite`, `cdf-avatar-renderer`) draw the image
and fall back to the token rendering when there is no URL or it fails to
load. Equipped + owned sprite URLs are cached in the persistent
`codify-assets-v1` cache on sign-in so the avatar renders offline (docs/16 §6).

### 3a. Part sprites (`part:<key>`) — as built

Item art for the built-in catalog is `spriteAssetId: "part:<key>"`, an in-repo SVG layer drawn over the head. The 49 keys and their slot and collection are in `libs/domain/src/lib/avatar-parts.ts` (`AVATAR_PARTS`; key names are final, e.g. `hat.wizard`, `held.guitar`, `back.jetpack`); the drawings are in `libs/avatar-art`. `isValidSpriteForSlot(spriteAssetId, slot)` is the single rule, used by the API and the admin:

- `part:<key>` is valid only when the key exists and its slot equals the item's slot;
- `emoji:` only for EMOTE; `color:` only for BACKGROUND and FRAME;
- an uploaded asset id or URL is valid for any slot.

Item create/update with a bad combination answers 400 `item.sprite_slot_mismatch`. Art rules: flat fills, outline `#2a2238` width 2.4 in 256 space, round joins, one shade at `mix(base, #1b1030, .25)`, no text or real brands. `color:` on FRAME is drawn by the renderer as a ring. The admin item form has a part-sprite mode (pick a key; legacy sprite mode stays available).

**Collections.** `basics`, `medieval`, `futuristic`, `gamer`, `music`, `world` (one item each country is proud of, never a flag scarf or costume; spec §7.1) and `rewards`. The seed (`tools/scripts/seed-shop.mjs`, key list mirrored in `tools/scripts/avatar-part-keys.json`) creates 48 shop items in 6 collections; the 49th key, `hat.blaze`, is the streak-100 reward hat (not sold). A seed run on an old database needs a DB reset: items whose slug already exists are skipped with a 409.

## 4. AvatarRenderer component

Lives in shared visuals (framework-agnostic Angular standalone) — used by admin (item preview, user inspector) and student (everywhere).

```ts
interface AvatarRendererProps {
  config: AvatarConfig; // base body, skin tone, base hair color
  equipped?: { [slot in ItemSlot]?: ItemRef };
  size?: number; // pixel size; default 256
  pose?: 'idle' | 'wave' | 'cheer' | 'study';
  frame?: ItemRef; // shortcut; same as equipped[FRAME]
  showLevelRing?: boolean; // ring with level number; uses tier color
  level?: number;
  background?: ItemRef;
  animatePose?: boolean; // tiny idle breathing animation
}
```

- Renders a single SVG composite via `<svg viewBox="0 0 256 256">` with stacked `<image>` or `<use>` references.
- Emits no DOM events except optional `(click)` for tap-to-customize.
- Reduced-motion: pose animation disabled.

## 5. AvatarConfig (schema fragment)

```ts
type SkinTone =
  | 'porcelain'
  | 'fair'
  | 'light'
  | 'tan'
  | 'olive'
  | 'brown'
  | 'dark'
  | 'deep';
type BaseHairStyle =
  | 'short'
  | 'medium'
  | 'long'
  | 'curly'
  | 'coily'
  | 'bald'
  | 'covered';
type BaseHairColor = string; // hex from a curated palette
type EyeColor = string; // hex from a curated palette

type AvatarConfig = {
  baseBodyId: string; // base body SVG asset
  skinTone: SkinTone;
  baseHairStyle: BaseHairStyle;
  baseHairColor: BaseHairColor;
  eyeColor: EyeColor;
  /// Future: facialHair, freckles, glasses-baked-in?
};
```

Stored as JSON on `User.avatarConfig`. Customizable in the dressing room without unlocking anything (free).

**As built — AvatarConfig v2 (Avatar 2.0; supersedes the paragraph below).** The base look is a set of allow-listed DiceBear Adventurer options (`libs/ui-core/src/lib/avatar/avatar-config.ts`): `{ v: 2, seed, skinColor, hair, hairColor, eyes, eyebrows, mouth, glasses, earrings, features[], shirtColor }`. Allow-lists:

| Field                                    | Allowed values                                                     |
| ---------------------------------------- | ------------------------------------------------------------------ |
| `mouth`                                  | variant01, 05, 20, 21, 22, 23, 25, 26, 29, 30                      |
| `eyes`                                   | variant02, 03, 05, 09, 10, 11, 13, 20, 23, 24                      |
| `eyebrows`                               | variant03, 04, 05, 13, 14                                          |
| `hair`                                   | all 45 (`short01`-`short19`, `long01`-`long26`)                    |
| `glasses`                                | `none`, variant01-05                                               |
| `earrings`                               | `none`, variant01-06                                               |
| `features`                               | any subset of blush, freckles, birthmark, mustache                 |
| `skinColor` / `hairColor` / `shirtColor` | the 8-colour `SKIN_COLORS`, `HAIR_COLORS`, `SHIRT_COLORS` palettes |

`PUT /avatar/config` takes a partial v2 patch (400 `avatar.config_invalid` per off-list field); `GET /avatar` returns the normalized full config (v1 stored configs are normalized to v2). The API stores options only; the head is rendered on the client. `POST /avatar/random { slots?, look?, lookOnly? }`: `lookOnly` (the dressing room's "Shuffle look") re-rolls only the base look and touches no equipment; the skin colour is kept. Accepted decisions: the avatar blink was dropped in favour of the idle bob plus reactions; reactions (`cheer`, `wave`) come from `AvatarReactionService`, fed through the `AVATAR_REACTIONS` token by `RewardOrchestrator` (gamification-engine), and the bob and reactions are off under OS reduced motion and `html.cdf-reduced-motion`. The dressing room has option grids for each field plus HELD and BACK tabs. Credits (Adventurer, CC BY 4.0) are in Profile, "Arte e licenças".

**Legacy (pre-Avatar 2.0) text.** The palettes live in
`@codify/ui-core` (`SKIN_TONES` — all 8 —, `HAIR_STYLES`, `HAIR_COLORS`,
`EYE_COLORS`, `BASE_BODIES` = `classic | broad | slim`, `AVATAR_POSES` =
`idle | wave | cheer | study`). `PUT /avatar/config { config }` takes a
_partial_ patch (`baseBodyId`, `skinTone`, `baseHairStyle`,
`baseHairColor`, `eyeColor`, `pose`); unknown keys or off-palette values →
400 `avatar.config_invalid` with one problem per field; the patch is merged
over the stored config. `GET /avatar` always returns the full normalized
config (defaults for missing fields) plus the active pet (§10). `cdf-avatar-renderer`
draws one `<svg viewBox="0 0 256 256">`: a vector base body (no external
art), uploaded sprites as `<image>`, `emoji:` tokens as glyphs and `color:`
tokens tinting the vector part of their slot (shirt, trousers, shoes, cap,
glasses frames, necklace); a per-rarity glow `<filter>` (UNCOMMON+);
`pose`, `animate` (breathing / cheer bounce, off under
`prefers-reduced-motion`) and `interactive` (`avatarClick`) inputs.

## 6. Item taxonomy

`ItemCategory` is a catalog grouping (e.g. "Animals", "Sci-fi", "Dev culture", "Brazilian flair", "Seasonal — June Festas Juninas"). Each item belongs to one category and one slot.

`ItemRarity`:
| Rarity | Visual treatment | Drop weight in chests | Typical price (coins) |
|---|---|---|---|
| `COMMON` | Plain | High | 50–150 |
| `UNCOMMON` | Subtle highlight | Med | 200–400 |
| `RARE` | Glow + shimmer on detail page | Low | 500–800 |
| `EPIC` | Gold border + particle on equip | Very low | 1000–2000 |
| `LEGENDARY` | Animated background + unique hover | Very rare | 3000–6000 |

Prices are tunable in admin; shop balance is reviewed weekly (see [07-gamification.md §13](./07-gamification.md)).

### Premium-only items

- Flagged via `Item.isPremiumOnly`. Cannot be purchased without an active subscription, even with sufficient coins.
- Visible to free users with a "premium" badge — drives FOMO without being predatory.
- Roughly 20% of new releases should be premium-only; the rest available to everyone with enough coins. The premium _advantage_ is mostly the coin multiplier, not exclusive content.

### Limited drops

- `isLimitedDrop = true` with a `dropStartsAt` / `dropEndsAt` window.
- Pinned at top of shop during the window.
- Push notification on drop start (opt-out per-kind).
- After window closes, item leaves shop. May return in a future "throwback" event.

### Required level

- `Item.requiredLevel` — visible to all users; shows lock until reached. Reasonable progression incentive without paywalling.

## 7. Shop UX

See [05-student-app.md §3 → Shop](./05-student-app.md). Highlights:

- **Limited drop section** at top with countdown.
- Filter chips by **slot**, **category**, **rarity**, **affordability** ("can buy now"), **premium-only**.
- **Affordability** badge: green check if user has the coins, premium star if user lacks subscription.
- **Try on** before buying — instantly applies to dressing-room preview without committing. "Looks great → Buy" CTA.
- **Bundles** (later): pre-curated outfit bundles at a discount.
- **Wishlist** (later): tap heart to wishlist; notify on price drop or appearance in a chest.

## 8. Inventory

- Grouped by slot, sorted by acquisition date desc.
- Filter by rarity; search by name.
- Equip / unequip per item.
- "Save outfit" creates a named preset (later) — equip-all in one tap.

**As built.** The shop page filters by slot (incl. EMOTE; `?slot=` preselects
it from the dressing room), category, rarity, "can afford" and premium-only
through `GET /shop` params, and "limited drops" client-side. `cdf-inventory`
has a rarity filter, name search and (with `bulk`) a multi-select mode that
equips one chosen item per slot.

## 9. Dressing room

- Live-rendered avatar, can drag to rotate (later). Pose picker (subtle).
- Slot picker: tap a slot, see owned items in that slot, pick to equip.
- Browse-shop shortcut per slot.
- "Random" button — shuffles equipped items from owned set; surprisingly fun.
- "Save" persists `EquippedItem`. Auto-saves after 3s of no changes; explicit save button always present.

**As built.** Every slot is a tab (empty slots link to the shop); picks
auto-save 3 s after the last change (`autosaveMs`), the free base look
(skin tone, body, hair style + colour, eye colour, pose) is auto-saved the
same way. "Random" = `POST /avatar/random { slots?, look? }`: a random owned
item per slot (EMOTE skipped unless listed); `look: true` also randomizes
the base look but keeps the skin tone.

## 10. Pets

- Pets sit beside the avatar (rendered to the side, not stacked).
- Can be named (per pet, by user). Name appears in profile + pet sticker reactions.
- Pets gain XP alongside the owner and grow (baby, teen, adult); no other evolution.

**As built (Pets 2.0).** Pets are collectibles, not shop items: a fixed
**catalog of 200** (`@codify/domain` `PET_CATALOG`, keys stable forever) adopted from **nests**. The old PET slot,
emoji pets, `User.petName` and the starter kitten are gone.
`UserItem.nickname` is a **dead column** (unused since Pets 2.0, drop deferred).

- **Catalog.** COMMON 80, UNCOMMON 60, RARE 36,
  LEGENDARY 12, plus 12 event entries (RARE, availability EVENT). Ten hand-drawn species (`<species>.base|color.<Name>|country.<c_xx>|event.<key>|legend`) plus modular "monstrinhos" (`monstro.<name>`; names are
  not translated); en-US and pt-BR names. 14 families, each with a
  `pet-family-<family>` badge for owning all of its codex entries
  (retired entries never block it); family badges pay **0 XP / 0 coins**.
  Availability: NEST, TREAT_ONLY (all LEGENDARY), EVENT (the 12 event
  entries), RETIRED. `PetCatalogEntry` mirrors the code catalog at API boot
  (`PetCatalogSyncService`; keys that vanish become RETIRED); admins edit only
  `availabilityOverride` and `codexOrderOverride`.
- **Wallet** (`PetWallet`): adoption **invites** and **treats**, max 3 each
  (`pets.maxInvites` / `pets.maxTreats`), no expiry, never sold for coins or
  money. Excess grants are dropped. Earned by studying (docs/07 §16).
- **Nests** (`PetNest`, one OPEN per user: partial unique index
  `PetNest_one_open`). `POST /pets/nests { useTreat? }` spends an invite (and a
  treat) and rolls **3 revealed candidates** with `rollNest` (pure, seeded:
  `seed`, `rerollSeed`, `dropTableVersion` are stored for audit). Never offers
  an owned pet or a duplicate; an empty tier falls to the nearest lower tier,
  then higher. Closing keeps the nest. **One free reroll** per nest
  (`POST /pets/nests/current/reroll`, fresh CSPRNG seed, candidates exclude the
  current ones when possible). `POST /pets/nests/current/adopt { key, nickname? }`
  creates the `PetInstance` (nickname max 30 chars; first pet becomes active)
  and resolves the nest. If everything available is owned, the nest does not open
  and nothing is spent (409 `pets.collection_complete`). Odds and pity in
  docs/07 §16.
- **Starter nest.** `POST /pets/starter-nest`: free, once per user
  (`starterNestUsed`), only after the first completed lesson, COMMON 75 /
  UNCOMMON 25, no RARE+, and it does **not** count toward pity. Today shows
  the `starter-nest-prompt` sheet and **auto-opens the starter nest** when it
  shows (visiting Today sets `starterNestUsed`; the open nest also stays in
  the Ninho tab; the prompt returns next session if not adopted).
- **Idempotency.** Via state checks, like shop purchases: a second open is 409
  `pets.nest_open`, one reroll per nest, adopt resolves the nest; replays get
  a 4xx, never a double spend.
- **Events.** Six yearly events (`bruxa`, `gorro`, `cartola`, `carnaval`,
  `fone`, `folhas`; `PetEvent`, `goalLessons` 5): completing the goal inside
  the window awards a specific entry, deterministically: the first of the
  event's entries (species, then monster) not yet owned, so the next year gives
  the next. Windows recur by shifting the stored first occurrence whole years,
  so **movable holidays (carnaval) must have their window edited yearly by an
  admin**. Progress is `PetEventProgress` per (user, event, year). `GET /pets/events`.
  A lesson counts by the time it was completed, also for offline replays.
- **Growth and mood.** The active pet earns `pets.xpShare` (50 %) of the XP the
  user earns — every source (lessons, badges, leagues…) except staff
  `ADMIN_GRANT` XP; stages at `pets.stageXp` (teen 500, adult 2000). Pets never get
  sad, sick or die: mood is `happy` (studied today) or `sleepy`.
- **Accessories.** Shop items of slot `PET_ACCESSORY` (category
  `pet-accessories`, seeded by `tools/scripts/seed-shop.mjs`, 150 coins) are
  worn by a pet, not the avatar: `PUT /pets/:key/accessory { itemId | null }`.
  Pets whose art has a built-in accessory cannot wear one (400
  `pets.accessory_slot_taken`). One purchase may be worn by **several pets**
  at once (the limit is one accessory per pet).
- **Student API** (all STUDENT): `GET /pets` (collection, wallet, active pet,
  mood, open nest, config), `GET /pets/catalog` (codex, silhouettes are a UI
  rule), `GET /pets/events`, `PUT /pets/:key/active`, `PUT /pets/:key/name`
  (blank clears), plus the nest and accessory routes above. The active pet and
  name come back on `GET /avatar` and the profile. The Day-2 push uses the
  active pet's nickname, else its species name, else "Your pet".
- **Student UI** (`/pets`, tabs Meus / Codex / Ninho): the pet beside the avatar
  on Today and in the spot scenes (a capybara when there is none); the Codex
  shows owned entries and silhouettes with a counter; the nest panel shows the
  candidates revealed and the odds table. The pet hops when you return to Today
  after a lesson. Nests, adoption, naming and choosing the active pet are
  online-only (docs/16). League rows do not show pets. The launch batch has no
  "Novo" badge (all 200 share one `releasedAt`). Reduced motion turns every pet
  animation off.
- **Admin** (ADMIN only; SUPPORT access deferred): `Pets > Catalog` and `Pets >
Events` pages, and a Pets tab on the user detail. `GET|PATCH
/admin/pets/catalog[/:key]`, `GET|PATCH /admin/pets/events[/:key]`, `GET
/admin/users/:id/pets`, `POST /admin/users/:id/pets/wallet` (invites/treats,
  capped, audited `user.pet_wallet_granted`, idempotent per `Idempotency-Key`).
  Overrides are validated: EVENT only for entries that have an `eventKey`, and
  never NEST for a LEGENDARY entry; an override that would make an entry
  unobtainable is rejected. `codexOrderOverride` is API-only (no UI).
- **Legal gate.** The nest is a chance mechanic shown to minors: legal review
  under ECA Digital (Lei 15.211/2025) is required before launch
  (runbooks/release-checklist.md §8).

## 11. Backgrounds & frames

- **Background**: full-bleed behind avatar. Affects profile, dressing room, and a small avatar widget on Today.
- **Frame**: decorative ring around avatar in profile, leaderboard, and friend cards.

## 12. Earning rules summary

| Action                  | Coins source                                       |
| ----------------------- | -------------------------------------------------- |
| Daily learning          | `LESSON_COMPLETE`, `EXERCISE_PASS`, `QUIZ_PERFECT` |
| Daily quests            | `DAILY_QUEST`                                      |
| Streak milestones       | `STREAK_MILESTONE`                                 |
| League promotion        | `WEEKLY_LEAGUE`                                    |
| Badges                  | `BADGE_UNLOCK`                                     |
| Mystery chests (rarely) | `CHEST_OPEN`                                       |
| Promo codes (campaigns) | `PROMO_CODE`                                       |
| Manual admin grant      | `ADMIN_GRANT`                                      |
| Refund                  | `PURCHASE_REFUND`                                  |

Spending:
| Action | Source |
|---|---|
| Buy item | `ITEM_PURCHASE` (negative `delta`) |
| Open chest (purchased) | `CHEST_PURCHASE` (negative `delta`) |

## 13. Anti-abuse

- Server is the only authority on coin balance — see [07-gamification.md §12](./07-gamification.md).
- Admin grants > 1000 coins require admin role and surface in audit prominently.
- Refund policy: if a real-money purchase is refunded, related `ITEM_PURCHASE` may be reverted (item removed) or kept (coins returned) per admin choice; both options audited.

## 14. Accessibility

- Avatar customization is image-based; we provide text alt for every item ("Red baseball cap").
- Color picker uses a curated palette to avoid contrast traps; "skin tone" labels are descriptive.
- Reduced motion disables idle and equip animations; equip still works as a snap.

## 15. Asset production pipeline

- Designers deliver SVG following a per-slot template (256×256, anchor doc).
- Admin uploads → API validates SVG (DOMPurify sanitize, canvas size, anchor presence) → stores in R2 → creates `Item`.
  - As built: the admin sprite picker accepts `image/png,image/webp`; the API rejects SVG, checks the sniffed type and size, and records width/height without enforcing a canvas size or anchors.
- Admin previews on the avatar via `ItemSpritePreview`.
- Translations added per locale.
- Schedule "go live" via `dropStartsAt`.

## 16. Sample first-batch catalog (signoff)

For launch, we need a curated set so the shop doesn't look empty:

- **Pets**: not shop items; the 200-pet catalog is adopted from nests (§10). The shop sells pet accessories.
- **Backgrounds**: 6 (plain colors, code editor, beach, mountain, space, retro grid).
- **Tops**: 12 (basic tee, hoodie, polo, blazer, lab coat, dev conference shirt with generic copy, traditional Brazilian shirt motifs, etc.).
- **Hats**: 8 (cap, beanie, fedora, party hat, headphones, "thinking cap", construction helmet, wizard hat).
- **Glasses**: 6.
- **Hair**: 12 (varied styles + curated colors).
- **Frames**: 5 (circle gold, square wood, neon, animated for legendary).
- **Limited launch event** (first 2 weeks): 4 exclusive items themed "Founding Codifier".

Total: ~60 items. Production sprint ≈ 2–3 weeks for one designer.

## 17. Out of scope (initial)

- 3D avatars.
- Avatar-to-avatar interactions (high/low fives, shop visits).
- Pet evolution beyond the three growth stages.
- Recolorable asset variants.
- Wishlist + bundles.
- Trading or gifting items between users.
