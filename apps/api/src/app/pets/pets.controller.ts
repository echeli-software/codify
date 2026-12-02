import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import { RewardThrottle } from '../common/throttling/throttle.decorators.js';
import { NestsService } from './nests.service.js';
import { PetEventsService } from './pet-events.service.js';
import { PetsService } from './pets.service.js';
import {
  AdoptPetDto,
  type AdoptPetResponse,
  NamePetDto,
  OpenNestDto,
  SetMentoredPetDto,
  SetPetAccessoryDto,
  type NestView,
  type PetCatalogResponse,
  type PetEventView,
  type PetView,
  type PetsOverview,
  type SetActivePetResponse,
} from './pets.dto.js';

/**
 * Pets 2.0 (student): collection, codex, adoption nests, active pet, names.
 * Nest actions are online-only; clients send an Idempotency-Key on POSTs
 * (api-client `withIdempotency`), and the server-side state checks (one OPEN
 * nest, reroll once, adopt resolves) make a replay a 4xx, never a double spend.
 */
@Controller('pets')
export class PetsController {
  constructor(
    private readonly pets: PetsService,
    private readonly nests: NestsService,
    private readonly events: PetEventsService,
  ) {}

  @Roles('STUDENT')
  @Get()
  overview(@CurrentUser() actor: ApiUser): Promise<PetsOverview> {
    return this.pets.overview(actor.userId);
  }

  @Roles('STUDENT')
  @Get('catalog')
  catalog(@CurrentUser() actor: ApiUser): Promise<PetCatalogResponse> {
    return this.pets.catalog(actor.userId);
  }

  /** Active events and those starting within 30 days, with my progress. */
  @Roles('STUDENT')
  @Get('events')
  listEvents(@CurrentUser() actor: ApiUser): Promise<PetEventView[]> {
    return this.events.list(actor.userId);
  }

  @RewardThrottle()
  @Roles('STUDENT')
  @Post('nests')
  @HttpCode(201)
  openNest(
    @CurrentUser() actor: ApiUser,
    @Body() body: OpenNestDto,
  ): Promise<NestView> {
    return this.nests.open(actor.userId, { useTreat: body?.useTreat === true });
  }

  @RewardThrottle()
  @Roles('STUDENT')
  @Post('starter-nest')
  @HttpCode(201)
  openStarterNest(@CurrentUser() actor: ApiUser): Promise<NestView> {
    return this.nests.openStarter(actor.userId);
  }

  @Roles('STUDENT')
  @Get('nests/current')
  currentNest(@CurrentUser() actor: ApiUser): Promise<NestView | null> {
    return this.nests.current(actor.userId);
  }

  @RewardThrottle()
  @Roles('STUDENT')
  @Post('nests/current/reroll')
  @HttpCode(200)
  reroll(@CurrentUser() actor: ApiUser): Promise<NestView> {
    return this.nests.reroll(actor.userId);
  }

  @RewardThrottle()
  @Roles('STUDENT')
  @Post('nests/current/adopt')
  @HttpCode(201)
  adopt(
    @CurrentUser() actor: ApiUser,
    @Body() body: AdoptPetDto,
  ): Promise<AdoptPetResponse> {
    return this.nests.adopt(actor.userId, body);
  }

  /** Growth target once the active pet is adult (null = automatic). */
  @Roles('STUDENT')
  @Put('mentored')
  setMentored(
    @CurrentUser() actor: ApiUser,
    @Body() body: SetMentoredPetDto,
  ): Promise<PetsOverview> {
    return this.pets.setMentored(actor.userId, body.key);
  }

  @Roles('STUDENT')
  @Put(':key/active')
  setActive(
    @CurrentUser() actor: ApiUser,
    @Param('key') key: string,
  ): Promise<SetActivePetResponse> {
    return this.pets.setActive(actor.userId, key);
  }

  @Roles('STUDENT')
  @Put(':key/name')
  rename(
    @CurrentUser() actor: ApiUser,
    @Param('key') key: string,
    @Body() body: NamePetDto,
  ): Promise<PetView> {
    return this.pets.rename(actor.userId, key, body.name);
  }

  /** The pet wears an owned shop accessory (null takes it off). */
  @Roles('STUDENT')
  @Put(':key/accessory')
  setAccessory(
    @CurrentUser() actor: ApiUser,
    @Param('key') key: string,
    @Body() body: SetPetAccessoryDto,
  ): Promise<PetView> {
    return this.pets.setAccessory(actor.userId, key, body.itemId ?? null);
  }
}
