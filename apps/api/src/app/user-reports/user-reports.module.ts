import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PetsModule } from '../pets/pets.module.js';
import { AdminUserReportsController } from './admin-user-reports.controller.js';
import { UserReportsController } from './user-reports.controller.js';
import { UserReportsService } from './user-reports.service.js';

/**
 * Reports of display names and pet nicknames, and the staff queue that
 * acts on them (spec §8). PetsModule: nickname clears go through
 * AdminPetsService. NotificationsModule: the neutral inbox notices.
 */
@Module({
  imports: [PetsModule, NotificationsModule],
  controllers: [UserReportsController, AdminUserReportsController],
  providers: [UserReportsService],
})
export class UserReportsModule {}
