import { BadRequestException } from '@nestjs/common';
import {
  checkName,
  isValidSpriteForSlot,
  NICKNAME_MAX_LENGTH,
  parseCosmeticToken,
  petAccessoryKeyOf,
  petEntry,
  publicPetNames,
  resolveIdentityColor,
  type PetArtDef,
  type PetAvailability,
  type PetCatalogEntryDef,
} from '@codify/domain';
import {
  GAMIFICATION_CONFIG_DEFAULTS,
  type GamificationConfigService,
} from '../gamification/gamification-config.service.js';
import { loadSpriteUrls, spriteUrlFor } from '../items/sprite-urls.js';
import type { Prisma } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service.js';
import type {
  NestCandidateView,
  PetSourceView,
  PetStage,
  PetView,
  PublicCosmeticRef,
  PublicIdentity,
  PublicPet,
} from './pets.dto.js';

/** The `PetInstance` columns a view needs. */
export interface PetInstanceRow {
  id: string;
  entryKey: string;
  nickname: string | null;
  adoptedAt: Date;
  source: string;
  xp: number;
  accessoryItemId: string | null;
  /** The worn item's sprite (`petacc:<key>`), when the query includes it. */
  accessoryItem?: WornAccessoryItem | null;
}

/** What a view reads of the worn PET_ACCESSORY item. */
export interface WornAccessoryItem {
  spriteAssetId: string;
  deletedAt: Date | null;
}

/** Prisma `include` that gives a `PetInstance` its worn accessory sprite. */
export const PET_INSTANCE_INCLUDE = {
  accessoryItem: { select: { spriteAssetId: true, deletedAt: true } },
} as const;

export const NAME_MAX = NICKNAME_MAX_LENGTH; // 20

/** Admin override wins over the code-synced availability. */
export function effectiveAvailability(row: {
  availability: string;
  availabilityOverride: string | null;
}): PetAvailability {
  return (row.availabilityOverride ?? row.availability) as PetAvailability;
}

/** baby below `teen` XP, teen below `adult`, adult from there. */
export function petStage(
  xp: number,
  stageXp: { teen: number; adult: number },
): PetStage {
  if (xp >= stageXp.adult) return 'adult';
  if (xp >= stageXp.teen) return 'teen';
  return 'baby';
}

/**
 * The art a pet renders with: the catalog art, wearing the equipped shop
 * accessory (`petacc:<key>`) when the pet has no built-in one. Every view
 * of a pet (PetView, the identity pet, public profile, push copy)
 * goes through here so they all agree.
 */
export function petViewArt(
  entry: PetCatalogEntryDef,
  instance: Pick<PetInstanceRow, 'accessoryItem'>,
): PetArtDef {
  const item = instance.accessoryItem;
  // A deleted item is no longer drawn (the id stays; nothing to clean up).
  const worn = item?.deletedAt ? null : petAccessoryKeyOf(item?.spriteAssetId);
  if (!worn || entry.art.accessory !== 'none') return entry.art;
  return { ...entry.art, accessory: worn };
}

/**
 * A nickname through the name filter (`checkName`): whitespace normalised,
 * blank → null. Anything else that fails (over 20, characters, 4+ digits,
 * blocklist) is `400 pets.name_not_allowed`; nothing is cut silently.
 */
export function cleanPetName(raw: string | null | undefined): string | null {
  const check = checkName(raw, { maxLength: NAME_MAX });
  if (!check.ok)
    throw new BadRequestException({
      code: 'pets.name_not_allowed',
      reason: check.reason,
      message: 'Pick another name',
    });
  return check.value;
}

/** Null when the instance's key is no longer in the code catalog (no art to show). */
export function toPetView(
  instance: PetInstanceRow,
  stageXp: { teen: number; adult: number },
): PetView | null {
  const entry = petEntry(instance.entryKey);
  if (!entry) return null;
  return {
    key: entry.key,
    nickname: instance.nickname,
    source: instance.source as PetSourceView,
    adoptedAt: instance.adoptedAt.toISOString(),
    stage: petStage(instance.xp, stageXp),
    xp: instance.xp,
    art: petViewArt(entry, instance),
    rarity: entry.rarity,
    family: entry.family,
    names: entry.names,
    accessoryItemId: instance.accessoryItemId,
  };
}

export function toCandidateView(key: string): NestCandidateView | null {
  const entry = petEntry(key);
  return entry
    ? { key, rarity: entry.rarity, names: entry.names, art: entry.art }
    : null;
}

/** Prisma `select` for the `User.activePet` relation (what `toPublicPet` reads). */
export const ACTIVE_PET_SELECT = {
  entryKey: true,
  nickname: true,
  xp: true,
  accessoryItemId: true,
  ...PET_INSTANCE_INCLUDE,
} as const;

export interface ActivePetRow {
  entryKey: string;
  nickname: string | null;
  xp: number;
  accessoryItemId?: string | null;
  accessoryItem?: WornAccessoryItem | null;
}

/** The compact active-pet shape; null with no pet or a key gone from the catalog. */
export function toPublicPet(
  row: ActivePetRow | null | undefined,
  stageXp: { teen: number; adult: number },
): PublicPet | null {
  if (!row) return null;
  const entry = petEntry(row.entryKey);
  if (!entry) return null;
  return {
    art: petViewArt(entry, row),
    stage: petStage(row.xp, stageXp),
    nickname: row.nickname,
    names: entry.names,
  };
}

// ─── Public identity (pets-only identity §5.3) ───────────────────────────

/** Prisma `select` on `User` for everything `toPublicIdentity` reads. */
export const IDENTITY_USER_SELECT = {
  id: true,
  displayName: true,
  identityColor: true,
  activePet: { select: ACTIVE_PET_SELECT },
} as const;

/** The slots a public identity shows (EMOTE plays on the owner's portrait only). */
export const PUBLIC_IDENTITY_SLOTS = ['FRAME', 'BACKGROUND'] as const;
export type PublicIdentitySlot = (typeof PUBLIC_IDENTITY_SLOTS)[number];

/** `equippedItem.findMany` args: the FRAME/BACKGROUND equips of `userIds`. */
export function identityEquippedSelect(userIds: readonly string[]) {
  return {
    where: {
      userId: { in: [...userIds] },
      slot: { in: [...PUBLIC_IDENTITY_SLOTS] },
    },
    select: {
      userId: true,
      slot: true,
      item: { select: { spriteAssetId: true, deletedAt: true } },
    },
  } satisfies Prisma.EquippedItemFindManyArgs;
}

export interface PublicIdentityUserRow {
  id: string;
  displayName: string;
  identityColor: string | null;
  activePet: ActivePetRow | null;
}

export interface PublicIdentityEquipRow {
  slot: PublicIdentitySlot;
  spriteAssetId: string;
  deletedAt: Date | null;
  /** Resolved image URL (`spriteUrlFor`); null for inline tokens. */
  spriteUrl: string | null;
}

/**
 * Null unless the equip can be drawn: not soft-deleted, a token
 * `parseCosmeticToken` knows that fits the slot, and, for an uploaded
 * sprite, an asset that still resolves to a URL.
 */
function publicCosmetic(
  e: PublicIdentityEquipRow | undefined,
): PublicCosmeticRef | null {
  if (!e || e.deletedAt) return null;
  const token = parseCosmeticToken(e.spriteAssetId);
  if (!token || !isValidSpriteForSlot(e.spriteAssetId, e.slot)) return null;
  if (token.kind === 'upload' && !e.spriteUrl) return null;
  return { spriteAssetId: e.spriteAssetId, spriteUrl: e.spriteUrl };
}

/**
 * The only way a user is shown to others. Carries no catalog key, rarity,
 * family, source, XP, mood or nickname, and `names` is the bare species
 * noun (`publicPetNames`): entry names spell out colour, material, event,
 * country and "Legendary". `fullNames` (staff Reports queue only) keeps the
 * entry names. With `publicBaseMaterial` (config
 * `identity.publicBaseMaterial`) the pet keeps its shape and colours but
 * loses the rare material, rare part and aura; owner views (`toPetView`, `toPublicPet`)
 * never take the flag. Anything that can't be drawn (retired pet key,
 * deleted item, unknown token) is null, so the payload always renders.
 */
export function toPublicIdentity(
  user: PublicIdentityUserRow,
  equipped: readonly PublicIdentityEquipRow[],
  opts: {
    stageXp: { teen: number; adult: number };
    publicBaseMaterial: boolean;
    fullNames?: boolean;
  },
): PublicIdentity {
  const entry = user.activePet ? petEntry(user.activePet.entryKey) : undefined;
  let pet: PublicIdentity['pet'] = null;
  if (user.activePet && entry) {
    const { aura, ...rest } = petViewArt(entry, user.activePet);
    const art: PetArtDef = opts.publicBaseMaterial
      ? { ...rest, material: 'none', rarePart: 'none' }
      : { ...rest, ...(aura === undefined ? {} : { aura }) };
    pet = {
      art,
      stage: petStage(user.activePet.xp, opts.stageXp),
      names: opts.fullNames ? { ...entry.names } : publicPetNames(entry),
    };
  }
  const bySlot = new Map(equipped.map((e) => [e.slot, e]));
  return {
    displayName: user.displayName,
    pet,
    frame: publicCosmetic(bySlot.get('FRAME')),
    background: publicCosmetic(bySlot.get('BACKGROUND')),
    color: resolveIdentityColor(user.id, user.identityColor),
  };
}

/**
 * Public identities for `userIds`, batched: one query each for users,
 * equips, sprite assets and config. Every surface that shows other users
 * (league, friends, profile, report queue) goes through here, so the flag
 * is read in one place. Ids with no user row are absent from the map.
 * `ownerView` (staff Reports queue only) ignores the flag and keeps the
 * full entry names: staff see the pet as its owner does, rare material and
 * aura included.
 */
export async function loadPublicIdentities(
  prisma: Pick<PrismaService, 'user' | 'equippedItem' | 'asset'>,
  config: Pick<GamificationConfigService, 'getMany'>,
  userIds: readonly string[],
  options: { ownerView?: boolean } = {},
): Promise<Map<string, PublicIdentity>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return new Map();
  const [users, equips, cfg] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: ids } },
      select: IDENTITY_USER_SELECT,
    }),
    prisma.equippedItem.findMany(identityEquippedSelect(ids)),
    config.getMany(['pets.stageXp', 'identity.publicBaseMaterial']),
  ]);
  const urls = await loadSpriteUrls(
    prisma,
    equips.map((e) => e.item.spriteAssetId),
  );
  const equipsByUser = new Map<string, PublicIdentityEquipRow[]>();
  for (const e of equips) {
    const list = equipsByUser.get(e.userId) ?? [];
    list.push({
      slot: e.slot as PublicIdentitySlot,
      spriteAssetId: e.item.spriteAssetId,
      deletedAt: e.item.deletedAt,
      spriteUrl: spriteUrlFor(e.item.spriteAssetId, urls),
    });
    equipsByUser.set(e.userId, list);
  }
  const opts = {
    stageXp: cfg['pets.stageXp'],
    publicBaseMaterial: options.ownerView
      ? false
      : cfg['identity.publicBaseMaterial'],
    fullNames: options.ownerView === true,
  };
  return new Map(
    users.map((u) => [
      u.id,
      toPublicIdentity(u, equipsByUser.get(u.id) ?? [], opts),
    ]),
  );
}

/** Config reader for services built without a config service (specs): the defaults. */
export const DEFAULT_CONFIG_READER: Pick<GamificationConfigService, 'getMany'> =
  {
    getMany: (async (
      keys: readonly (keyof typeof GAMIFICATION_CONFIG_DEFAULTS)[],
    ) =>
      Object.fromEntries(
        keys.map((k) => [k, GAMIFICATION_CONFIG_DEFAULTS[k]]),
      )) as never,
  };
