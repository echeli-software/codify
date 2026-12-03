import { IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import type { IdentityColorKey } from '@codify/domain';
import type { PublicPet } from '../pets/pets.dto.js';
import type { RARITIES } from '../items/items.dto.js';

/** The slots the identity API equips (PET_ACCESSORY is worn by pets). */
export const IDENTITY_SLOTS = ['FRAME', 'BACKGROUND', 'EMOTE'] as const;
export type IdentitySlot = (typeof IDENTITY_SLOTS)[number];

/** An equipped identity item, as `GET /me/identity` and public identities show it. */
export interface EquippedRef {
  itemId: string;
  slug: string;
  name: string;
  slot: IdentitySlot;
  rarity: (typeof RARITIES)[number];
  spriteAssetId: string;
  /** Resolved image URL for an uploaded sprite; null for tokens. */
  spriteUrl: string | null;
}

/**
 * GET /me/identity: the owner's own identity. `pet` is the owner view (with
 * nickname, never stripped by `identity.publicBaseMaterial`); `color` is the
 * stored key (null = per-user default, resolved client-side).
 */
export interface MeIdentity {
  displayName: string;
  pet: PublicPet | null;
  equipped: Partial<Record<IdentitySlot, EquippedRef>>;
  color: IdentityColorKey | null;
  /** A `clientTimestamp` write lost to a newer change (LWW); nothing changed. */
  stale?: true;
}

export class EquipIdentityDto {
  /** Validated by the service: anything but FRAME/BACKGROUND/EMOTE is `identity.slot_invalid`. */
  @IsString()
  slot!: string;

  /** Item to equip in the slot; null/omitted unequips. */
  @IsOptional()
  @IsString()
  itemId?: string | null;

  /** Offline edit time (last-write-wins); ISO-8601. */
  @IsOptional()
  @IsString()
  @Length(1, 40)
  clientTimestamp?: string;
}

export class SetIdentityColorDto {
  /** A palette key (`c01`..`c12`) or null for the default; checked by the service. */
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 40)
  color!: string | null;
}
