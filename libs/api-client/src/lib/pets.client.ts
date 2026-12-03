import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type {
  PetArtDef,
  PetAvailability,
  PetEventKey,
  PetFamily,
  PetLocale,
  PetOdds,
  PetRarity,
} from '@codify/domain';
import { API_CLIENT_CONFIG } from './api-config.js';
import { withIdempotency } from './idempotency.js';
import type { UnlockedBadge } from './progress.client.js';

export type PetSource = 'STARTER_NEST' | 'NEST' | 'EVENT' | 'ADMIN_GRANT';
export type PetStage = 'baby' | 'teen' | 'adult';
export type PetMood = 'happy' | 'sleepy';
export type NestKind = 'starter' | 'invite' | 'treat';
export type PetNames = Record<PetLocale, string>;

/** The compact active pet on the portrait and public profile. */
export interface PublicPet {
  art: PetArtDef;
  stage: PetStage;
  nickname: string | null;
  names: PetNames;
}

export interface PetView {
  key: string;
  nickname: string | null;
  source: PetSource;
  adoptedAt: string;
  stage: PetStage;
  xp: number;
  /** Catalog art, with the equipped accessory applied. */
  art: PetArtDef;
  rarity: PetRarity;
  family: PetFamily;
  names: PetNames;
  accessoryItemId: string | null;
}

/** A family badge an adoption unlocked, with the flat reward it paid. */
export interface AdoptedFamilyBadge extends UnlockedBadge {
  reward?: { xp: number; coins: number };
}

/** Adoption result: the new pet, plus a family badge it completed. */
export interface AdoptPetResponse extends PetView {
  /** `pet-family-<family>` when this adoption completed the family. */
  badgesUnlocked: AdoptedFamilyBadge[];
}

/** An active or upcoming (≤ 30 days) pet event occurrence (GET /pets/events). */
export interface PetEvent {
  key: PetEventKey;
  names: PetNames;
  /** The pet this occurrence awards (or awarded, when `awarded`). */
  entry: { key: string; art: PetArtDef; names: PetNames };
  /** Half-open window `[startsAt, endsAt)`, ISO. */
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

export interface NestCandidate {
  key: string;
  rarity: PetRarity;
  names: PetNames;
  art: PetArtDef;
}

export interface NestView {
  id: string;
  kind: NestKind;
  /** Always revealed (no closed-box visuals). */
  candidates: NestCandidate[];
  rerollUsed: boolean;
  /** Odds are always shown to the student. */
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
  /** Pet XP where the teen and adult stages start (the XP bar). */
  stageXp: { teen: number; adult: number };
  /** Nest odds, always shown (both columns, before any nest is open). */
  odds: { invite: PetOdds; treat: PetOdds };
  /** Nests without a RARE+ before one is guaranteed (the pity line). */
  pityThreshold: number;
}

export interface PetCatalogEntry {
  key: string;
  no: number;
  rarity: PetRarity;
  availability: PetAvailability;
  family: PetFamily;
  event?: PetEventKey;
  /** Returned for unowned entries too; hiding them ("???") is a UI rule. */
  names: PetNames;
  /** Returned for every entry; the client renders silhouettes for unowned ones. */
  art: PetArtDef;
  codexOrder: number;
  /** When the entry shipped, ISO (the codex "Novo" badge). */
  releasedAt: string;
  owned: boolean;
}

export interface PetCatalog {
  version: number;
  entries: PetCatalogEntry[];
}

/** `code` of a 4xx from the pets endpoints (ProblemDetails `code`). */
export type PetsErrorCode =
  | 'pets.nest_open'
  | 'pets.no_invite'
  | 'pets.no_treat'
  | 'pets.collection_complete'
  | 'pets.starter_used'
  | 'pets.starter_ineligible'
  | 'pets.no_open_nest'
  | 'pets.reroll_used'
  | 'pets.not_a_candidate'
  | 'pets.already_owned'
  | 'pets.not_owned'
  | 'pets.mentor_adult'
  | 'pets.accessory_slot_taken'
  | 'pets.accessory_not_owned'
  | 'pets.not_an_accessory';

/**
 * Typed client for Pets 2.0 (student). Nest actions, adoption, naming and
 * the active pet are online-only.
 */
@Injectable({ providedIn: 'root' })
export class PetsClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);
  private get base() {
    return `${this.config.baseUrl}/pets`;
  }

  overview(): Promise<PetsOverview> {
    return firstValueFrom(this.http.get<PetsOverview>(this.base));
  }

  catalog(): Promise<PetCatalog> {
    return firstValueFrom(this.http.get<PetCatalog>(`${this.base}/catalog`));
  }

  /** Active events and those starting within 30 days, with my progress. */
  events(): Promise<PetEvent[]> {
    return firstValueFrom(this.http.get<PetEvent[]>(`${this.base}/events`));
  }

  /** Spends an invite (and a treat with `useTreat`). */
  openNest(opts: { useTreat?: boolean } = {}): Promise<NestView> {
    return firstValueFrom(
      this.http.post<NestView>(
        `${this.base}/nests`,
        opts.useTreat ? { useTreat: true } : {},
        { context: withIdempotency() },
      ),
    );
  }

  /** The free starter nest (once, after the first completed lesson). */
  openStarterNest(): Promise<NestView> {
    return firstValueFrom(
      this.http.post<NestView>(
        `${this.base}/starter-nest`,
        {},
        { context: withIdempotency() },
      ),
    );
  }

  currentNest(): Promise<NestView | null> {
    return firstValueFrom(
      this.http.get<NestView | null>(`${this.base}/nests/current`),
    );
  }

  /** One free reroll per nest. */
  reroll(): Promise<NestView> {
    return firstValueFrom(
      this.http.post<NestView>(
        `${this.base}/nests/current/reroll`,
        {},
        { context: withIdempotency() },
      ),
    );
  }

  adopt(key: string, nickname?: string | null): Promise<AdoptPetResponse> {
    return firstValueFrom(
      this.http.post<AdoptPetResponse>(
        `${this.base}/nests/current/adopt`,
        nickname ? { key, nickname } : { key },
        { context: withIdempotency() },
      ),
    );
  }

  setActive(key: string): Promise<{ active: PetView }> {
    return firstValueFrom(
      this.http.put<{ active: PetView }>(
        `${this.base}/${encodeURIComponent(key)}/active`,
        {},
      ),
    );
  }

  /**
   * Chooses which non-adult pet grows once the active pet is adult; null
   * returns to the automatic pick. 400 `pets.mentor_adult` for an adult pet.
   */
  setMentored(key: string | null): Promise<PetsOverview> {
    return firstValueFrom(
      this.http.put<PetsOverview>(`${this.base}/mentored`, { key }),
    );
  }

  /** Trimmed to 30 characters server-side; null or blank clears the name. */
  rename(key: string, name: string | null): Promise<PetView> {
    return firstValueFrom(
      this.http.put<PetView>(`${this.base}/${encodeURIComponent(key)}/name`, {
        name,
      }),
    );
  }

  /**
   * The pet wears an owned PET_ACCESSORY item; null takes it off. Only pets
   * with no built-in accessory (400 `pets.accessory_slot_taken`).
   */
  setAccessory(key: string, itemId: string | null): Promise<PetView> {
    return firstValueFrom(
      this.http.put<PetView>(
        `${this.base}/${encodeURIComponent(key)}/accessory`,
        { itemId },
      ),
    );
  }
}
