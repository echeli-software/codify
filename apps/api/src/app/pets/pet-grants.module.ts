import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PetEventsService } from './pet-events.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';

/**
 * Pet wallet + grants + events + family badges, split from PetsModule so
 * the reward hot paths (GamificationService, ProgressService,
 * LeaguesService — all global) can inject them without a module cycle.
 * Depends only on Prisma, GamificationConfigService, BadgesService (all
 * global) and notifications.
 */
@Global()
@Module({
  imports: [NotificationsModule],
  providers: [
    PetWalletService,
    PetGrantsService,
    PetFamilyBadgesService,
    PetEventsService,
  ],
  exports: [
    PetWalletService,
    PetGrantsService,
    PetFamilyBadgesService,
    PetEventsService,
  ],
})
export class PetGrantsModule {}
