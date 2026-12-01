import {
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
}

export const NAME_MAX = 30;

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
 * The art a pet renders with. Today that is the catalog art; the equipped
 * accessory overlay (`instance.accessoryItemId`) is applied here in Task 11.
 */
export function petViewArt(
  entry: PetCatalogEntryDef,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Task 11 reads accessoryItemId
  _instance: PetInstanceRow,
): PetArtDef {
  return entry.art;
}

/** Collapses whitespace and cuts to 30 characters; blank → null. */
export function cleanPetName(raw: string | null | undefined): string | null {
  const name = (raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return name || null;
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
} as const;

export interface ActivePetRow {
  entryKey: string;
  nickname: string | null;
  xp: number;
  accessoryItemId?: string | null;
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
    art: entry.art,
    stage: petStage(row.xp, stageXp),
    nickname: row.nickname,
    names: entry.names,
  };
}
