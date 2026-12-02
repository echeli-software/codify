import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type {
  PetArtDef,
  PetAvailability,
  PetEventKey,
  PetFamily,
  PetOdds,
  PetRarity,
} from '@codify/domain';
import { API_CLIENT_CONFIG } from './api-config.js';
import { withIdempotency } from './idempotency.js';
import type { PetNames, PetWalletView, PetsOverview } from './pets.client.js';

export interface AdminPetCatalogEntry {
  key: string;
  no: number;
  rarity: PetRarity;
  family: PetFamily;
  event: PetEventKey | null;
  /** Null when the key is no longer in the code catalog. */
  names: PetNames | null;
  art: PetArtDef | null;
  /** From code (the catalog sync). */
  availability: PetAvailability;
  availabilityOverride: PetAvailability | null;
  /** `availabilityOverride ?? availability` — what nest rolls use. */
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

/** Omitted fields are left alone; null clears the override. */
export interface UpdatePetCatalogEntryBody {
  availabilityOverride?: PetAvailability | null;
  codexOrderOverride?: number | null;
}

export interface AdminPetEvent {
  key: PetEventKey;
  names: PetNames;
  entries: { key: string; names: PetNames; art: PetArtDef }[];
  /** The stored (first) window, half-open `[startsAt, endsAt)`, ISO. */
  startsAt: string;
  endsAt: string;
  /** The current or next yearly occurrence. */
  next: { startsAt: string; endsAt: string };
  goalLessons: number;
  isActive: boolean;
}

export interface UpdatePetEventBody {
  startsAt?: string;
  endsAt?: string;
  goalLessons?: number;
  isActive?: boolean;
}

/** A student's pets as they see them (owned, wallet, open nest…). */
export type AdminUserPets = PetsOverview;

export interface AdminPetWalletGrantBody {
  invites?: number;
  treats?: number;
}

export interface AdminPetWalletGrantResult {
  requested: { invites: number; treats: number };
  /** What the wallet cap let through. */
  granted: { invites: number; treats: number };
  /** A retry of an earlier request (same Idempotency-Key): nothing granted. */
  replayed: boolean;
  wallet: PetWalletView;
}

/**
 * Typed client for the pets admin endpoints (ADMIN only, audited;
 * `clearPetName` is open to SUPPORT too).
 */
@Injectable({ providedIn: 'root' })
export class AdminPetsClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);
  private get base() {
    return `${this.config.baseUrl}/admin`;
  }

  catalog(): Promise<AdminPetCatalog> {
    return firstValueFrom(
      this.http.get<AdminPetCatalog>(`${this.base}/pets/catalog`),
    );
  }

  updateCatalogEntry(
    key: string,
    body: UpdatePetCatalogEntryBody,
  ): Promise<AdminPetCatalogEntry> {
    return firstValueFrom(
      this.http.patch<AdminPetCatalogEntry>(
        `${this.base}/pets/catalog/${encodeURIComponent(key)}`,
        body,
      ),
    );
  }

  events(): Promise<AdminPetEvent[]> {
    return firstValueFrom(
      this.http.get<AdminPetEvent[]>(`${this.base}/pets/events`),
    );
  }

  updateEvent(key: string, body: UpdatePetEventBody): Promise<AdminPetEvent> {
    return firstValueFrom(
      this.http.patch<AdminPetEvent>(
        `${this.base}/pets/events/${encodeURIComponent(key)}`,
        body,
      ),
    );
  }

  userPets(userId: string): Promise<AdminUserPets> {
    return firstValueFrom(
      this.http.get<AdminUserPets>(
        `${this.base}/users/${encodeURIComponent(userId)}/pets`,
      ),
    );
  }

  /**
   * Capped by the wallet max; the student gets a PET_REWARD notice. Sent
   * with an Idempotency-Key, so a retried request grants once.
   */
  grantWallet(
    userId: string,
    body: AdminPetWalletGrantBody,
  ): Promise<AdminPetWalletGrantResult> {
    return firstValueFrom(
      this.http.post<AdminPetWalletGrantResult>(
        `${this.base}/users/${encodeURIComponent(userId)}/pets/wallet`,
        body,
        { context: withIdempotency() },
      ),
    );
  }

  /**
   * Clears a pet's nickname (moderation). The owner gets an inbox notice;
   * `cleared: false` when it had none.
   */
  clearPetName(
    userId: string,
    entryKey: string,
  ): Promise<{ ok: true; cleared: boolean }> {
    return firstValueFrom(
      this.http.delete<{ ok: true; cleared: boolean }>(
        `${this.base}/users/${encodeURIComponent(userId)}/pets/${encodeURIComponent(entryKey)}/name`,
      ),
    );
  }
}
