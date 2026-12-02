import { BadRequestException } from '@nestjs/common';
import {
  checkName,
  NICKNAME_MAX_LENGTH,
  petAccessoryKeyOf,
  petEntry,
  type PetArtDef,
  type PetAvailability,
  type PetCatalogEntryDef,
} from '@codify/domain';
import type {
  NestCandidateView,
  PetSourceView,
  PetStage,
  PetView,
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
 * of a pet (PetView, the avatar's active pet, public profile, push copy)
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
