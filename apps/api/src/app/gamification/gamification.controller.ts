import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import { SavingsGoalService } from '../items/savings-goal.service.js';
import { GamificationService } from './gamification.service.js';

/**
 * Read-only gamification snapshot for the student app header + boot
 * reconcile (XP/level/coins/streak). All earning happens server-side via
 * the reward pipeline; this is display state only.
 */
@Controller('gamification')
export class GamificationController {
  constructor(
    private readonly gamification: GamificationService,
    private readonly goals: SavingsGoalService,
  ) {}

  @Roles('STUDENT')
  @Get('summary')
  async summary(@CurrentUser() actor: ApiUser) {
    const [summary, goal] = await Promise.all([
      this.gamification.getSummary(actor.userId),
      this.goals.state(actor.userId),
    ]);
    return { ...summary, ...goal };
  }
}
