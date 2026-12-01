import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';

/**
 * Pet wallet + grants, split from PetsModule so the reward hot paths
 * (GamificationService, ProgressService, LeaguesService — all global) can
 * inject PetGrantsService without a module cycle. Depends only on Prisma,
 * GamificationConfigService (both global) and notifications.
 */
@Global()
@Module({
  imports: [NotificationsModule],
  providers: [PetWalletService, PetGrantsService],
  exports: [PetWalletService, PetGrantsService],
})
export class PetGrantsModule {}
