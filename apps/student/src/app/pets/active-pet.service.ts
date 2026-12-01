import { Injectable, computed, inject } from '@angular/core';
import { PetsClient, type PetView, type PetMood } from '@codify/api-client';
import { DEFAULT_SCENE_PET, type PetArt } from '@codify/avatar-art';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import type { CachedActivePet } from '../offline/identity-store.js';
import { NetworkStatusService } from '../offline/network-status.service.js';

export type ActivePet = CachedActivePet;

/**
 * The learner's active pet — beside the avatar and starring the spot
 * scenes (`SPOT_SCENE_PET`). It lives in the offline identity bundle, so
 * it shows offline: `IdentityCacheService.prime()` fills it from GET
 * /avatar, and `refresh()` (GET /pets) adds the mood and writes it back.
 * Changing the active pet is online-only; call `set()` with the result.
 */
@Injectable({ providedIn: 'root' })
export class ActivePetService {
  private readonly identity = inject(IdentityCacheService);
  private readonly pets = inject(PetsClient);
  private readonly network = inject(NetworkStatusService);

  /** The active pet, or null (none yet, or signed out). */
  readonly pet = computed<ActivePet | null>(
    () => this.identity.identity()?.activePet ?? null,
  );

  /** The pet the spot scenes draw: the active one, else the base Capybara. */
  readonly sceneArt = computed<PetArt>(
    () => this.pet()?.art ?? DEFAULT_SCENE_PET,
  );

  /** GET /pets → active pet + mood. Offline or failing: the cached pet stays. */
  async refresh(): Promise<void> {
    if (!this.network.online()) return;
    const userId = this.identity.identity()?.userId ?? null;
    try {
      const o = await this.pets.overview();
      // Signed out or switched user meanwhile: not this bundle's pet.
      if ((this.identity.identity()?.userId ?? null) !== userId) return;
      await this.set(o.active, o.mood);
    } catch {
      /* keep the cached pet */
    }
  }

  /** Records a new active pet (after adopting or choosing one). */
  async set(pet: PetView | null, mood?: PetMood): Promise<void> {
    const m = mood ?? this.pet()?.mood;
    const activePet: ActivePet | null = pet
      ? {
          art: pet.art,
          stage: pet.stage,
          nickname: pet.nickname,
          names: pet.names,
          ...(m ? { mood: m } : {}),
        }
      : null;
    await this.identity.patch({ activePet });
  }
}
