import { Module } from '@nestjs/common';
import { NestsService } from './nests.service.js';
import { PetCatalogSyncService } from './pet-catalog-sync.service.js';
import { PetsController } from './pets.controller.js';
import { PetsService } from './pets.service.js';

/**
 * Pets 2.0 — collectible pets (catalog, nests, events). The wallet and the
 * study grants live in the global PetGrantsModule.
 */
@Module({
  controllers: [PetsController],
  providers: [PetCatalogSyncService, NestsService, PetsService],
  exports: [PetCatalogSyncService],
})
export class PetsModule {}
