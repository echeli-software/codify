import { Injectable, computed, inject } from '@angular/core';
import {
  PetsClient,
  type PetView,
  type PetMood,
  type PetsOverview,
} from '@codify/api-client';
import { DEFAULT_SCENE_PET, type PetArt } from '@codify/avatar-art';
import { localDateKey } from '@codify/domain';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import type { CachedActivePet } from '../offline/identity-store.js';
import { NetworkStatusService } from '../offline/network-status.service.js';

export type ActivePet = CachedActivePet;

/** How long a fetched overview is reused by {@link ActivePetService.overview}. */
export const OVERVIEW_REUSE_MS = 10_000;

/** The device-local calendar day, YYYY-MM-DD. */
export function deviceDay(at = new Date()): string {
  let tz: string | undefined;
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    tz = undefined;
  }
  return localDateKey(at, tz);
}

/**
 * A cached mood is "today's" only on the day it was read: "happy" means
 * "studied today", so a mood from another day (or of unknown date) shows
 * as sleepy until GET /pets says otherwise.
 */
export function currentMood(
  pet: Pick<CachedActivePet, 'mood' | 'moodDate'>,
  today = deviceDay(),
): PetMood | undefined {
  if (!pet.mood) return undefined;
  return pet.moodDate === today ? pet.mood : 'sleepy';
}

/**
 * The learner's active pet — the face of every own portrait and the star
 * of the spot scenes (`SPOT_SCENE_PET`). It lives in the offline identity bundle, so
 * it shows offline: `IdentityCacheService.prime()` fills it from GET
 * /me/identity, and `refresh()` (GET /pets) adds the mood (and its day) and
 * writes it back. Changing the active pet is online-only; call `set()`
 * with the result.
 *
 * It also shares GET /pets with Today's other pet UI (the starter nest
 * prompt): concurrent callers get one request, see {@link overview}.
 */
@Injectable({ providedIn: 'root' })
export class ActivePetService {
  private readonly identity = inject(IdentityCacheService);
  private readonly pets = inject(PetsClient);
  private readonly network = inject(NetworkStatusService);

  private inflight: Promise<PetsOverview | null> | null = null;
  private last: {
    userId: string | null;
    at: number;
    value: PetsOverview;
  } | null = null;

  /** The active pet, or null (none yet, or signed out). */
  readonly pet = computed<ActivePet | null>(() => {
    const p = this.identity.identity()?.activePet ?? null;
    if (!p?.mood) return p;
    const mood = currentMood(p);
    return mood === p.mood ? p : { ...p, mood };
  });

  /** The pet the spot scenes draw: the active one, else the base Capybara. */
  readonly sceneArt = computed<PetArt>(
    () => this.pet()?.art ?? DEFAULT_SCENE_PET,
  );

  /**
   * GET /pets → active pet + mood; returns the overview. Calls made while
   * one is in flight share it. Offline or failing: null, the cached pet
   * stays.
   */
  refresh(): Promise<PetsOverview | null> {
    if (!this.network.online()) return Promise.resolve(null);
    this.inflight ??= this.fetch().finally(() => (this.inflight = null));
    return this.inflight;
  }

  /**
   * The overview without a second request: the one in flight, or one this
   * user fetched in the last `maxAgeMs`; else a fresh {@link refresh}.
   */
  overview(maxAgeMs = OVERVIEW_REUSE_MS): Promise<PetsOverview | null> {
    if (this.inflight) return this.inflight;
    const last = this.cached();
    if (last && Date.now() - last.at < maxAgeMs)
      return Promise.resolve(last.value);
    return this.refresh();
  }

  /** The last overview fetched for the current user (any age), or null. */
  lastOverview(): PetsOverview | null {
    return this.cached()?.value ?? null;
  }

  /** Records a new active pet (after adopting or choosing one). */
  async set(pet: PetView | null, mood?: PetMood): Promise<void> {
    const prev = this.identity.identity()?.activePet;
    const m = mood ?? prev?.mood;
    const day = mood ? deviceDay() : prev?.moodDate;
    const activePet: ActivePet | null = pet
      ? {
          art: pet.art,
          stage: pet.stage,
          nickname: pet.nickname,
          names: pet.names,
          ...(m ? { mood: m } : {}),
          ...(m && day ? { moodDate: day } : {}),
        }
      : null;
    await this.identity.patch({ activePet });
  }

  private cached() {
    const userId = this.identity.identity()?.userId ?? null;
    return this.last && this.last.userId === userId ? this.last : null;
  }

  private async fetch(): Promise<PetsOverview | null> {
    const userId = this.identity.identity()?.userId ?? null;
    try {
      const o = await this.pets.overview();
      // Signed out or switched user meanwhile: not this bundle's pet. Not so
      // when there was no bundle yet: on a reload it loads during the request.
      const now = this.identity.identity()?.userId ?? null;
      if (userId !== null && now !== userId) return null;
      this.last = { userId: now, at: Date.now(), value: o };
      await this.set(o.active, o.mood);
      return o;
    } catch {
      /* keep the cached pet */
      return null;
    }
  }
}
