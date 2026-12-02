import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { ApiUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import {
  ListUserReportsQueryDto,
  ResolveUserReportDto,
  type AdminUserReportPage,
  type ResolveUserReportResult,
} from './user-reports.dto.js';
import { UserReportsService } from './user-reports.service.js';

/**
 * Staff Reports queue (ADMIN and SUPPORT, every action audited). Lives at
 * `admin/user-reports`: `admin/reports` is the analytics reports API.
 */
@Roles('ADMIN', 'SUPPORT')
@Controller('admin')
export class AdminUserReportsController {
  constructor(private readonly reports: UserReportsService) {}

  @Get('user-reports')
  list(@Query() query: ListUserReportsQueryDto): Promise<AdminUserReportPage> {
    return this.reports.list(query);
  }

  @Post('user-reports/:id/resolve')
  @HttpCode(200)
  resolve(
    @CurrentUser() actor: ApiUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ResolveUserReportDto,
  ): Promise<ResolveUserReportResult> {
    return this.reports.resolve(actor, id, body.action, {
      ...(body.petKey ? { petKey: body.petKey } : {}),
    });
  }

  @Put('users/:id/display-name/reset')
  @Roles('ADMIN', 'SUPPORT')
  resetDisplayName(
    @CurrentUser() actor: ApiUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ ok: true; displayName: string }> {
    return this.reports.resetDisplayName(actor, id);
  }
}
