# Pets-only identity — design

Status: draft for approval, product questions decided (§13) · 2026-12-02 · Owner: product (David) · Follows `2026-12-01-avatar-and-pets-design.md` and supersedes its §5 (Avatar 2.0), the avatar half of §6 and the avatar rows of §8

## 1. Why

Avatar 2.0 and Pets 2.0 both shipped on master. Seen side by side, they don't belong together:

- **Two art styles.** The DiceBear Adventurer bust and the outlined Kenney-style pets were matched on outline width, but they still read as two products. The pets look much better.
- **The pets carry the behaviour loop.** Mood (happy if you studied today, otherwise sleepy), growth from XP, the Códex, events and naming are all tied to studying. The avatar is tied only to spending coins.
- **No real users.** Dev data may be lost, so there is no backward compatibility and no data migration. Destructive Prisma migrations are fine.

**Decision:** remove the human avatar: the bust, the dressing room and the 48 avatar part items. The **active pet becomes the user's visual identity** everywhere.

## 2. Goals, non-goals, anti-goals

**Goals**
- One identity carrier in one art style: the active pet's portrait, a frame, a background and the display name.
- A coin sink at least as deep as the one removed, built from art that fits all 200 pets at every stage.
- Switching the active pet is free and never feels like a loss, so collecting stays the point.
- Public pet nicknames and display names are moderated, and any learner can report one (§8).
- Everything avatar-specific is deleted, not left dormant.

**Non-goals (this round)**
- New pets, new species or changes to nest odds, pity, invites and treats (docs/07 §16 stays as built).
- A second accessory zone per pet, pet trading, pet stats.
- Uploaded profile photos, and the auth provider's photo (§5.5).
- A repeatable coin sink. It gets its own spec later (§6.5).
- Renaming `libs/avatar-art` (§9.3).

**Anti-goals: if any of these happens, the design failed**
- Nests, invites or treats priced in money or coins. Premium stays a coin multiplier.
- Anything chance-based bought with coins. Every coin purchase is a named item at a fixed price.
- Hidden odds, countdown timers, "expiring" pressure.
- Pets that get sad, sick or die; guilt copy ("misses you", "don't abandon").
- Streak freezes sold (docs/07-gamification.md:156).
- Rarity shown as public status.
- Country cosmetics that are stereotypes or flag-coloured scarves and frames. A country item is something the country is proud of.

## 3. Constraints

- **Minors 12+.** The nest still needs the ECA Digital (Lei 15.211/2025) legal review before launch. This spec widens what legal must look at: a chance-obtained pet is now the public face (§5.3).
- **Minor visibility rules stay as built** (`apps/api/src/app/users/minor-defaults.spec.ts`): a minor's public profile is hidden from non-friends, and league rows name every member. So league rows are where a minor's pet is seen by strangers.
- **Server-authoritative.** Identity, equips, nickname checks and growth are decided by the API.
- **Offline identity must keep rendering** (docs/16 §4, §6).
- **SVG uploads stay rejected** (docs/14 §3). New cosmetic art ships in the repo.
- Reduced motion, sound preferences, light and dark themes apply to everything new.
- **International regimes.** The catalog and events are international, so the design is held to the strictest of these, not only to Brazil. This summary comes from public sources and memory, not from counsel, and legal confirms each point (§12 phase 5).
  - **ECA Digital, art. 20** bans loot boxes ("caixas de recompensa") in games aimed at, or likely to be accessed by, minors. As we read the definition (art. 2), it turns on acquisition by payment. The nest is never priced in money or coins, which is the design's position for being outside the ban. Legal must confirm this against the law and its regulating decree.
  - **Belgium and the Netherlands.** The Belgian Gaming Commission's 2018 position treats paid loot boxes as gambling. The Dutch Council of State overturned the regulator's loot-box fine in 2022, but the regulator's concern stands. Both are about paid chance, so the same "never priced" rule is the answer.
  - **EU DSA, art. 28** and the Commission's 2025 guidelines on minors: no exploiting minors' commercial inexperience (loot boxes, some virtual currencies), safe defaults, and reporting tools a minor can use. This is why reporting ships at launch (§8).
  - **UK Children's Code:** data minimisation and no nudging against the child's interest. This backs dropping the provider photo (§5.5) and the countdown (§6.3).
  - **COPPA** covers US users under 13. The app's floor is 12, so a US launch needs verifiable parental consent for 12-year-olds or a floor of 13 there. This is outside this spec and goes in the legal packet.

## 4. Accepted trade-off and rejected alternative

**Accepted loss.** Removing the avatar removes human self-representation: skin tone, hair, glasses. For some teen learners, seeing someone who looks like them is what makes an account feel theirs, and a pet does not replace that. We accept this loss for one coherent art style and for focus on the loop that drives studying. If research with real users later shows it hurts retention or belonging, the answer is a human character drawn in the pet style, not a return to Adventurer.

| Option | Verdict |
|---|---|
| **Pets-only identity** | **Chosen.** |
| Keep the DiceBear head as a free, shopless profile picture next to the pet | Rejected. It keeps two styles on every identity surface and keeps the CC BY 4.0 credit duty and the `@dicebear/*` dependency, for a picture nobody can progress. |
| Keep Avatar 2.0 as is | Rejected: §1. |
| Redraw a human bust in the pet style now | Deferred: a full character system, and the 48 parts would need redrawing too. |

## 5. Public identity

### 5.1 What an identity is

An identity is four things: **pet portrait + frame + background + display name**.

- **Pet portrait:** the active pet's art at its current stage, wearing its accessory.
- **Frame:** the equipped `FRAME` item. None equipped means a plain ring in the primary colour.
- **Background:** the equipped `BACKGROUND` item (a habitat scene, §6.2). None equipped means the user's **identity colour**.
- **Identity colour:** one of 12 free palette colours, stored as `User.identityColor`. When unset it is derived from a hash of the user id, so two new users rarely start with the same colour.
- **Display name:** always shown beside the portrait on rows. The portrait never stands alone as the only identifier.

Frame, background, trick (§6.2) and identity colour are **account-level**: they stay when the active pet changes. The accessory is per pet, as built.

### 5.2 One component, three sizes

A new `cdf-pet-portrait` in `libs/ui-ionic/src/lib/molecules/pet-portrait/` replaces `cdf-avatar-renderer`. It wraps `cdf-pet` (`libs/avatar-art/src/lib/pet.component.ts`).

| Variant | Size | Draws |
|---|---|---|
| `badge` | 24–48 px | Head crop of the pet on a flat colour disc, frame ring. Static: no idle animation, no mood. |
| `card` | 64–96 px | Full pet on the background, frame. Idle animation. |
| `scene` | 128 px and up | Full pet in the habitat scene, frame, mood, reactions. |

- At `badge` size a habitat is drawn as its **swatch colour** (each habitat declares one), because a scene is unreadable at 32 px. A bought habitat therefore still shows in league rows.
- **Initials fallback.** With no active pet, the portrait draws the existing initials (`cdf-app-avatar`, `libs/ui-ionic/src/lib/atoms/app-avatar/`) on the identity colour, inside the frame. This covers users before their first lesson and users who never adopted from the starter nest. They can still choose a colour and a frame.
- A pet whose key has left the code catalog (`toPublicPet` returns null) also falls back to initials.
- Accessibility: on rows the portrait is decorative (`aria-hidden`), since the name is next to it. On profile and Today it is labelled "{displayName}, with {nickname or species name}".

### 5.3 Rarity is private

Chance-obtained status shown to minors raises the legal stakes, so rarity is the owner's business only.

- The public shape carries **no rarity, family, source, catalog key, XP or mood**. A unit test pins the key list.
- No rarity chip, rarity glow, rarity sorting or "Legendary" text on league, friends, public profile or the shell. The public profile shows no Códex count.
- Rarity stays visible to the owner in `/pets` (Meus, Códex, Ninho) and to staff in admin.
- **Known gap:** rare materials (gold, galaxy, holo, aura) are part of the art, so a legendary pet still looks special. **Decided: we show the art as it is** (§13.1). A face that looks different to others than to its owner is confusing, and a pet that others can see is what makes collecting social. The look is earned by studying, never bought. This goes in the legal review packet. The fallback is built in Phase 2, not left for later: the server config flag `identity.publicBaseMaterial` (default off) makes `toPublicIdentity()` return the base material, so public portraits lose the rare look without a release. The owner's own screens are not affected by the flag.
- **Mood is private too.** Public views never show happy or sleepy: it would tell others whether someone studied today. Mood comes only from `GET /pets` (`pets.service.ts:223-241`) and stays there.

### 5.4 Identity collisions

80 commons across all users means many identical pets at 32 px. We don't try to make portraits unique; we make **rows** distinguishable.

- The row is pet × colour or habitat swatch × frame × name. The default colour is hashed from the user id over 12 colours.
- The name is always on the row. The "me" row keeps its existing highlight in `cdf-leaderboard-table`.
- The 12 palette colours are checked for contrast against the `#2a2238` outline and against each other in light and dark themes (`libs/ui-core/src/lib/color/contrast.ts`).
- We don't add generated per-user marks (patterns, numbers). If testing shows rows are confusable, the next step is more palette colours.

### 5.5 Surfaces

| Surface | Today | After |
|---|---|---|
| Today hero (`apps/student/src/app/pages/today.page.html:21-28`) | Avatar with pet beside it, links to `/avatar` | `scene` portrait with mood and reactions, links to `/pets`. Key `student.today.editAvatar` is replaced. |
| Profile (`apps/student/src/app/pages/profile.page.ts:167-185`) | Avatar, nickname line | `card` portrait, nickname, "Change look" link to `/pets`. |
| Public profile (`apps/student/src/app/pages/user-profile.page.ts:81-93`) | Avatar, pet, nickname | `card` portrait, moderated nickname, species name. No rarity, no mood. A "Report" action in the overflow menu (§8). |
| League rows (`apps/student/src/app/pages/league.page.ts:209-241`) | Avatar at 32 px, else initials | `badge` portrait at 32 px. `hasAvatar` (`:80`) is removed. No nickname. "Report" on other members' rows (§8). |
| Friends and requests (`apps/student/src/app/pages/friends.page.ts:191`, `:241`) | Initials only | `badge` portrait. The `Friend` and `FriendRequest` payloads gain `identity`. No nickname. "Report" on each row (§8). |
| Shell header (`apps/student/src/app/pages/shell.page.ts:174`) | Initials or the auth provider photo (`avatarUrl`) | `badge` portrait from the offline bundle. The provider photo is no longer shown, read or cached (§13.6): `avatarUrl` leaves the `shell.page.ts:549-552` fallback and the identity bundle (§10). The `avatar` nav entry (`:105-106`) is removed. |
| Shop preview (`apps/student/src/app/pages/shop.page.ts:313`) | Try-on over the avatar | Try-on over the user's own portrait. Links to `/avatar` (`:128`, `:692`) go to `/pets`. |
| Spot illustrations | Active pet, else capybara | Unchanged. |
| Day-2 push (`apps/api/src/app/items/day2-pet-push.service.ts`) | "[pet] is waiting!" | Unchanged. It goes only to the owner. |
| Admin user detail (`apps/admin/src/app/pages/user-detail.page.ts:139`) | Staff-style initials | Initials stay in the header and the users list. The existing Pets tab (`user-pets-tab.component.ts`) shows the portrait, with rarity, and the clear-nickname action (§8). |
| Admin item preview (`libs/ui-bootstrap/src/lib/organisms/item-sprite-preview/`) | Item over a sample avatar | Item over a sample pet (`DEFAULT_SCENE_PET`), with a species and stage picker. |
| Admin shell and staff profile (`cdf-avatar`, ui-bootstrap) | Initials | Unchanged. Staff have no pet. |

## 6. Coin sink first

### 6.1 What we lose

Verified in `tools/scripts/seed-shop.mjs`:

| | Items | Coins to buy all |
|---|---|---|
| Avatar parts (removed) | 48, priced 60–1500 | 16,710 |
| Pet accessories (kept) | 4 at 150 | 600 |
| Colour frames (kept, see below) | 6 | 10,050 |

`ITEM_PURCHASE` is the only implemented coin spend (`apps/api/src/app/items/items.service.ts:365`). `CHEST_PURCHASE` is only an enum value and stays unused. Without replacements, everything left to buy is 10 items. **The new catalog ships and is purchasable before any avatar item is deleted** (§12 phase 1).

The seed marks **10** parts premium-only (`PREMIUM`, `seed-shop.mjs:551-562`), not 8. The replacement count is 10 (§13.4).

### 6.2 The new catalog

48 sold items, totalling about 28,000 coins, so the sink is no shallower than today (27,360). Every item is a named thing at a fixed price. **All 48 ship at launch; there is no smaller launch set** (§13.5). The art is drawn as code in the repo by the implementer, in the pet style, and product signs off the Storybook matrix (§12 phase 1).

| Slot | Sold items | What it is | Art cost | Price band |
|---|---|---|---|---|
| `BACKGROUND` "Habitats" | 18 | A scene behind the pet: jungle clearing, reef, night rooftop, dev desk, library, castle, arcade, stage, space. | **One SVG per habitat**, pet-independent. 5 are ported from the avatar backgrounds (`background.sky`, `.castle`, `.night-city`, `.arcade`, `.stage` in `libs/avatar-art/src/lib/avatar/parts/`). 13 new. | 250–1500 |
| `FRAME` | 12 | The ring or border around the portrait. | 5 existing colour rings (`color:#hex`, no art). 7 drawn frames: leaves, waves, stars, pixels, circuit, laurel, clouds. One SVG each, pet-independent. | 300–5000 |
| `PET_ACCESSORY` | 12 | Worn on the head or neck. | 4 existing. **8 new**, each one draw function in `libs/avatar-art/src/lib/accessories.ts`, placed by the body's `top` head line. Each needs a visual check on 10 species + 4 monster bodies × 3 stages (42 cells), not 42 drawings. | 150–400 |
| `EMOTE` "Tricks" | 6 | The move the pet plays when it celebrates and when tapped: spin, wiggle, double hop, flip, dance, sparkle. | **CSS only**, in `libs/avatar-art/src/lib/pet-animations.scss`. No per-pet art. Off under reduced motion. | 300–800 |

Rules:

- **Habitats, frames and tricks fit all 200 pets at all 3 stages by construction.** That is why they carry 36 of the 48 items.
- **Accessories stay modest**, because 36 of 200 pets have a built-in accessory and can't wear a shop one: 24 UNCOMMON and all 12 event pets (`apps/api/src/app/pets/pets.service.ts:193-198`). That rule stays, since the built-in item is what makes those entries distinct. One purchase remains wearable by every pet that can wear it.
  - The shop card says "Fits 164 of your 200 possible pets". If the active pet can't wear it, the buy sheet says so before the purchase.
  - The built-in keys (`laranja`, `bandana`, `bruxa`, `gorro`, `fone`, `cartola`, `carnaval`) are never sold.
- **`EMOTE` gets its first real use.** No EMOTE item is seeded today. The `emoji:` sprite token is removed.
- **Sprite tokens:** `habitat:<key>`, `frame:<key>`, `trick:<key>`, `petacc:<key>` and `color:#hex` (BACKGROUND and FRAME). `part:<key>` is removed. Keys live in one registry in `libs/domain` (§9.3), shared by API validation and the clients, as `AVATAR_PARTS` is today.
- **Equip model.** Frame, habitat and trick use the existing `EquippedItem` rows and the existing offline equip path. The accessory keeps `PetInstance.accessoryItemId` and stays online-only.
- **Country rule.** Any country-themed cosmetic is an item the country is proud of. `frame-green` ("Verde-Amarelo", category `brazilian-flair`, `#009c3b`) is a flag-colour frame, so it is dropped from the seed and replaced by the drawn leaves frame (§13.10). It is not kept as a plain green ring. Habitats are places, not countries; if one is ever country-themed it follows the same rule.
- **Categories:** `habitats`, `frames`, `pet-accessories`, `tricks`, `streak-rewards`. The six avatar collections and the legacy `scifi`, `brazilian-flair` and `founding` categories go.

### 6.3 Premium share, level gates, limited drops

- **Premium-only: 10 of 48** (about 20%, the docs/08 §6 ratio), replacing the 10 lost: 4 habitats, 2 drawn frames, 2 accessories, 2 tricks. They still cost coins. Premium's advantage stays the coin multiplier. **No seasonal habitat is premium-only**, so every learner can earn the items tied to the global events. A locked card says "Premium" and nothing more: no upsell timer, no discount copy.
- **Level gates** keep `Item.requiredLevel`: entry items at level 1, most at 3, the top habitats and tricks at 8, `frame-legendary` at 30 as today.
- **Limited drops.** Six of the habitats are seasonal and follow the six global pet event windows. `founding-frame` stays limited.
  - They come back every year, and the card says so.
  - **The shop countdown is removed. The no-countdown rule covers the whole shop, not only pets** (§13.8). The limited strip shows a live "ends in" timer today (`apps/student/src/app/pages/shop.page.ts:254-256`, `student.shop.endsIn`, `pages/shared/countdown.ts`). It becomes a plain date ("Available until 31 Oct. Returns next year.").
  - The `ITEM_DROP` push (docs/10 §3) announces a start only, never an ending.

### 6.4 Streak-100 reward

`streak-100-blaze-hat` is an avatar HAT (`apps/api/src/app/gamification/gamification.service.ts:47-50`, part `hat.blaze`). It is replaced by **`streak-100-ember-habitat`** ("Ember valley"), a habitat that reuses the flame motif from `libs/avatar-art/src/lib/avatar/parts/rewards.ts`.

- A habitat, not an accessory, because 36 pets can't wear accessories and a milestone reward must work for everyone.
- Same mechanics as today: seeded inactive, never sold, granted as `UserItem` source `PROMO`. `streak-30-flame-frame` is unchanged. Day 100 still also grants a treat.

### 6.5 What we don't add

- No repeatable coin spend, no consumables and no "feeding". Feeding implies a pet that needs it.
- No coin price on anything in the nest.
- The catalog is finite, so heavy earners will run out of things to buy. **We accept that for launch** and watch earn versus spend (docs/07 §13). New cosmetics ship with releases, about 6 at a time (§11).
- **A repeatable sink gets its own spec after launch** (§13.9), started when the earn-versus-spend report shows learners who own the whole catalog. Its limits are fixed now: no chance, no consumable a pet "needs", no expiry, nothing in the nest. Coins that buy nothing stop working as a reward, so this is a commitment, not a maybe.

## 7. Pet as face: switching and growth

- **Switching is free, instant and unlimited**, online-only as today (`PUT /pets/:key/active`). The face changes on every surface at the next fetch. Frame, habitat, trick, colour and name stay, which keeps the user recognisable.
- No notification is sent to anyone when a face changes.
- **Growth stays per pet** (`PetInstance.xp`). Stages are baby, teen and adult at 0, 500 and 2000 pet XP (`pets.stageXp`). The share is `pets.xpShare` (0.5).
- **Stage is not public status.** No stage label on public surfaces. A baby is drawn as a baby, and that is all.

**Problem.** Today only the active pet grows, and adult is the last stage. So a user with an adult face must put a baby on their profile to grow it, and an adult pet turns XP into nothing. Both discourage collecting.

**Decision: the mentor rule.** It replaces the block at `gamification.service.ts:509-524`.

1. If the active pet is below adult, it gets the whole share, as today.
2. If the active pet is adult, the share goes to the pet it mentors. **The user can choose that pet** (§13.3): `User.mentoredPetId`, set from `/pets` with "Mentor this one" on any non-adult pet they own.
   - With no choice made, the pick is automatic: the user's **non-adult pet with the most XP** (ties: earliest adopted). So the rule works with zero taps.
   - When the chosen pet becomes adult, or is no longer owned, the choice is cleared and the automatic pick applies. Nothing prompts the user to choose again.
3. If every owned pet is adult, the share is not applied. Nothing is banked.

- The user keeps their favourite as the face and the collection still grows. Every adoption adds something to raise, so collecting is rewarded.
- `/pets` shows it plainly on the pet that is receiving XP: "Growing with {active pet nickname}". No timers, no "XP wasted" copy.
- Choosing is optional, online-only and free, and can be changed at any time: `PUT /pets/mentored` with a pet key or null. Analytics: `pet_mentor_set`.
- `PET_EXCLUDED_XP_SOURCES` is unchanged: staff grants don't grow pets.

**Growth cap.** Adult stays the last art stage: a fourth stage would need new proportions checked for 200 entries. Beyond adult, the mentor rule is the answer to "what does XP do now". We add no per-pet loyalty or "days together" counter, because it would punish switching.

## 8. Nickname moderation

Nicknames are public on the public profile and unfiltered: `cleanPetName` only trims (`apps/api/src/app/pets/pet-views.ts:78-85`). That is already a gap on master.

- **Where nicknames show:** the owner's own screens, the public profile and the owner's Day-2 push. **Never on league or friends rows**, which keeps free text off the surfaces strangers see most.
- **Filter:** a pure function in `libs/domain/src/lib/moderation/name-filter.ts`, used by the client for instant feedback and by the API as the authority.
  - Normalise: NFKC, strip zero-width and control characters, collapse whitespace. Max length drops from 30 to **20**.
  - Allowed: letters in any script, digits, space, hyphen, apostrophe, full stop. No emoji, `@`, `/` or URLs. No run of 4 or more digits (phone numbers, ages, years of birth).
  - Blocklist: pt-BR and en-US profanity, slurs, sexual and self-harm terms, matched after folding accents, repeated letters and common leetspeak. The list is a versioned file in the repo.
- **On reject:** `400 pets.name_not_allowed`. The name is never silently changed. Copy is neutral: "Pick another name."
- **Enforced at** `PUT /pets/:key/name` and at adoption (`AdoptPetDto.nickname`, `apps/api/src/app/pets/pets.dto.ts`).
- **Display names** are public on every row and take the same filter where they are written (`displayName` in `apps/api/src/app/users/users.dto.ts:70`).
- **Staff:** a "Clear nickname" action on the admin Pets tab: `DELETE /admin/users/:id/pets/:key/name`, audited as `user.pet_name_cleared`. The pet shows its species name again. The student gets a neutral inbox notice.
- **Account purge** (`apps/api/src/app/account/account-purge.service.ts`) also nulls pet nicknames. It doesn't today.
- A filter is not full moderation, so **a report flow ships at launch** (§13.2).
  - **Where:** a "Report" action in the overflow menu of the public profile and of other people's league, friends and request rows. League rows matter most: a minor's profile is hidden from strangers, but their display name is on the row.
  - **What:** `POST /users/:id/report` with a fixed reason: `DISPLAY_NAME`, `PET_NICKNAME` or `OTHER`. No free text, so we collect nothing extra from minors. The API stores a snapshot of the reported name and nickname.
  - **Limits:** one open report per reporter, target and reason (a repeat is a no-op), and a per-user rate limit. Nothing is hidden automatically on a report count, so reports can't be used to gang up on someone.
  - **Feedback:** the reporter sees a neutral confirmation ("Thanks. Our team will take a look.") and an inbox notice when the report is closed. The reported user is never told who reported.
  - **Staff:** a Reports queue in admin, with "Clear nickname", "Reset display name" and "Dismiss". Each action is audited (`user.report_resolved`).
  - **Data:** a new `UserReport` model (§9.2). Reports made by a user are in their LGPD export. The purge deletes reports made by or about the user.

## 9. Removal inventory

Grep for `avatar` currently hits 218 files. Anything matching afterwards must be a pet, an initials component or a doc history note.

### 9.1 API

| Remove or change | Where |
|---|---|
| `PUT /avatar/config`, `POST /avatar/random` and their DTOs (`SaveAvatarConfigDto`, `RandomizeAvatarDto`) | `apps/api/src/app/items/items.controller.ts:103-145`, `items.dto.ts` |
| `saveConfig`, `randomize`, the config half of `getAvatar` | `apps/api/src/app/items/items.service.ts:492-815` |
| **`GET /avatar` becomes `GET /me/identity`** | Returns `{ displayName, pet, equipped: { FRAME, BACKGROUND, EMOTE }, color, stale? }`. |
| **`PUT /avatar/equip` becomes `PUT /me/identity/equip`** | Slots `FRAME`, `BACKGROUND`, `EMOTE` only. Keeps `clientTimestamp` and the tombstones. |
| New `PUT /me/identity/color` | Palette key or null. Online-only. |
| `avatar-lww.ts` | Renamed `identity-lww.ts`. It still guards offline equips. |
| `AvatarResponse` on league members and public profiles | `apps/api/src/app/leagues/leagues.service.ts:49-50`, `:150`, `:212-217`; `profile.service.ts:28`, `:77`, `:168-173`. Both use one `toPublicIdentity()` next to `toPublicPet` in `pets/pet-views.ts`. |
| Friends payloads gain `identity` | `GET /friends`, `GET /friends/requests` (`leagues.controller.ts:114`, `:130`) |
| `normalizeAvatarConfig` imports | `leagues.service.ts:19`, `profile.service.ts:5`, `items.service.ts:20-22` |
| `STREAK_MILESTONE_ITEMS[100]` | `gamification.service.ts:49` (§6.4) |
| New `PUT /pets/mentored` | Pet key or null. Online-only (§7). |
| New `POST /users/:id/report`, the admin Reports queue routes and `PUT /admin/users/:id/display-name/reset` | §8. The reset route is added only if admin has no equivalent today. |
| New config flag `identity.publicBaseMaterial` | Default off. Read by `toPublicIdentity()` (§5.3). |
| `avatarConfig` in the LGPD export and the purge | `account-export.service.ts:63` (export `identityColor` and equips instead), `account-purge.service.ts:169` |
| Specs | `items/avatar-social.spec.ts`, `items/avatar-tombstone.spec.ts`, `items/avatar-lww.spec.ts`, `leagues/avatar-seed.spec.ts` are rewritten for identity or deleted |
| Flag description | `flags/feature-flag.service.ts:42` ("Avatar shop") |

`GET /shop`, `POST /shop/:id/purchase`, `GET /inventory`, the admin item routes and every `/pets` route keep their paths.

### 9.2 Schema (one destructive migration)

- `User`: drop `avatarConfig` and `avatarUpdatedAt`. Add `identityColor String?` and `mentoredPetId String?` (set null when the pet is deleted).
- New `UserReport`: reporter, target, reason, name and nickname snapshot, status, resolver, timestamps. Unique on reporter, target and reason while open.
- `ItemSlot`: remove `TOP`, `HAT`, `HAIR`, `GLASSES`, `ACCESSORY`, `HELD`, `BACK`. Left: `PET_ACCESSORY`, `BACKGROUND`, `FRAME`, `EMOTE`. Postgres can't drop enum values, so the migration deletes the affected `Item`, `UserItem`, `EquippedItem` and tombstone rows, then recreates the type.
- Delete the 48 part items, `streak-100-blaze-hat`, `frame-green` and the unused categories. Insert `streak-100-ember-habitat`.
- Rename `AvatarSlotTombstone` to `IdentitySlotTombstone`.
- Drop `UserItem.nickname` (dead since Pets 2.0; docs/08 marks the drop as deferred).
- `CoinSource` and `ItemAcquisitionSource` are unchanged.
- Fix the schema comments that point at `08-avatar-and-shop.md` (`prisma/schema.prisma:94`, `:698`, `:761`).
- After migrating: `prisma generate` and restart the API.

### 9.3 Libraries

| Lib | Remove or change |
|---|---|
| `libs/avatar-art` | Delete `src/lib/avatar/**` (render-avatar, bust, anchors, parts registry, parts, part thumbnail) and its exports in `src/index.ts`. Keep `safe-image-url.ts`, moved up one level. Port the 5 backgrounds to a new `src/lib/habitats/`. Add `frames/`. Drop `@dicebear/core` and `@dicebear/adventurer` (`libs/avatar-art/package.json:28-29`, root `package.json:115-116`) and the `@dicebear` entries in five `jest.config.cts` files. The lib keeps its name this round; the rename to `pet-art` is a mechanical follow-up (§13.7). |
| `libs/ui-core` | Delete `src/lib/avatar/**` (AvatarConfig v2, allow-lists, normalise, validate, random) and its export. |
| `libs/domain` | `avatar-parts.ts` becomes `cosmetics.ts`: habitat, frame, trick and pet accessory keys plus `isValidSpriteForSlot`. `AVATAR_PARTS` and `partKeyOf` go. `items.ts` `ItemSlot` shrinks. Delete `tools/scripts/avatar-part-keys.json`. |
| `libs/ui-ionic` | Delete `molecules/avatar-renderer/` (after §10), `molecules/avatar-option-grid/`, `organisms/avatar-builder/`, `avatar/avatar-anchors.stories.ts`, `pets/avatar-collections.stories.ts`, and the `./avatar-renderer` and `./avatar-reactions` subpath exports (`package.json:19-35`). `AvatarWithFrame` is replaced by the portrait. `AppAvatar` stays as the initials fallback. Update `organisms/inventory`, `organisms/shop-grid` and `organisms/leaderboard-table`. |
| `libs/ui-bootstrap` | `organisms/item-sprite-preview` renders a pet. `atoms/avatar` (staff initials) stays. |
| `libs/api-client` | Avatar methods and types leave `items.client.ts:77-220` for a new `identity.client.ts`. `leagues.client.ts:22-23`, `:94-106` use `PublicIdentity`. |
| `libs/gamification-engine` | `avatar-reactions.ts` is renamed (§10). |
| `libs/i18n` (en-US and pt-BR) | Remove `student.avatar.*`, `student.today.editAvatar`, `studentPlatform.nav.avatar`, the `avatarConfig` and `avatarNewer` sync strings, `student.shop.endsIn`, the admin avatar strings and `ui.avatar.*`. Add the portrait, habitat, frame, trick, moderation, report and mentor strings. |

### 9.4 Student and admin apps

- Delete `apps/student/src/app/pages/avatar.page.ts` and its spec, the `avatar` route (`app.routes.ts:142-144`) and the nav entry.
- `pages/shared/avatar.ts`: keep `toUiItem` in a shop helper. Delete the rest.
- `/pets` gains a "Look" section: frame, habitat, trick and colour pickers next to the existing accessory picker. This is where the dressing room's remaining job goes.
- **Onboarding (Today flow, the only flow).** No step creates an avatar. The first reward stays the starter nest. The Today hero and the profile link to `/pets`. Before the first lesson the hero shows the initials portrait.
- Offline: remove `QueuedAvatarConfig`, `queueAvatarConfig` and the `avatar_config_update` replay (`offline/event-queue.ts:81-83`, `offline-sync.service.ts:581-590`, `:970-976`).
- Analytics: remove `avatar_randomize` (`avatar.page.ts:616`, `:640`; docs/10 §14). `item_equip` stays. Add `identity_color_set`, `pet_mentor_set` and `user_report_sent` (reason only, no target id).
- Provider photo: remove `avatarUrl` from the shell (`shell.page.ts:549-552`), the identity bundle (`offline/identity-store.ts:64`, `identity-cache.service.ts:81`, `:155`, `:229-247`) and the auth user type if nothing else reads it.
- Admin: a Reports queue page, linked from the user detail Pets tab.
- **Credits** (`profile.page.ts:346-376`): remove the Adventurer CC BY line, its licence link and the DiceBear line (`student.profile.credits.adventurer*`, `.dicebear`). Kenney and fonts stay.
- Admin `items.page.ts:39-143`: the part pickers become cosmetic key pickers per slot.
- `tools/scripts/seed-shop.mjs` is rewritten for §6.2. Update the probes that touch the avatar (`tools/scripts/probes/phase-5a-api-roundtrip.mjs`, `phase-10`, `-11`, `-12-browser.mjs`), `BROWSER-TESTS.md` and `README.md`.

## 10. Re-homed pieces

**Reactions.** Today the pet is drawn inside `cdf-avatar-renderer` and hops when the avatar cheers (`libs/ui-ionic/src/lib/molecules/avatar-renderer/avatar-renderer.ts:172`, `:348-354`). These move; they are not deleted.

| Today | After |
|---|---|
| `AvatarReactionService` (`avatar-reaction.service.ts`), subpath `@codify/ui-ionic/avatar-reactions` | `PetReactionService` in `molecules/pet-portrait/`, subpath `@codify/ui-ionic/pet-reactions`. Still import-free, so the root config can provide it. |
| `AVATAR_REACTIONS` token (`libs/gamification-engine/src/lib/avatar-reactions.ts`) | `PET_REACTIONS`, same one-method interface (`cheer()`). |
| Binding in `apps/student/src/app/app.config.ts:102-104` | Rebound to the new names. |
| `RewardOrchestrator` calls `cheer()` (`reward-orchestrator.service.ts:146`, `:306`) | Unchanged apart from the token name. |
| `cheer` maps to the pet's `hop` (`PET_HOP_MS`, 400 ms) | Lesson and quiz completion: `hop`. Level-up: the equipped trick, default spin. |
| `wave` | Dropped. Nothing calls it. |
| Cheer replay within 4 s of mounting (`AVATAR_CHEER_REPLAY_MS`) | Kept, so the hop still plays when the learner returns to Today after a lesson. |
| Every mounted renderer follows the app-wide reaction | Only portraits marked as the user's own follow it (Today, profile, shell). Other people's portraits in league and friends rows never hop. |

All of it stays off under reduced motion.

**Offline.**
- The active pet already lives in the identity bundle (`CachedActivePet` in `apps/student/src/app/offline/identity-store.ts`; `apps/student/src/app/pets/active-pet.service.ts`). That stays, including the mood day rule (`moodDate`).
- `IdentityCacheService.prime()` (`identity-cache.service.ts:66`) reads `GET /me/identity` instead of `GET /avatar`. The bundle swaps "avatar config + equipped" for `{ equipped, color }` and drops `avatarUrl`.
- **The offline rule gets easier.** Pet, habitat and frame art is code, so there is nothing to prefetch for the portrait. The persistent asset cache and `NativeSpriteStore` remain for uploaded item sprites only.
- The `avatar_equip` queue event becomes `identity_equip` with the same last-write-wins and tombstone rules (docs/16 §8). Colour, pet, name, accessory and mentor changes stay online-only, and so does sending a report.
- An IndexedDB version bump (`offline/db.ts`) drops old bundles and old queued avatar events.
- With no cached pet, the shell draws the initials portrait offline.

## 11. Docs to update

These are deliverables of the implementation, not of this spec.

| Doc | Change |
|---|---|
| `docs/08-avatar-and-shop.md` | **Renamed `08-pets-and-shop.md` and restructured:** identity (this spec §5), cosmetic slots and tokens, item taxonomy, shop UX without a countdown, inventory, the "Look" section, pets (the current §10 becomes the core), earning and spending, anti-abuse, accessibility, art pipeline. §1–§5, §9 and §16 are rewritten or removed. Fix inbound links in docs/02, 05, 07, 10, 16 and the schema comments. |
| `docs/10-engagement.md` | §12: the pet is the long-term hook (named, grows with study, the collection). Investment line: "named pet and its look, friends, league standing". §13 Day 7: replace "Your pet [Name] misses you. Your streak freezes are gone…" with guilt-free copy matching what was built ("your progress is saved"); the pet may appear only as a neutral presence. §3: `ITEM_DROP` announces starts only. §14: drop `avatar_randomize`, add `identity_color_set`, `pet_mentor_set` and `user_report_sent`. |
| `docs/07-gamification.md` | §1 rows for levels and coins. §5 line 147: coins are spent in the shop only, and chests, if ever built, are never coin-priced. §13 lines 350 and 358: the sink is the pet cosmetics catalog. §15 line 410: the streak-100 reward. §16: the mentor rule and the optional choice. |
| `docs/05-student-app.md` | Lines 15, 37, 47, 86, 167 onward and 257: no Avatar tab or dressing room; the portrait; the "Look" section of `/pets`. |
| `docs/16-offline.md` | Lines 7, 37, 49, 127, 136, 164-171, 244-249, 304, 381, 403 and 413-427: the identity bundle, `identity_equip`, no config event, no avatar sprite prefetch. |
| `docs/02-data-model.md` | §9.2, including `User.mentoredPetId` and `UserReport`. |
| `docs/03-shared-libraries.md` | `ui-core` avatar section, `avatar-art` API, the component tables (lines 299-423). |
| `docs/04-admin-app.md` | Lines 120 and 153: pet-based item preview, the Pets tab, clear nickname, the Reports queue. |
| `docs/11-i18n.md` | Line 121: `GET /me/identity`. |
| `docs/14-security.md` | Export and purge contents (lines 138, 146). Add nickname moderation and the report flow. The provider photo is no longer read. |
| `docs/19-component-ownership.md` | Rows for the removed and new components. |
| `docs/00-vision.md`, `docs/01-architecture.md` | Wording: "avatar shop", "avatar economy", "Avatar render". |
| `docs/runbooks/release-checklist.md` | Line 105 smoke path ("shop + avatar"). The §8 legal item is widened: public display of chance-obtained pets and rare materials (and the `identity.publicBaseMaterial` switch), nickname moderation and reporting for minors, the countdown removal, the §3 international points (ECA Digital art. 20, DSA art. 28, UK Children's Code, COPPA for 12-year-olds, Belgium and the Netherlands). |
| `docs/superpowers/specs/2026-12-01-avatar-and-pets-design.md` | A status note: §5 and the avatar parts of §6 and §8 are superseded by this spec. |

## 12. Phased rollout and acceptance

After **every** phase: `nx` test, lint and build for the affected projects, then a **headless Chrome run against the running app**. A green build is not proof that the app works. Add `tools/scripts/probes/pets-identity-browser.mjs` in the style of the existing phase probes, and extend it each phase.

**Phase 1 — Sink first (additive).**
The cosmetics registry and tokens, habitat, frame, accessory and trick art, the rewritten seed, the "Look" section in `/pets`, and `cdf-pet-portrait` with Storybook stories. The avatar still exists.
- All 48 items can be bought and equipped; the total price is at least 27,000 coins. No smaller set passes this phase.
- 10 items are premium-only and none of them is seasonal.
- A Storybook matrix shows each accessory on 10 species + 4 monster bodies × 3 stages, and each habitat and frame at 32, 96 and 160 px, light and dark.
- The shop shows no countdown.
- Chrome: buy a habitat, a frame and a trick, equip them, reload, still equipped.

**Phase 2 — Identity everywhere.**
`GET /me/identity`, `PublicIdentity` on league, friends and profiles, every surface in §5.5 switched, nickname moderation, the report flow and the admin Reports queue, the `identity.publicBaseMaterial` flag, the reactions re-homed, the offline bundle without the provider photo.
- No surface renders `cdf-avatar-renderer`.
- The public payload test pins: no rarity, family, source, key, XP or mood.
- A user with no pet shows initials on every surface.
- Blocked nicknames return `pets.name_not_allowed`; league and friends rows never show nicknames.
- With `identity.publicBaseMaterial` on, a legendary pet's public payload carries the base material and the owner's `GET /pets` does not change.
- A report is stored once per reporter, target and reason, is rate limited, and appears in the admin queue; resolving it is audited. The reported user's payloads don't change until staff act.
- The shell never requests the provider photo, online or offline.
- Chrome: complete a lesson and see the pet hop on Today; league rows at 32 px for two users with the same common pet are distinguishable; go offline and reload, the shell and Today still draw the portrait; with reduced motion nothing animates; report a league row and see the confirmation, then see the report in admin.

**Phase 3 — Mentor rule.**
The automatic pick, `User.mentoredPetId`, `PUT /pets/mentored` and the "Mentor this one" action.
- Unit tests: active below adult; active adult with a younger pet and no choice (automatic pick); active adult with a chosen pet; chosen pet reaches adult (choice cleared, automatic pick); chosen pet not owned or already adult is rejected; all adult; staff grant.
- Chrome: with an adult active pet, a lesson moves the XP bar of the automatically picked pet in `/pets`; choose another pet, and the next lesson moves that one.

**Phase 4 — Removal.**
The destructive migration, §9 deletions, `@dicebear/*` removed, credits updated.
- `grep -ri avatar apps libs tools` returns only pets, initials components (`AppAvatar`, `cdf-avatar`) and the `avatar-art` lib name.
- `grep -ri dicebear` returns nothing outside lockfile history.
- Reaching streak 100 grants `streak-100-ember-habitat`.
- The LGPD export and the purge work without `avatarConfig`.
- Chrome: fresh database, full first-run path: sign in, onboarding, first lesson, starter nest, adopt and name, Today, shop, league, public profile. No console errors, `/avatar` is a 404.

**Phase 5 — Docs and gates.**
§11 done. The release checklist is updated and the legal packet sent, including the §3 international points. The app does not launch to minors before legal answers.

## 13. Decided product questions

Decided 2026-12-02. The test for each: what is best for engagement and for building a study habit in the international market, inside the anti-goals of §2 and the regimes of §3. The regulatory points are a product reading, not legal advice. Where the evidence is thin, the line says so.

1. **Rare materials in public: show the art as it is.** A pet that others can see makes collecting social, and the look is earned by studying, never bought; the base-material switch is built in Phase 2 in case legal objects (§5.3).
2. **Reporting: a report action ships at launch** (changes the earlier default of "before a marketing push"). Strangers see minors' display names on league rows from day one, and the DSA guidelines on minors expect reporting tools a minor can use (§8).
3. **Mentor rule: the user can choose, with the automatic pick as the default** (changes the earlier default of automatic only). Choice supports autonomy and gives a near-term goal, and the default keeps it at zero effort (§7).
4. **Premium share: 10 of 48.** It keeps the docs/08 ratio and replaces what the seed has; evidence that 8 or 10 changes behaviour is thin, so the fairness rule is added instead: no seasonal item is premium-only (§6.3).
5. **Art budget: the full 48 at launch, drawn as code in the repo.** Coins only work as a reward if there are enough things worth buying, and Phase 1 already blocks removal until the catalog is in (§6.2).
6. **Shell photo: dropped, and no longer read or cached.** One identity everywhere keeps the pet in view on every screen, and not handling a minor's real photo is data minimisation (§5.5).
7. **Lib name: leave `avatar-art`, rename as a mechanical follow-up.** It has no effect on learners, so the lower-risk default stands (§9.3).
8. **No countdowns, shop-wide: confirmed.** Timers get purchases through urgency, not through wanting the item, and regulators treat that pressure on minors as a dark pattern; a plain date and "returns next year" keep the seasonal appeal (§6.3). Extended by the user (2026-12-02) to the whole app: the league reset timer (League and the Today league card) and the surprise-boost mm:ss chip are removed too. League shows a plain day ("New week starts Monday"), and the boost chip shows "Boost active" with no ticking time; the boost still expires server-side as before.
9. **Finite sink: accepted for launch, and a non-chance repeatable sink gets its own spec afterwards.** Launch needs earn and spend data first; a currency with nothing left to buy stops motivating the most active learners (§6.5).
10. **`frame-green`: dropped, not kept as a plain green ring.** Flag colours are not something a country is proud of in the sense of §2, and the drawn leaves frame takes its place (§6.2).

## 14. Risks

| Risk | Mitigation |
|---|---|
| The sink is too shallow and coins pile up | Phase 1 ships before removal. Total price is at least today's. Watch earn versus spend weekly (docs/07 §13). |
| Loss of human self-representation hurts belonging for some learners | Stated in §4. Ask about it in the first user interviews. |
| Legal objects to chance-obtained pets as public identity | Rarity is hidden; the base-material fallback is a config flag built in Phase 2 (§5.3); the nest can still be switched off as the checklist says, and users without a pet fall back to initials. |
| A bad nickname gets past the filter | Nicknames are off league and friends rows; anyone can report; staff can clear; a minor's public profile is friends-only. |
| Reports are used to harass, or flood the queue | Fixed reasons, no free text, one open report per reporter, target and reason, a rate limit, and no automatic hiding (§8). |
| The nest is read as a loot box under ECA Digital art. 20 or an EU rule | It is never priced in money or coins and odds are shown; legal confirms before launch to minors (§3); the nest can be switched off. |
| Identical pets confuse league rows | Colour, frame and name on every row (§5.4). Tested in Phase 2. |
| The art load slips | Habitats and frames are pet-independent; 5 habitats and 5 frames already exist. Accessories are the only per-body work and are capped at 8 new. |
| Something avatar-shaped survives in the offline cache | The IndexedDB version bump drops old bundles and queued events. |
| The mentor rule is misread as "my adult stopped growing" | One plain line in `/pets` on the pet receiving XP, and the user can choose that pet. |

## 15. Left to the builder

- The exact habitat, frame, accessory and trick list with names and prices, within the counts and bands of §6.2.
- The head-crop viewBox per species and monster body for the `badge` variant.
- The 12 palette colours and the user-id hash.
- The blocklist contents and the folding rules.
- The report rate limit, the admin Reports queue layout and the report copy, within §8.
- Controller placement of `/me/identity`, DTO names, and the migration file name.
