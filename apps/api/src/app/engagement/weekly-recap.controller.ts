import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import {
  WeeklyRecapService,
  type WeeklyRecapView,
} from './weekly-recap.service.js';

@Controller('me/weekly-recap')
export class WeeklyRecapController {
  constructor(private readonly recap: WeeklyRecapService) {}

  /**
   * The caller's last full week, with the same numbers as the recap email
   * and whatever their email settings. 204 when they studied nothing.
   */
  @Get()
  async lastWeek(
    @CurrentUser() actor: ApiUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<WeeklyRecapView | undefined> {
    const view = await this.recap.forUser(actor.userId);
    if (!view) {
      res.status(204);
      return undefined;
    }
    return view;
  }
}
