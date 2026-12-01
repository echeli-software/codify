import { Injectable, NotFoundException } from '@nestjs/common';
import type { ClaimStarterPetResponse, StarterPetStatus } from './items.dto.js';

/**
 * The legacy onboarding starter kitten (a PET item) is gone with Pets 2.0 —
 * the starter nest replaces it. Until the old endpoints and the student
 * gift card are removed, the gift is never eligible and cannot be claimed.
 */
@Injectable()
export class StarterPetService {
  async status(): Promise<StarterPetStatus> {
    return { claimed: false, eligible: false, item: null, petName: null };
  }

  async claim(): Promise<ClaimStarterPetResponse> {
    throw new NotFoundException({
      code: 'starter_pet.unavailable',
      message: 'The starter pet is not available',
    });
  }
}
