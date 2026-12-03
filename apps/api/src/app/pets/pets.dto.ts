import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';
import type {
  IdentityColorKey,
  PetArtDef,
  PetAvailability,
  PetEventKey,
  PetFamily,
  PetLocale,
  PetOdds,
  PetRarity,
} from '@codify/domain';
import type { RewardedBadge } from '../gamification/badges.service.js';

// ─── Requests ────────────────────────────────────────────────────────────

export class OpenNestDto {
  /** Spend a treat too: invite + treat odds over NEST + TREAT_ONLY entries. */
  @IsOptional()
  @IsBoolean()
  useTreat?: boolean;
}

export class AdoptPetDto {
  @IsString()
  @Length(1, 120)
  key!: string;

  /**
   * Name filter (`checkName`, max 20): blank means no nickname; a name that
   * fails is 400 `pets.name_not_allowed`. 200 only caps the payload.
   */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 200)
  nickname?: string | null;
}

export class NamePetDto {
  /**
   * Name filter (`checkName`, max 20, whitespace collapsed); null or blank
   * clears; a name that fails is 400 `pets.name_not_allowed`.
   */
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 200)
  name!: string | null;
}

export class SetPetAccessoryDto {
  /** An owned PET_ACCESSORY item id; null takes the accessory off. */
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(1, 64)
  itemId!: string | null;
}

export class SetMentoredPetDto {
  /** An owned non-adult pet's catalog key; null returns to the automatic pick. */
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(1, 120)
  key!: string | null;
}

// ─── Responses ───────────────────────────────────────────────────────────

export type PetSourceView = 'STARTER_NEST' | 'NEST' | 'EVENT' | 'ADMIN_GRANT';
export type PetStage = 'baby' | 'teen' | 'adult';
export type PetMood = 'happy' | 'sleepy';
export type NestKind = 'starter' | 'invite' | 'treat';
export type PetNames = Record<PetLocale, string>;

export interface PetView {
  key: string;
  nickname: string | null;
  source: PetSourceView;
  adoptedAt: string;
  stage: PetStage;
  xp: number;
  art: PetArtDef;
  rarity: PetRarity;
  family: PetFamily;
  names: PetNames;
  accessoryItemId: string | null;
}

/** The compact pet other screens show (identity, public profile, push copy). */
export interface PublicPet {
  art: PetArtDef;
  stage: PetStage;
  nickname: string | null;
  names: PetNames;
}

/**
 * A user as other people see them (league, friends, public profile): the
 * active pet's look, the FRAME/BACKGROUND cosmetics and the identity colour.
 * Rarity is private (spec §5.3): no catalog key, rarity, family, source, XP,
 * mood, stage label or nickname — a unit test pins the key list. Built only
 * by `toPublicIdentity` / `loadPublicIdentities` (`pet-views.ts`).
 */
export interface PublicIdentity {
  displayName: string;
  /**
   * Null with no active pet or a key gone from the catalog. `names` is the
   * bare species noun ("Owl", "Coruja") or a monster's invented name, never
   * the entry name (which spells out rarity, material, event or country).
   * Only the staff Reports queue (`ownerView`) gets the full entry names.
   */
  pet: { art: PetArtDef; stage: PetStage; names: PetNames } | null;
  /** Null when nothing renderable is equipped. */
  frame: PublicCosmeticRef | null;
  background: PublicCosmeticRef | null;
  /** Resolved: the stored key or the per-user hash default. */
  color: IdentityColorKey;
}

/** An equipped cosmetic token, plus its image URL for an uploaded sprite. */
export interface PublicCosmeticRef {
  spriteAssetId: string;
  spriteUrl: string | null;
}

/** POST /pets/nests/current/adopt. */
export interface AdoptPetResponse extends PetView {
  /**
   * `pet-family-<family>` when this adoption completed the family, with the
   * flat reward it paid (for the badge overlay's counters).
   */
  badgesUnlocked: RewardedBadge[];
}

export interface NestCandidateView {
  key: string;
  rarity: PetRarity;
  names: PetNames;
  art: PetArtDef;
}

export interface NestView {
  id: string;
  kind: NestKind;
  candidates: NestCandidateView[];
  rerollUsed: boolean;
  odds: PetOdds;
  pity: { count: number; threshold: number };
}

export interface PetWalletView {
  invites: number;
  treats: number;
  maxInvites: number;
  maxTreats: number;
}

export interface PetsOverview {
  active: PetView | null;
  owned: PetView[];
  wallet: PetWalletView;
  codex: {
    total: number;
    owned: number;
    families: { family: PetFamily; total: number; owned: number }[];
  };
  starter: { eligible: boolean; used: boolean };
  openNest: NestView | null;
  mood: PetMood;
  /** The stored mentor choice (catalog key); null = automatic. */
  mentoredKey: string | null;
  /** Who receives the pet XP share right now; null = nobody (all adult). */
  growingKey: string | null;
  /** `pets.stageXp`: pet XP where the teen and adult stages start. */
  stageXp: { teen: number; adult: number };
  /** Nest odds, always shown (both columns, before any nest is open). */
  odds: { invite: PetOdds; treat: PetOdds };
  /** `pets.pityThreshold`: nests without a RARE+ before one is guaranteed. */
  pityThreshold: number;
}

export interface PetCatalogEntryView {
  key: string;
  no: number;
  rarity: PetRarity;
  /** Effective availability (admin override wins). */
  availability: PetAvailability;
  family: PetFamily;
  event?: PetEventKey;
  names: PetNames;
  art: PetArtDef;
  /** Effective codex order (admin override wins). */
  codexOrder: number;
  /** When the entry shipped, ISO (the codex "Novo" badge). */
  releasedAt: string;
  owned: boolean;
}

export interface PetCatalogResponse {
  version: number;
  entries: PetCatalogEntryView[];
}

export interface SetActivePetResponse {
  active: PetView;
}

/** GET /pets/events: an active or upcoming (≤ 30 days) event occurrence. */
export interface PetEventView {
  key: PetEventKey;
  names: PetNames;
  /** The pet this occurrence awards (or awarded, when `awarded`). */
  entry: { key: string; art: PetArtDef; names: PetNames };
  /** This occurrence's window, half-open `[startsAt, endsAt)`. */
  startsAt: string;
  endsAt: string;
  goalLessons: number;
  /** Lessons completed inside this occurrence's window. */
  progress: number;
  awarded: boolean;
  /**
   * No awardable entry left (every non-retired entry owned): the goal
   * awards nothing, so the client must not promise `entry`.
   */
  allOwned: boolean;
}
