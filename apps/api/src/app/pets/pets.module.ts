import { Module } from '@nestjs/common';
import { NestsService } from './nests.service.js';
import { PetCatalogSyncService } from './pet-catalog-sync.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { PetsController } from './pets.controller.js';
import { PetsService } from './pets.service.js';

/** Pets 2.0 — collectible pets (catalog, nests, wallet, events). */
@Module({
  controllers: [PetsController],
  providers: [
    PetCatalogSyncService,
    PetWalletService,
    NestsService,
    PetsService,
  ],
  exports: [PetCatalogSyncService, PetWalletService],
})
export class PetsModule {}
