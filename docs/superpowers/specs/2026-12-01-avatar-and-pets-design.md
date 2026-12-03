# Avatar 2.0 and Pets 2.0 — design

Status: draft for approval · 2026-12-01 · Owner: product (David) · Projects 2 and 3 of the "app vivo" review

> **Status note (2026-12-02):** [Pets-only identity](./2026-12-02-pets-only-identity-design.md) supersedes this spec's **§5 (Avatar 2.0)** and the avatar parts of **§6 and §8**: the human avatar, the dressing room, the 48 avatar part items and DiceBear were removed, and the active pet is now the user's identity. The Pets 2.0 parts (the 200-pet catalog, nests, wallet, events, growth) stand as built, with the changes in the new spec (mentor rule, nickname moderation, public identity). Read the new spec and `docs/08-pets-and-shop.md` for the current system; this document is kept as history.

## 1. Why

The student app's reward loop works, but its two identity carriers look unfinished:

- The **avatar** (`cdf-avatar-renderer`, `libs/ui-ionic/src/lib/molecules/avatar-renderer/avatar-renderer.ts`) is loose geometric shapes, and items render as emoji glyphs (`spriteAssetId: "emoji:🎩"`).
- The **pet** is an emoji. The starter pet is a fixed `emoji:🐱` kitten (`apps/api/src/app/items/starter-pet.service.ts`). The shop sells 7 more pet emojis (`tools/scripts/seed-shop.mjs`).

The goal is engagement. A student should feel the avatar is *theirs*: it can look ordinary, or wear medieval, futuristic, gamer, music and Brazil themes. Collecting pets from a shared catalog should give a reason to come back.

The design must not push people away with clutter or confusion. Above all, it must never feel like a "roulette app" trying to scam them.

## 2. Goals, non-goals, anti-goals

**Goals**
- A good-looking, customizable avatar in one consistent art style, extensible with themed collections.
- Pets come from a **fixed catalog shared by all students**, which grows over time, so collecting is the point. They come from an **adoption nest** (3 visible candidates, pick one). The user can request a new nest under clear rules. All adopted pets are kept in a collection, and any of them can be the active companion.
- A **Pet Códex** that lists every catalog entry: black silhouettes for missing ones, full colour for owned ones.
- Rare and special pets: through a **shiny treat** item that improves the odds, and through **events** that award specific pets deterministically.
- Pets feel alive: idle animation, blinking, reactions to lesson completion, growth with XP.

**Non-goals (this round)**
- Pet trading between users, pet battles, pet stats that affect learning.
- Full-body avatar with legs and shoes (see §5.2).
- 3D, or Rive animations (possible later; not needed for the chosen style).

**Anti-goals: if any of these happens, the design failed**
- Any path from **real money to randomness**. This includes coins: premium has a coin multiplier, so coin-priced nests would be paid randomness by the back door.
- Roulette or slot visuals, closed boxes, "near miss" reveals, countdown pressure, "rare pet expiring" notifications.
- Pets that get sad, sick or die, or any loss mechanic (docs/00 anti-goal: no weaponised loss aversion).
- Hidden odds.

## 3. Constraints

- **Minors 12+ use the app.** Brazil's ECA Digital (Lei 15.211/2025) bans loot boxes for children and adolescents. Because nothing random can be bought, the nest should fall outside that definition, but **legal must confirm before launch**. Release-checklist item.
- **Server-authoritative gamification** (docs/00 goal 5). Nest rolls, odds, pity, treats and invites are computed and stored by the API with a CSPRNG and an audit row, in the same spirit as docs/07 §10 chests.
- **SVG uploads are rejected** (docs/14 §3, `asset-rules.ts`). So avatar and pet art can't be uploaded through admin as SVG; see §6.
- Reduced motion and sound preferences (`MotionAndSoundService`) must be respected by every new animation.
- Light and dark themes.

## 4. Approaches considered (art)

| Option | Verdict |
|---|---|
| Keep and polish our own vector avatar | Rejected: we'd be drawing a whole character system from scratch. |
| **DiceBear "Adventurer"** (code MIT; style CC BY 4.0, Lisa Wischofsky) | **Chosen for the avatar.** SVG, seeded, many parts, outlined and coloured, rendered locally. Needs a credit line. |
| DiceBear Notionists / Lorelei (CC0) | Rejected: black line art clashes with a coloured app and with the pets. |
| Avataaars | Rejected: overused look. |
| Open Peeps | Rejected: adult, "website illustration" feel. |
| Rive | Deferred: liveliest option, but needs an animator for every item. |
| Ready Player Me | Dead (API shut down 2026-01-31). |
| **Kenney Monster Builder** (CC0), **redrawn as SVG with an outline** | **Chosen for pets.** Its modular parts become our authoring kit for monstrinhos. Kenney's art is the reference; we draw our own SVG parts in its proportions with an outline. |
| Fluent Emoji 3D, Kenney Animal Pack | Rejected for pets: closed raster art with no per-part variation, and it would look like emoji again. |

Both choices were validated in a throwaway prototype (`.superpowers/brainstorm/…/pets-prototype-v5.html`). Outline width **1.6** on a 136-unit pet viewBox matched Adventurer best. Inner face lines are about `1.4 + 0.55 × outline`.

## 5. Avatar 2.0

### 5.1 Rendering
- Use `@dicebear/core` + `@dicebear/adventurer` (pinned) inside a rewritten `cdf-avatar-renderer`, client-side. The API stores only options, never the SVG.
- `AvatarConfig` (in `libs/ui-core/src/lib/avatar/avatar-config.ts`) becomes a v2 shape: a seed plus explicit Adventurer options (skin colour, hair, hair colour, eyes, eyebrows, mouth, glasses, earrings, features). The old v1 fields map to a reasonable v2 default once (§8).
- Curated option lists: only friendly mouths and eyes. Random seeds produced drool, angry and grimace expressions in the prototype, which is wrong for a study app. Each option list is an allow-list in `ui-core`, shared by the client and by API validation.
- An idle "alive" layer in our renderer: a gentle bob and a blink overlay on the eye area, plus `cheer` and `wave` reactions triggered by the `RewardOrchestrator`. All of it is off under reduced motion.

### 5.2 Body and item slots
Adventurer is a **head**. To carry themed outfits, we add a **bust layer**: shoulders and upper torso, drawn in Adventurer's outline and colour style, under the head.

Slots after the change:

| Slot | Status |
|---|---|
| `HAIR`, `GLASSES`, `HAT` | Kept. Hats and helmets drawn to fit Adventurer's head. |
| `TOP` | Kept. Drawn on the bust: tee, hoodie, armour, space suit, band tee. |
| `ACCESSORY` | Kept. Necklace, scarf, badge on the bust. |
| `BACKGROUND`, `FRAME`, `EMOTE` | Kept. |
| `PET` | Kept. Now points at a pet instance (§7.2). |
| **`HELD`** (new) | An item held at shoulder height: wizard staff, fake console "ByteBox", guitar, laptop, sword. |
| **`BACK`** (new) | Behind the bust: cape, wings, guitar case, jetpack. |
| `BOTTOM`, `SHOES` | **Removed** (no real users yet; see §8). |

### 5.3 Themed collections
- Every theme is an `ItemCategory`: Basics, Medieval, Futuristic, Gamer, Music, Around the World (country outfits, available everywhere), plus seasonal ones. Names are i18n (English source, pt-BR).
- Launch content: about 8 items per theme across HAT/TOP/HELD/BACK/GLASSES/BACKGROUND, so roughly 48 items. Items are bought individually with coins. There are no bundles with random contents.
- Item rarity keeps the glow filter (`RARITY_GLOW`).
- Brand safety: consoles and instruments are fictional, with no real logos.

## 6. Art pipeline (both avatar items and pets)

- All avatar item art and pet part art lives **in the repo** as SVG components in a new lib, `libs/avatar-art`. It holds part registries keyed by stable ids, for example `hat.wizard`, `held.bytebox`, `pet.body.round`, `pet.species.capivara`.
- An `Item` points at its art with a new token form, `spriteAssetId: "part:<key>"`. The existing `emoji:` and `color:` tokens keep working until §8 migrates them, and uploaded PNG/WebP sprites stay supported for one-off art.
- Consequence: **new SVG-based items ship with a release.** Admins can create, price and schedule items only from registered part keys. That is accepted, because it keeps the SVG upload ban intact.
- Art production: hand-drawn SVG following the style rules in §7.4. Recraft (paid plan, commercial rights) may be used to draft and must be cleaned up by hand. Every new part gets a Storybook story (light and dark).
- Credits: add an "Arte e licenças" section in Settings → Sobre, crediting Adventurer (CC BY 4.0) and Kenney (CC0, optional but appreciated).

## 7. Pets 2.0

### 7.1 One shared, fixed catalog
Every pet is an entry in a **fixed catalog shared by all students**, which grows over time as new entries ship. Collecting is the point: everyone hunts for the same pets, and the Códex shows how many exist.

Entries come from two art sources, but **every entry is a fixed design** with fixed colours, parts and material:
1. **Monstrinhos:** authored with the modular part system (body, eyes, mouth, top, pattern, colours, rare part, material). The gene system is an *authoring tool*: a designer composes a monstrinho and saves it as a catalog entry. Users never get a randomly generated one.
2. **Species:** hand-drawn animals (Gato, Capivara, Morcego, Axolote, Pato de borracha at launch, about 20 later). Colour and material variants are **separate entries** with their own name and rarity, e.g. "Capivara", "Capivara albina" (rare), "Capivara junina" (event), "Morcego galáctico" (legendary).

Launch target: **200 entries**, each with a unique visual, previewed in `.superpowers/brainstorm/…/codex-200-intl.html`.

- **80 species variants:** 10 species × 8 each.
  - Species: Capybara, Tree Frog, Bat, Owl, Rubber Duck, Robot, Axolotl, Octopus, Cat, Little Dragon.
  - Each species has: base, two colour variants, one accessory variant, one country special or second accessory variant, two rare variants (material / rare part), and one event or legendary variant.
- **120 monstrinhos:** composed with the part system and given invented names.
- **By rarity:**

  | Rarity | Entries |
  |---|---|
  | Common | 80 |
  | Uncommon | 60 |
  | Rare | 36 |
  | Legendary | 12 |
  | Event | 12 |

- **International by default.**
  - The catalog is the same everywhere, and every pet can be obtained from any country. There is no region locking.
  - Names and hints are i18n keys with an English source and a pt-BR translation (docs/11).
  - Monstrinho names are invented words and are not translated.
- **Country specials:** the "Around the World" family holds species carrying one respectful item that characterises the country. Like any other pet they can be adopted anywhere. At launch:

  | Country | Pet | Item |
  |---|---|---|
  | Brazil | Capybara | football |
  | Mexico | Axolotl | cempasúchil (marigold) crown |
  | Japan | Cat | maneki-neko red collar with a golden bell |
  | Greece | Owl | olive wreath |
  | China | Little Dragon | red paper lantern |
  | Costa Rica | Tree Frog | cup of coffee |

  More can be added over time.
- **Rule for every country special (product decision, 2026-12-01):** always give the pet **one item the country is proud of**. That can be a symbol, a food or drink, a craft, a festival flower or a sport. Never use a flag-coloured scarf, a costume or a stereotype (sombreros, moustaches, caricatured clothing). If in doubt, pick something the country itself uses in its own tourism or cultural material.
- **Families:** Around the World, Jungle, Night Owls, Dev, Ocean, Home, Fantasy (species); Fire, Water, Forest, Sweets, Shadow (monstrinhos by colour); Cosmic (legendary monstrinhos); Events.
- **Events follow a global calendar** in UTC windows: Halloween, Winter Holidays, New Year, Carnival, Programmers' Day and Earth Day. No event is tied to one country.

### 7.2 Data model (new)
- `PetCatalogEntry`: key (stable), name and hint (i18n), art definition (JSON: `{ kind: 'species', species, c1, c2, material, rarePart, accessory }` or `{ kind: 'monstro', genes… }`), rarity (`COMMON`/`UNCOMMON`/`RARE`/`LEGENDARY`), family, availability (`NEST`, `TREAT_ONLY`, `EVENT`, `RETIRED`), `codexOrder`, `releasedAt`.
  - Seeded from a versioned file in the repo, alongside the art in `libs/avatar-art`.
  - Admin can toggle availability and order, but can't edit art.
- `PetInstance`: id, userId, catalogEntryId, nickname, adoptedAt, source (`STARTER_NEST`, `NEST`, `EVENT`), xp, stage. **Unique (userId, catalogEntryId).**
- `User.activePetId` replaces "equipped PET item".
- `PetNest`: userId, 3 candidate entry ids, invite/treat used, rerollUsed, status (`OPEN`/`RESOLVED`), createdAt, resolvedAt, `dropTableVersion`, seed (audit).
- Invite and treat balances: a small `PetWallet` row, or non-sellable consumable `UserItem`s. The builder decides.
- `PetPity`: nests since the last rare-or-better.
- `Item`s with `slot = PET` are removed. Pet accessories (collar, bandana, hats) are ordinary shop items in a new `PET_ACCESSORY` slot, bought with coins at a fixed price, worn per pet.

### 7.3 Rules
- **First pet:** after the first completed lesson (docs/10 §2), the user gets a free **starter nest** from Common/Uncommon entries (75/25). They pick one and name it.
- **Invites and treats:** see §8a for the grant table. Max 3 of each held, no expiry. Values live in `GamificationConfig`.
- **Nest:** shows 3 revealed candidates and the user picks one. One free "show 3 others" per nest. Rejected candidates go back to the pool, with friendly copy ("encontram outro lar").
- **Odds** (config, always shown in the nest):

  | | Invite | Invite + shiny treat |
  |---|---|---|
  | Common | 65% | 35% |
  | Uncommon | 28% | 40% |
  | Rare | 7% | 20% |
  | Legendary | — | 5% |

  Each candidate slot rolls a rarity, then draws uniformly among the entries of that rarity with availability `NEST` (plus `TREAT_ONLY` when a treat is used) that **the user doesn't own yet** and that aren't already in this nest.
  - If that tier is empty for the user, the slot falls to the nearest lower tier, then the nearest higher one.
  - If the user owns everything available, the nest says "Você já tem todos os pets disponíveis! Novos chegam em breve", and the invite is not spent.
- **No duplicates:** the nest never offers a pet the user already has, so every adoption fills a Códex slot.
- **Pity:** after 8 nests without a rare-or-better candidate, the next nest contains one (if any remains unowned).
- **Shiny treat:** granted by big achievements (§8a). Never sold for money or coins.
- **Events:** a time-boxed challenge (e.g. "5 lessons during Halloween week") awards a **specific** event entry deterministically. Event entries come back in later years.
- **Collection:** unlimited. Any owned pet can be set active. Pets can't be released at launch.
- **Minors:** same rules. Nothing is purchasable.

### 7.4 Art rules (for anyone drawing parts)
- 120×120 design box, drawn in a `-8 -12 136 136` viewBox. Outline `#2a2238`, width 1.6, round joins.
- Shading: the body is filled with a shade colour (`mix(base, #1b1030, .28)`), and a base-colour copy is offset by (-6, -6) and clipped to the body. A white highlight ellipse sits top-left at 45% opacity.
- Eyes: white circle with outline, dark pupil at 58%, white glint. Blush ellipses `#ff7a9a` at 50%.
- Parts must accept a base colour, a secondary colour and a material override (gold, galaxy, holo gradients), so catalog entries can recombine them.

### 7.5 Pet life
- Idle squash, blink and part motion (wings, tail, antenna), as in the prototype.
- It reacts on `RewardOrchestrator` events: a hop on lesson complete, a spin on level-up.
- Mood: "happy" if the user studied today, otherwise "sleepy" (sleepy eyes). Never sad.
- **Growth:** the active pet gains a share of the user's XP and moves through 3 stages (filhote → jovem → adulto). In art terms the stages are proportion changes: the baby is smaller with bigger eyes. No new art per species is needed.

### 7.6 Códex
- A grid of **every catalog entry** in `codexOrder`, with a counter such as "12 / 40 descobertos".
- **Owned entries are in full colour**, with name, rarity and nickname.
- **Missing entries are solid black silhouettes** of their real art, with the rarity chip and a hint ("aparece em ninhos", "evento junino", "só com petisco ✨"). The name stays hidden as "???" until owned.
- Filters by family and rarity. A family completion bar (e.g. Brasil 2/5) grants a cosmetic only, such as a profile frame or title.
- New entries that ship later appear as silhouettes with a "Novo" badge.
- Colour-only variants share their base species' silhouette, so their hint says "colour variant" ("variação de cor").

## 8. Migration
The app is in validation with no real users, and dev data may be lost. So there is **no backward compatibility and no data migration**:
- Replace `avatarConfig` with the v2 shape. Existing dev rows reset to a random friendly v2 config.
- Drop the PET items and the BOTTOM/SHOES slots. Reseed the shop (`tools/scripts/seed-shop.mjs`) with `part:` items and seed the pet catalog.
- Remove the starter-kitten flow in favour of the starter nest.
- Offline queue events (docs/16) switch to the new shapes. Old queued events may be dropped.

## 8a. Rules settled after the builder check (designer's calls, adjustable)

- **Nest lifecycle:** at most one open nest per user. Opening it spends the invite, and the treat if one is used. The rolled candidates are saved. Closing the nest keeps it open, and the same 3 reopen later. A nest resolves only when a pet is picked. So "keep the invite" in §7.3 means the nest stays saved, not that it is re-rolled.
- **Rarity is a 4-level scale for pets** (Common, Uncommon, Rare, Legendary; `EPIC` is not used). It is a fixed property of each catalog entry.
- **Grants:**
  - Invite at streak 7, 14, 21, … (every multiple of 7), at every completed course and every 5 levels. Max 3 held.
  - Treat at streak 30, 100 and 365, at the first promotion into each league tier, and at every 3rd completed course. Max 3 held.
  - There is no backfill. Dev accounts are reset (§8).
- **Pet accessories are per pet:** a new `PetInstanceAccessory` join table, one accessory per pet at launch. Switching pets switches the look.
- **Adventurer options are free base options.** Shop `HAIR`/`GLASSES` items are special art (neon hair, a visor) that replace the base option while equipped.

## 9. Left to the builder
- Exact Prisma shapes for wallet, invites and treats; endpoint names; the nest UI flow and animations; the catalog file format.
- Which 48 launch avatar items to draw first. The 200-pet catalog is generated from the approved preview script and checked in as the catalog seed file.
- The XP share for pet growth, and the event challenge format.

## 10. Open, needs product
- None blocking at the time of writing. The legal review of §3 is a launch gate, not a design question.
