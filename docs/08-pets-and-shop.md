# 08 — Pets & Shop

The user's **active pet is their visual identity** and the shop sells cosmetics for it. There is no human avatar: no bust, no body parts and no avatar editor. Pets carry the behaviour loop (growth from study, mood, the Códex, events, naming) and coins buy the things that dress them. Inspired by Habitica's pixel-pet collecting energy. Design: `docs/superpowers/specs/2026-12-02-pets-only-identity-design.md`.

## 1. Identity

An identity is four things: **pet portrait + frame + background + display name**.

- **Pet portrait:** the active pet's art at its current stage, wearing its accessory.
- **Frame:** the equipped `FRAME` item. None means a plain ring in the primary colour.
- **Background:** the equipped `BACKGROUND` item (a habitat scene, §11). None means the **identity colour**.
- **Identity colour:** one of 12 free palette colours (`IDENTITY_COLORS`, keys `c01`-`c12`, `libs/domain/src/lib/identity-colors.ts`), stored as `User.identityColor`. When unset it is derived from a hash of the user id (`defaultIdentityColor`), so two new users rarely start alike. Picking is free and online-only (`PUT /me/identity/color`).
- **Display name:** always shown beside the portrait on rows. The portrait never stands alone as the only identifier.

Frame, background, trick (§11) and identity colour are **account-level**: they stay when the active pet changes. The accessory is per pet (§10). With no active pet (before the first lesson, or never adopted from the starter nest) the portrait draws the learner's **initials** (`cdf-app-avatar`) on the identity colour, inside the frame; colour and frame can still be chosen.

Where the identity shows: Today hero (`scene`), profile (`card`), public profile (`card`), league rows, friends and requests, and the shell header (`badge`), the shop try-on, and the admin Pets tab. Spot illustrations still use the active pet (a capybara when there is none). Staff (admin shell, staff profile) have no pet: initials.

## 2. Slots

`ItemSlot` is exactly four values (`libs/domain/src/lib/items.ts`):

| Slot            | Shop name       | Sold | What it is                                             |
| --------------- | --------------- | ---- | ------------------------------------------------------ |
| `BACKGROUND`    | Habitats        | 18   | A scene behind the pet (account-level)                 |
| `FRAME`         | Frames          | 12   | The ring or border around the portrait (account-level) |
| `PET_ACCESSORY` | Pet accessories | 12   | Worn on the head or neck by one pet (per pet)          |
| `EMOTE`         | Tricks          | 6    | The move the pet plays on a level-up (account-level)   |

One item per slot is equipped. `BACKGROUND`, `FRAME` and `EMOTE` use `EquippedItem` rows through `PUT /me/identity/equip` (§5), including the offline path (docs/16 §8). The accessory keeps `PetInstance.accessoryItemId` and is online-only. There is no layer stack: the portrait paints the background, the pet (with its accessory and the trick animation), then the frame.

## 3. Cosmetic tokens and asset format

Cosmetic art is **code in the repo** (`libs/avatar-art`), drawn in the pet style (flat fills, outline `#2a2238`), pet-independent where it can be. An item references it with `Item.spriteAssetId`, one **token**:

| Token                                           | Slot              | Registry                                                                                       |
| ----------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| `habitat:<key>`                                 | BACKGROUND        | `HABITAT_KEYS` (18 sold plus `ember-valley`, never sold)                                       |
| `frame:<key>`                                   | FRAME             | `FRAME_KEYS`: leaves, waves, clouds, stars, pixels, circuit, laurel                            |
| `trick:<key>`                                   | EMOTE             | `TRICK_KEYS`: spin, wiggle, double-hop, flip, dance, sparkle (CSS only, `pet-animations.scss`) |
| `petacc:<key>`                                  | PET_ACCESSORY     | `PET_SHOP_ACCESSORY_KEYS` (12)                                                                 |
| `color:#hex`                                    | BACKGROUND, FRAME | a flat colour or ring, no art                                                                  |
| uploaded asset id or `http(s)://` / `/path` URL | BACKGROUND, FRAME | admin uploads                                                                                  |

`libs/domain/src/lib/cosmetics.ts` is the single registry. `parseCosmeticToken` reads a token; `isValidSpriteForSlot(spriteAssetId, slot)` is the one rule used by the API and the admin; a bad combination is 400 `item.sprite_slot_mismatch`. `part:` and `emoji:` (the avatar tokens) are removed and parse to nothing (fit no slot). Each habitat declares a **swatch colour** (`HABITAT_SWATCH`) used at badge size, where a scene is unreadable (§4).

SVG uploads are rejected (docs/14 §3 wins), so uploaded sprites are PNG or WebP (≤ 1 MB). `Item.spriteAssetId` that is an uploaded asset id must be a confirmed asset (400 `item.sprite_asset_unknown`). Every API response that carries a sprite also returns a resolved **`spriteUrl`** (`Asset.url`, the value itself for a URL reference, `null` for tokens or an unknown asset id): `GET /shop`, `GET /inventory`, `GET /me/identity`, `POST /shop/:id/purchase`, the admin `/items` endpoints, and the `frame` / `background` of league, friends and profile identities. Equipped and owned **uploaded** sprite URLs are cached in the persistent `codify-assets-v2` cache on sign-in (docs/16 §6); code-drawn art needs no cache.

## 4. Pet portrait component

`cdf-pet-portrait` (`libs/ui-ionic/src/lib/molecules/pet-portrait/`) wraps `cdf-pet` (`libs/avatar-art`). One component, three sizes:

| Variant | Size          | Draws                                                                                                                             |
| ------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `badge` | 24-48 px      | Head crop of the pet on a flat colour disc, frame ring. Static: no idle animation, no mood. A habitat shows as its swatch colour. |
| `card`  | 64-96 px      | Full pet on the background, frame. Idle animation.                                                                                |
| `scene` | 128 px and up | Full pet in the habitat scene, frame, mood, reactions.                                                                            |

- With no pet, or a pet key that has left the code catalog, it falls back to initials on the identity colour.
- On rows the portrait is decorative (`aria-hidden`, the name is next to it). On profile and Today it is labelled "{displayName}, with {nickname or species name}".
- **Reactions** (`PetReactionService`, subpath `@codify/ui-ionic/pet-reactions`; token `PET_REACTIONS` in `gamification-engine`): lesson and quiz completion play the species' own small cheer (`CHEER_MS`, 400-700 ms: the frog leaps, the owl ruffles, the robot blinks twice, the capybara just closes its eyes; monsters `hop`). The whole pet moves, so accessories stay on; only eyes, wings, tail and antenna move by themselves; a level-up plays the equipped trick (default spin). A cheer replays if it fired within 90 s before the portrait mounted or came back into view, so it still plays when the learner returns to Today. Only portraits marked as the user's **own** (Today, profile, shell) follow the app-wide reaction; other people's never react. All off under OS reduced motion and `html.cdf-reduced-motion`.
- Storybook (`pet-portrait.stories.ts`) shows each accessory on 10 species and 4 monster bodies at 3 stages, and each habitat and frame at 32, 96 and 160 px in light and dark.

## 5. Identity API and public shape

- `GET /me/identity` returns `{ displayName, pet, equipped: { FRAME?, BACKGROUND?, EMOTE? }, color, stale? }` (the owner's view: nickname kept, colour as stored, real material).
- `PUT /me/identity/equip` takes slots `FRAME`, `BACKGROUND`, `EMOTE` only and keeps `clientTimestamp` and the last-write-wins tombstones (`IdentitySlotTombstone`, `identity-lww.ts`); a lost offline write answers `stale: true`.
- `PUT /me/identity/color { color: key | null }`, online-only.

**Other people** are seen through one `PublicIdentity` (`toPublicIdentity()` in `pets/pet-views.ts`): `{ displayName, pet: { art, stage, names } | null, frame, background, color }` with the colour resolved. League members, friends and requests, and the public profile all carry it. `names` is the public name (`publicPetNames()` in `@codify/domain`): the bare species noun ("Owl", "Coruja") or a monster's invented name, never the entry name, which spells out colour, material, event, country or "Legendary". Only the staff Reports queue (`ownerView`) gets the full entry names; a string-scan test checks every catalog pet, flag on and off.

**Rarity is private.** The public shape has **no rarity, family, source, catalog key, XP, mood or nickname** (a unit test pins the key list). There is no rarity chip, glow, sorting or "Legendary" text on league, friends, public profile or the shell, and no Códex count on the public profile. Stage is not public status either: a baby is drawn as a baby. Rarity stays visible to the owner in `/pets` and to staff in admin.

**Known gap, decided (spec §13.1):** rare materials (gold, galaxy, holo, aura, crystal, wings, halo) are part of the art, so a legendary pet still looks special to others. We show the art as it is. The legal fallback is built: the config flag **`identity.publicBaseMaterial`** (gamification config, default off; admin Gamification config) makes `toPublicIdentity()` return the base material with no rare part and no aura, so public portraits lose the rare look without a release. The owner's own screens and `GET /pets` never read the flag. The legal packet covers this (runbooks/release-checklist.md §8).

**Identity collisions.** 80 commons mean many identical pets at 32 px, so we make **rows** distinguishable, not portraits unique: pet by colour or habitat swatch by frame by name. The name is always on the row, and the 12 palette colours are checked for contrast against the outline and against each other (`libs/ui-core/src/lib/color/contrast.ts`).

**Provider photo.** The auth provider's photo is no longer shown, read or cached (data minimisation); the identity bundle and the shell never request it (docs/14, docs/16).

## 6. Item taxonomy

`ItemCategory` is a catalog grouping. The seeded categories are `habitats`, `frames`, `pet-accessories`, `tricks` and `streak-rewards`. Each item belongs to one category and one slot.

`ItemRarity` of the 48 sold items (as built in `tools/scripts/shop-catalog.json`; rarity is a label, price is set per item):
| Rarity | Items | Price band (coins) |
|---|---|---|
| `COMMON` | 6 | 200-250 |
| `UNCOMMON` | 29 | 150-500 |
| `RARE` | 8 | 600-900 |
| `EPIC` | 3 | 1000-1500 |
| `LEGENDARY` | 2 | 2000-5000 |

Item rarity is a shop treatment (glow is a filter, never baked into the art) and is separate from **pet** rarity, which is private (§5). Prices are tunable in admin; shop balance is reviewed weekly (see [07-gamification.md §13](./07-gamification.md)). There are no chests: coins buy named items at fixed prices, and anything chance-based is never bought with coins.

### Premium-only items

- Flagged via `Item.isPremiumOnly`. Cannot be purchased without an active subscription, even with sufficient coins. They still cost coins; premium's advantage stays the coin multiplier.
- **10 of the 48** sold items are premium-only (about 20%): 4 habitats, 2 drawn frames, 2 accessories, 2 tricks. **No seasonal habitat is premium-only**, so every learner can earn the items tied to the global events.
- A locked card says "Premium" and nothing more: no upsell timer, no discount copy.

### Limited and seasonal drops

- `isLimitedDrop = true` with a `dropStartsAt` / `dropEndsAt` window (`founding-frame` is the one stored-window limited item).
- **Seasonal habitats.** Six habitats (`pumpkin-patch`, `snowy-village`, `fireworks`, `carnival`, `code-fest`, `spring-meadow`) carry `Item.seasonEventKey`, a `PetEvent.key` (`bruxa`, `gorro`, `cartola`, `carnaval`, `fone`, `folhas`; no FK). Their sale window is the event's **yearly occurrence**, computed by `effectiveDropWindow` (`apps/api/src/app/items/effective-drop-window.ts`) from `eventWindowAt` / `nextEventWindow`; stored dates are never consulted. A missing or inactive event means never shown, sold or announced. They come back every year, and the card says so. Movable holidays (carnaval) follow the admin-edited event window (§10).
- **No countdown anywhere.** The shop shows a plain date ("Available until 31 Oct. Returns next year.": `student.shop.availableUntil` / `returnsYearly`), never an "ends in" timer. The rule covers the whole app: the league reset shows a plain weekday ("New week starts Sunday" in Brazil, the weekday of the reset in the device's timezone) and the surprise-boost chip says "Boost active" with no ticking time (the boost still expires server-side). Timers sell through urgency, not through wanting the item, and regulators treat that pressure on minors as a dark pattern.
- **`ITEM_DROP` push** announces a **start** only (once per occurrence), never an ending; per-kind opt-out (docs/10 §3).

### Required level

- `Item.requiredLevel` is visible to all users and shows a lock until reached: entry items at level 1, most at 3, the top habitats and tricks at 8, `frame-legendary` at 30.

## 7. Shop UX

See [05-student-app.md §3 → Shop](./05-student-app.md). Highlights:

- **Limited section** near the top with the plain available-until date (no countdown, §6).
- Filter chips by **slot** (all, accessories, habitats, frames, tricks), **category**, **rarity**, **can afford**, **premium-only** and **limited only**; `?slot=` preselects a slot.
- **Affordability** badge: green check if the user has the coins, premium star if the user lacks a subscription.
- **Try on** before buying: the detail sheet draws the item over the user's **own portrait** without committing. An accessory card says "Fits N of your 200 possible pets"; if the active pet can't wear it (it has a built-in accessory) the buy sheet says so before the purchase.
- Purchase is `POST /shop/:id/purchase` (`ITEM_PURCHASE`, idempotent). Nothing in the shop is chance-based.
- **Within reach**: on the unfiltered shop, the three cheapest items the learner could buy with enough coins come first, above the limited section.
- **Savings goal**: "Save for this" in the detail sheet, when coins are all that is missing (`PUT /shop/goal { itemId }`, `DELETE /shop/goal/:itemId`, `User.savingsGoalItemId`). One goal; picking another replaces it, buying it clears it. `GET /gamification/summary` returns it as `savingsGoal`. It is checked on every read: retired, sale closed, premium lapsed, level too low or already owned → `savingsGoal: null` with its id in `savingsGoalGoneId`, and Today only offers to pick something new until the learner closes that. No notification, no countdown.
- Bundles and a full wishlist are later.

## 8. Inventory

- Grouped by slot, sorted by acquisition date desc; filter by rarity, search by name; equip and unequip per item.
- `cdf-inventory` (`libs/ui-ionic`) has a rarity filter, name search and (with `bulk`) a multi-select mode that equips one chosen item per slot.
- Frame, habitat and trick equips go through `PUT /me/identity/equip`; an accessory through `PUT /pets/:key/accessory` (§10).

## 9. The Look section (`/pets`)

There is no avatar editor and no Avatar tab: `/avatar` is gone and falls to the catch-all redirect to Today. The Look section of `/pets` is where the rest of its job lives: pickers for **frame, habitat, trick and identity colour** next to the pet's accessory picker, over a live preview of the user's own portrait, with a "Find more in the shop" link per slot. Equips are instant and work offline (queued as `identity_equip`); the colour and the accessory are online-only and say so. Pets themselves (collection, Códex, nests, mentor) are §10. With no pet the section reads "Adopt a pet to dress it up", and the colour picker still works.

## 10. Pets

Pets are collectibles, not shop items: a fixed **catalog of 200**
(`@codify/domain` `PET_CATALOG`, keys stable forever) adopted from **nests**.
The **active pet is the user's face** (§1): it is the portrait on every
identity surface. There is no human avatar. The old PET slot, emoji pets,
`User.petName`, `UserItem.nickname` and the starter kitten are gone.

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
  creates the `PetInstance` (nickname max 20 chars and through the name filter (§10 Nicknames); first pet becomes active)
  and resolves the nest. If everything available is owned, the nest does not open
  and nothing is spent (409 `pets.collection_complete`). Odds and pity in
  docs/07 §16.
- **Starter nest.** `POST /pets/starter-nest`: free, once per user
  (`starterNestUsed`), only after the first completed lesson, COMMON 75 /
  UNCOMMON 25, no RARE+, and it does **not** count toward pity. Today shows
  the `starter-nest-prompt` sheet and **auto-opens the starter nest** when it
  shows, once no celebration overlay is on screen (visiting Today sets `starterNestUsed`; the open nest also stays in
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
- **Growth (the mentor rule).** The pet that grows earns `pets.xpShare` (50 %)
  of the XP the user earns — every source (lessons, badges, leagues…) except
  staff `ADMIN_GRANT` XP; stages at `pets.stageXp` (teen 500, adult 2000).
  Adult is the last art stage. Reaching a stage has its own scene (docs/07
  §16). `pickGrowthTarget` (`@codify/domain`) decides who
  grows:
  1. The active pet, while it is below adult.
  2. Once the active pet is adult, the **mentored** pet: the user's choice
     (`User.mentoredPetId`, set by `PUT /pets/mentored { key | null }` or
     "Mentor this one" on a non-adult pet in `/pets`), else the non-adult pet
     with the most XP (ties: earliest adopted). With no choice the rule works
     with zero taps. A chosen pet that turns adult or is no longer owned clears the
     choice and the automatic pick applies; nothing asks the user to choose again.
  3. Every owned pet adult: the share is not applied and nothing is banked.

  Mentoring the **active** pet is allowed (it already gets the share, and the
  choice clears when it turns adult); only a pet that is already an adult, or not
  owned, is rejected (400 `pets.mentor_adult`, 404 `pets.not_owned` for a pet the user doesn't own). `GET /pets`
  returns `mentoredKey` and `growingKey`; `/pets` shows "Growing with {active pet
  nickname}" on the pet that receives the XP (no timers, no "XP wasted" copy).
  Choosing is optional and free and can change at any time (analytics
  `pet_mentor_set`). Staff grants never grow pets. There is no per-pet loyalty or
  "days together" counter: it would punish switching.

- **Mood (private).** `happy` (studied today) or `sleepy`. Pets never get sad,
  sick or die. Mood comes only from the owner's `GET /pets` and is never in a
  public payload (it would say whether someone studied today).
- **Switching** the active pet (`PUT /pets/:key/active`) is free, instant and
  unlimited, online-only. The face changes on every surface at the next fetch;
  frame, habitat, trick, colour and display name stay. Nobody is notified.
- **Accessories.** The 12 shop items of slot `PET_ACCESSORY` (category
  `pet-accessories`, 150-400 coins; `PET_SHOP_ACCESSORY_KEYS` in
  `@codify/domain`) are worn by a pet: `PUT /pets/:key/accessory { itemId | null }`.
  36 of the 200 pets (24 UNCOMMON and the 12 event pets) have a built-in
  accessory and cannot wear one (400 `pets.accessory_slot_taken`); the shop card
  says "Fits 164 of your 200 possible pets" (`SHOP_ACCESSORY_WEARERS`), and the buy sheet
  warns when the active pet can't wear it. The built-in accessories (`laranja`,
  `bandana`, `bruxa`, `gorro`, `fone`, `cartola`, `carnaval`) are never sold. One purchase may be worn by
  **several pets** at once (the limit is one accessory per pet). The
  accessory is **per pet**; frame, habitat, trick and identity colour are per
  account (§1). Wearing is online-only.
- **Student API** (all STUDENT): `GET /pets` (collection, wallet, active pet,
  mood, open nest, config), `GET /pets/catalog` (codex, silhouettes are a UI
  rule), `GET /pets/events`, `PUT /pets/:key/active`, `PUT /pets/:key/name`
  (blank clears; name filter, §10 Nicknames), `PUT /pets/mentored` (§10
  Growth), plus the nest and accessory routes above. The active pet comes back
  on `GET /me/identity` (§5) and its public form on league, friends and
  profile payloads. The Day-2 push (owner only) uses the
  active pet's nickname, else its species name, else "Your pet".
- **Student UI** (`/pets`, tabs Meus / Codex / Ninho, plus the Look section, §9):
  the Codex shows owned entries and silhouettes with a counter; the nest panel
  shows the candidates revealed and the odds table. The pet portrait (§4) is
  on Today (`scene` size, with mood and reactions), the profile, the shell badge,
  the league, friends and public profile. The pet hops when you return to
  Today after a lesson; the equipped trick plays on a level-up. Nests,
  adoption, naming, choosing the active pet, the mentor and the accessory are
  online-only (docs/16). Rarity, family and the Codex count are visible to the
  owner here and to staff in admin, never to other learners (§5). The launch
  batch has no "Novo" badge (all 200 share one `releasedAt`). Reduced motion
  turns every pet animation off.
- **Admin**: `Pets > Catalog` and `Pets > Events` pages (ADMIN only), and a Pets
  tab on the user detail with the portrait (with rarity), the wallet and the
  **Clear nickname** action (ADMIN and SUPPORT). `GET|PATCH
/admin/pets/catalog[/:key]`, `GET|PATCH /admin/pets/events[/:key]`, `GET
/admin/users/:id/pets`, `DELETE /admin/users/:id/pets/:key/name` (audited
  `user.pet_name_cleared`; the pet shows its species name again and the user gets
  a neutral inbox notice), `POST /admin/users/:id/pets/wallet` (invites/treats,
  capped, audited `user.pet_wallet_granted`, idempotent per `Idempotency-Key`).
  Overrides are validated: EVENT only for entries that have an `eventKey`, and
  never NEST for a LEGENDARY entry; an override that would make an entry
  unobtainable is rejected. `codexOrderOverride` is API-only (no UI).
- **Nicknames are moderated.** `checkName` (`libs/domain/src/lib/moderation/name-filter.ts`,
  shared by client and API) normalises (NFKC, strips zero-width and control
  characters, collapses whitespace), allows letters in any script, digits, space,
  hyphen, apostrophe and full stop (no emoji, `@`, `/`, URLs or run of 4+
  digits), caps at 20 and matches a versioned pt-BR and en-US blocklist after
  folding accents, repeated letters, look-alike letters and leetspeak, on whole
  tokens. A reject is 400 `pets.name_not_allowed`; the name is never silently
  changed. Enforced at `PUT /pets/:key/name` and at adoption. Nicknames show on the
  owner's screens, the public profile and the owner's Day-2 push, **never on
  league or friends rows**. Display names take the same filter where they are
  written. Reports and the staff queue: docs/14 §13.3.
- **Legal gate.** The nest is a chance mechanic shown to minors, and a
  chance-obtained pet is now the public face: legal review under ECA Digital
  (Lei 15.211/2025) and the international points is required before launch
  (runbooks/release-checklist.md §8).

## 11. Habitats, frames and tricks

- **Habitat** (`BACKGROUND`): a pet-independent SVG scene behind the pet, fitting all 200 pets at all 3 stages. 18 sold: `sky`, `jungle`, `reef`, `library`, `dev-desk`, `mountain-lake`, `arcade`, `rooftop`, `night-city`, `stage`, `castle`, `space` and the six seasonal ones (§6). 250-1500 coins; `night-city`, `stage`, `castle` and `space` are premium-only. The 19th, `ember-valley`, is the streak-100 reward and is never sold (docs/07 §15).
- **Frame** (`FRAME`): the ring or border around the portrait. 12 sold: five colour rings (`gold`, `wood`, `neon`, `legendary`, `founding`; `color:#hex`, no art) and seven drawn frames (`leaves`, `waves`, `clouds`, `stars`, `pixels`, `circuit`, `laurel`). 300-5000 coins; `circuit` and `laurel` are premium-only. `streak-30-flame-frame` is a streak reward, never sold.
- **Trick** (`EMOTE`): the move the pet plays on a level-up, instead of the default spin. CSS only, so it needs no per-pet art, and off under reduced motion. 6 sold, 300-800 coins; `dance` and `sparkle` are premium-only. It plays on the user's own portraits only.
- **Country rule.** Any country-themed cosmetic is something the country is proud of, never a flag scarf or a stereotype. The old `frame-green` ("Verde-Amarelo", a flag-colour frame) was dropped for the drawn leaves frame. Habitats are places, not countries.

## 12. Earning rules summary

| Action                  | Coins source                                       |
| ----------------------- | -------------------------------------------------- |
| Daily learning          | `LESSON_COMPLETE`, `EXERCISE_PASS`, `QUIZ_PERFECT` |
| Daily quests            | `DAILY_QUEST`                                      |
| Streak milestones       | `STREAK_MILESTONE`                                 |
| League promotion        | `WEEKLY_LEAGUE`                                    |
| Badges                  | `BADGE_UNLOCK`                                     |
| Promo codes (campaigns) | `PROMO_CODE`                                       |
| Manual admin grant      | `ADMIN_GRANT`                                      |
| Refund                  | `PURCHASE_REFUND`                                  |

(`CHEST_OPEN` exists as an enum value, but nothing grants it.)

Spending:
| Action | Source |
|---|---|
| Buy item | `ITEM_PURCHASE` (negative `delta`) |

`CHEST_PURCHASE` is only an enum value and stays unused. Nests, invites and treats are never priced in coins or money, and coins never buy anything chance-based. The sink is **finite**: 48 items, 28,650 coins to buy all (the avatar shop it replaced was 27,360). That is accepted for launch: heavy earners will eventually own everything, and new cosmetics ship with releases, about 6 at a time. A repeatable coin sink gets its own spec after launch, with fixed limits: no chance, no consumable a pet "needs" (no feeding), no expiry, nothing in the nest.

## 13. Anti-abuse

- Server is the only authority on coin balance — see [07-gamification.md §12](./07-gamification.md).
- Admin grants > 1000 coins require admin role and surface in audit prominently.
- Refund policy: if a real-money purchase is refunded, related `ITEM_PURCHASE` may be reverted (item removed) or kept (coins returned) per admin choice; both options audited.
- Public names are moderated and reportable (§10 Nicknames; docs/14 §13.3). Nothing is hidden automatically on a report count, so reports can't be used to gang up on someone.

## 14. Accessibility

- Every cosmetic item has a text name and description; portraits are labelled on profile and Today and decorative (`aria-hidden`) on rows where the name is beside them.
- The identity palette's 12 colours are contrast-checked in light and dark, and the picker shows colour names ("Red", "Teal"...), so colour is never the only cue.
- Reduced motion (OS setting and `html.cdf-reduced-motion`) turns off the idle animation, hops, tricks and every pet animation; equipping still works as a snap.
- Sound preferences and light and dark themes apply to everything here.

## 15. Asset production pipeline

- Cosmetic art is drawn as code in `libs/avatar-art` (`habitats/`, `frames/`, `accessories.ts`, `pet-animations.scss`): a habitat or frame is one SVG, a trick is CSS, an accessory is one draw function placed by the body's head line and checked in Storybook on 10 species and 4 monster bodies at 3 stages (not 42 drawings).
- A new cosmetic adds its key to the registry in `libs/domain/src/lib/cosmetics.ts`, its art, and an item (admin Shop > Items, with a cosmetic key picker per slot, or the seed `tools/scripts/seed-shop.mjs` from `shop-catalog.json`; the seed is idempotent and skips slugs that exist).
- Admin can also upload a PNG or WebP sprite for a BACKGROUND or FRAME item: the API rejects SVG, checks the sniffed type and size, and records width and height without enforcing a canvas size.
- Admin previews an item on a sample pet (`DEFAULT_SCENE_PET`) with a species and stage picker (`ItemSpritePreview`).
- Translations are added per locale; "go live" is `dropStartsAt` (or the event window for a seasonal habitat).
- `libs/avatar-art` keeps its name for now; the rename to `pet-art` is a mechanical follow-up.

## 16. Launch catalog

The shop launches with all **48** sold items (`tools/scripts/shop-catalog.json`); there is no smaller launch set:

| Slot            | Items | Price band |
| --------------- | ----- | ---------- |
| Habitats        | 18    | 250-1500   |
| Frames          | 12    | 300-5000   |
| Pet accessories | 12    | 150-400    |
| Tricks          | 6     | 300-800    |

Total 28,650 coins; 10 premium-only, none seasonal. Never sold: the streak rewards `streak-30-flame-frame` and `streak-100-ember-habitat` (category `streak-rewards`, granted as `UserItem` source `PROMO`, seeded inactive by migration) and the 200-pet catalog, which is adopted from nests (§10). `founding-frame` stays a limited drop.

## 17. Out of scope (initial)

- A human avatar or any human self-representation. If research shows it hurts belonging, the answer is a character drawn in the pet style, not a return to the old head.
- Pet evolution beyond the three growth stages; a second accessory zone; pet trading or stats.
- Uploaded profile photos.
- Recolorable asset variants.
- Wishlist and bundles.
- Trading or gifting items between users.
