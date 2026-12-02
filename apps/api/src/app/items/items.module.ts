import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Day2PetPushService } from './day2-pet-push.service.js';
import { ItemDropsController } from './item-drops.controller.js';
import { ItemDropsService } from './item-drops.service.js';
import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';

@Module({
  imports: [NotificationsModule, IdentityModule],
  controllers: [ItemsController, ItemDropsController],
  providers: [ItemsService, ItemDropsService, Day2PetPushService],
  exports: [ItemsService],
})
export class ItemsModule {}
