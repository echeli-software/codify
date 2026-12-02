import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import { Roles } from '../auth/roles.decorator.js';
import { validateClientTimestamp } from '../progress/progress.service.js';
import {
  EquipIdentityDto,
  SetIdentityColorDto,
  type MeIdentity,
} from './identity.dto.js';
import { IdentityService } from './identity.service.js';

/** The student's own identity: active pet, equipped cosmetics, colour. */
@Controller('me/identity')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Roles('STUDENT')
  @Get()
  get(@CurrentUser() actor: ApiUser): Promise<MeIdentity> {
    return this.identity.get(actor.userId);
  }

  @Roles('STUDENT')
  @Put('equip')
  equip(
    @CurrentUser() actor: ApiUser,
    @Body() body: EquipIdentityDto,
  ): Promise<MeIdentity> {
    return this.identity.equip(
      actor.userId,
      body.slot,
      body.itemId ?? null,
      validateClientTimestamp(body.clientTimestamp),
    );
  }

  @Roles('STUDENT')
  @Put('color')
  setColor(
    @CurrentUser() actor: ApiUser,
    @Body() body: SetIdentityColorDto,
  ): Promise<MeIdentity> {
    return this.identity.setColor(actor.userId, body.color);
  }
}
