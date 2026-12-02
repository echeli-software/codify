import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AdminPetsController } from './admin-pets.controller.js';
import { AdminPetsService } from './admin-pets.service.js';
import { NestsService } from './nests.service.js';
import { PetCatalogSyncService } from './pet-catalog-sync.service.js';
import { PetsController } from './pets.controller.js';
import { PetsService } from './pets.service.js';

/**
 * Pets 2.0 — collectible pets (catalog, nests, events). The wallet and the
 * study grants live in the global PetGrantsModule.
 */
@Module({
  // NotificationsModule: the owner's notice when staff clear a nickname.
  imports: [NotificationsModule],
  controllers: [PetsController, AdminPetsController],
  providers: [
    PetCatalogSyncService,
    NestsService,
    PetsService,
    AdminPetsService,
  ],
  // AdminPetsService: the Reports queue clears nicknames through it.
  exports: [PetCatalogSyncService, AdminPetsService],
})
export class PetsModule {}
