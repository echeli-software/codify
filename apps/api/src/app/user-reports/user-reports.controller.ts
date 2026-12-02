import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import type { ApiUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ReportUserDto } from './user-reports.dto.js';
import { UserReportsService } from './user-reports.service.js';

/**
 * A learner reports another user's display name or pet nickname (spec §8).
 * The client sends an Idempotency-Key; the open-report unique index is what
 * makes a repeat a no-op, so a retry, double tap or second tab is safe.
 */
@Controller('users')
export class UserReportsController {
  constructor(private readonly reports: UserReportsService) {}

  @Roles('STUDENT')
  @Post(':id/report')
  @HttpCode(200)
  report(
    @CurrentUser() actor: ApiUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReportUserDto,
  ): Promise<{ ok: true }> {
    return this.reports.report(actor.userId, id, body.reason);
  }
}
