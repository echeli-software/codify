import { Injectable, NotFoundException } from '@nestjs/common';
import type { PetNameResponse } from './items.dto.js';

/**
 * Legacy naming of PET items. There are no PET items since Pets 2.0 (pets
 * are PetInstance rows, named through the pets API), so every rename is
 * `pet.not_owned` until the endpoint is removed.
 */
@Injectable()
export class PetNamesService {
  async rename(): Promise<PetNameResponse> {
    throw new NotFoundException({
      code: 'pet.not_owned',
      message: 'You do not own this pet',
    });
  }
}
