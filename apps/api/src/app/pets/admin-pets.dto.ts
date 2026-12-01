import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import type {
  PetArtDef,
  PetAvailability,
  PetEventKey,
  PetFamily,
  PetOdds,
  PetRarity,
} from '@codify/domain';
import type { PetNames, PetsOverview } from './pets.dto.js';

export const PET_AVAILABILITIES: readonly PetAvailability[] = [
  'NEST',
  'TREAT_ONLY',
  'EVENT',
  'RETIRED',
];

/** Most invites / treats one admin grant may ask for (the wallet caps it). */
export const ADMIN_PET_GRANT_MAX = 3;

// ─── Requests ────────────────────────────────────────────────────────────

/** Omitted fields are left as they are; null clears the override. */
export class UpdatePetCatalogEntryDto {
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsIn(PET_AVAILABILITIES)
  availabilityOverride?: PetAvailability | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsInt()
  @Min(1)
  @Max(100_000)
  codexOrderOverride?: number | null;
}

/** Omitted fields are left as they are; the window is checked merged. */
export class UpdatePetEventDto {
  @IsOptional()
  @IsISO8601({ strict: true })
  startsAt?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  endsAt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  goalLessons?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AdminPetWalletGrantDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ADMIN_PET_GRANT_MAX)
  invites?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(ADMIN_PET_GRANT_MAX)
  treats?: number;
}

// ─── Responses ───────────────────────────────────────────────────────────

export interface AdminPetCatalogEntry {
  key: string;
  no: number;
  rarity: PetRarity;
  family: PetFamily;
  event: PetEventKey | null;
  /** Null when the key is no longer in the code catalog (no art). */
  names: PetNames | null;
  art: PetArtDef | null;
  /** From code (the catalog sync). */
  availability: PetAvailability;
  availabilityOverride: PetAvailability | null;
  /** `availabilityOverride ?? availability` — what rolls use. */
  effectiveAvailability: PetAvailability;
  codexOrder: number;
  codexOrderOverride: number | null;
  releasedAt: string;
}

export interface AdminPetCatalog {
  entries: AdminPetCatalogEntry[];
  /** Read-only here; edited on the gamification config page. */
  odds: { invite: PetOdds; treat: PetOdds; starter: PetOdds };
  pityThreshold: number;
  maxInvites: number;
  maxTreats: number;
}

export interface AdminPetEvent {
  key: PetEventKey;
  names: PetNames;
  entries: { key: string; names: PetNames; art: PetArtDef }[];
  /** The stored (first) window, half-open `[startsAt, endsAt)`, ISO. */
  startsAt: string;
  endsAt: string;
  /** The current or next yearly occurrence, ISO. */
  next: { startsAt: string; endsAt: string };
  goalLessons: number;
  isActive: boolean;
}

/** GET /admin/users/:id/pets: the student's own pets overview. */
export type AdminUserPets = PetsOverview;

export interface AdminPetWalletGrantResult {
  requested: { invites: number; treats: number };
  /** What the wallet cap let through. */
  granted: { invites: number; treats: number };
  /** A retry of an earlier request (same Idempotency-Key): nothing granted. */
  replayed: boolean;
  wallet: {
    invites: number;
    treats: number;
    maxInvites: number;
    maxTreats: number;
  };
}
