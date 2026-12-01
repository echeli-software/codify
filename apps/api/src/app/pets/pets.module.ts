import { Module } from '@nestjs/common';
import { PetCatalogSyncService } from './pet-catalog-sync.service.js';

/** Pets 2.0 — collectible pets (catalog, nests, wallet, events). */
@Module({
  providers: [PetCatalogSyncService],
  exports: [PetCatalogSyncService],
})
export class PetsModule {}
