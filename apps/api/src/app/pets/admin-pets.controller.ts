import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import type { ApiUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import {
  AdminPetWalletGrantDto,
  UpdatePetCatalogEntryDto,
  UpdatePetEventDto,
  type AdminPetCatalog,
  type AdminPetCatalogEntry,
  type AdminPetEvent,
  type AdminPetWalletGrantResult,
  type AdminUserPets,
} from './admin-pets.dto.js';
import { AdminPetsService } from './admin-pets.service.js';

/**
 * Pets admin (ADMIN only, every mutation audited): catalog overrides,
 * event windows, a student's pets and a capped invite / treat grant.
 * Clearing a nickname is moderation, so SUPPORT may do it too (as from
 * the Reports queue).
 */
@Roles('ADMIN')
@Controller('admin')
export class AdminPetsController {
  constructor(private readonly admin: AdminPetsService) {}

  @Get('pets/catalog')
  catalog(): Promise<AdminPetCatalog> {
    return this.admin.catalog();
  }

  @Patch('pets/catalog/:key')
  updateCatalogEntry(
    @CurrentUser() actor: ApiUser,
    @Param('key') key: string,
    @Body() body: UpdatePetCatalogEntryDto,
  ): Promise<AdminPetCatalogEntry> {
    return this.admin.updateCatalogEntry(actor, key, body);
  }

  @Get('pets/events')
  events(): Promise<AdminPetEvent[]> {
    return this.admin.events();
  }

  @Patch('pets/events/:key')
  updateEvent(
    @CurrentUser() actor: ApiUser,
    @Param('key') key: string,
    @Body() body: UpdatePetEventDto,
  ): Promise<AdminPetEvent> {
    return this.admin.updateEvent(actor, key, body);
  }

  @Get('users/:id/pets')
  userPets(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<AdminUserPets> {
    return this.admin.userPets(id);
  }

  @Post('users/:id/pets/wallet')
  @HttpCode(201)
  grantWallet(
    @CurrentUser() actor: ApiUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AdminPetWalletGrantDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ): Promise<AdminPetWalletGrantResult> {
    // A retried POST (same key) is a replay: granted and audited once.
    return this.admin.grantWallet(actor, id, body, idempotencyKey);
  }

  @Delete('users/:id/pets/:key/name')
  @Roles('ADMIN', 'SUPPORT')
  clearPetName(
    @CurrentUser() actor: ApiUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('key') key: string,
  ): Promise<{ ok: true; cleared: boolean }> {
    return this.admin.clearPetName(actor, id, key);
  }
}
