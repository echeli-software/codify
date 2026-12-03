import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_CLIENT_CONFIG } from './api-config.js';
import { withIdempotency } from './idempotency.js';
import type { EquippedRef } from './items.client.js';
import type { PetArtDef, IdentityColorKey } from '@codify/domain';
import type { PetNames, PetStage, PublicPet } from './pets.client.js';

/** The slots the identity API equips. */
export type IdentitySlot = 'FRAME' | 'BACKGROUND' | 'EMOTE';

/** Every identity slot, in display order (frame, habitat, trick). */
export const IDENTITY_SLOTS: readonly IdentitySlot[] = [
  'FRAME',
  'BACKGROUND',
  'EMOTE',
];

/** True for an item slot the identity API equips. */
export function isIdentitySlot(slot: string): slot is IdentitySlot {
  return (IDENTITY_SLOTS as readonly string[]).includes(slot);
}

export type { IdentityColorKey };

/** An equipped cosmetic token, plus its image URL for an uploaded sprite. */
export interface PublicCosmeticRef {
  spriteAssetId: string;
  spriteUrl: string | null;
}

/**
 * How other users are shown (league, friends, profile, report queue). No
 * catalog key, rarity, nickname or XP; `color` is resolved.
 */
export interface PublicIdentity {
  displayName: string;
  /**
   * `names` is the public name: the bare species noun ("Owl", "Coruja") or a
   * monster's invented name, never the entry name with its rarity, material,
   * event or country word. The admin Reports queue gets the full entry names.
   */
  pet: { art: PetArtDef; stage: PetStage; names: PetNames } | null;
  frame: PublicCosmeticRef | null;
  background: PublicCosmeticRef | null;
  color: IdentityColorKey;
}

/** GET /me/identity: the owner's own identity (nickname kept, colour as stored). */
export interface MeIdentity {
  displayName: string;
  pet: PublicPet | null;
  equipped: Partial<Record<IdentitySlot, EquippedRef>>;
  /** The stored key; null resolves to the per-user default client-side. */
  color: IdentityColorKey | null;
  /** A queued (clientTimestamp) write lost to a newer change; nothing changed. */
  stale?: true;
}

/** Offline replay of an identity edit: last-write-wins by device time. */
export interface IdentityWriteOptions {
  /** ISO-8601 device time of the edit. */
  clientTimestamp?: string;
  /** Pins the Idempotency-Key (the queued event's clientEventId). */
  idempotencyKey?: string;
}

/** Typed client for /api/me/identity. */
@Injectable({ providedIn: 'root' })
export class IdentityClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);
  private get base() {
    return `${this.config.baseUrl}/me/identity`;
  }

  get(): Promise<MeIdentity> {
    return firstValueFrom(this.http.get<MeIdentity>(this.base));
  }

  /** Equip an owned item (null unequips). 403 not owned, 404 `identity.item_gone`. */
  equip(
    slot: IdentitySlot,
    itemId: string | null,
    opts: IdentityWriteOptions = {},
  ): Promise<MeIdentity> {
    return firstValueFrom(
      this.http.put<MeIdentity>(
        `${this.base}/equip`,
        opts.clientTimestamp
          ? { slot, itemId, clientTimestamp: opts.clientTimestamp }
          : { slot, itemId },
        { context: withIdempotency(undefined, opts.idempotencyKey) },
      ),
    );
  }

  setColor(color: IdentityColorKey | null): Promise<MeIdentity> {
    return firstValueFrom(
      this.http.put<MeIdentity>(
        `${this.base}/color`,
        { color },
        { context: withIdempotency() },
      ),
    );
  }
}
