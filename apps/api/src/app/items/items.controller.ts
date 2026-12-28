import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import { ItemsService, itemAuditSnapshot } from './items.service.js';
import {
  SavingsGoalService,
  type SavingsGoal,
} from './savings-goal.service.js';
import {
  CreateItemCategoryDto,
  CreateItemDto,
  PurchaseDto,
  SavingsGoalDto,
  ShopQueryDto,
  UpdateItemDto,
  type InventoryItem,
  type ItemResponse,
  type PurchaseResponse,
  type ShopItem,
} from './items.dto.js';
import { RewardThrottle } from '../common/throttling/throttle.decorators.js';
import { RequireFeature } from '../flags/feature.guard.js';

/**
 * Shop + inventory (student) and item/category management (admin). Identity
 * equips are `/me/identity` (IdentityController).
 */
@Controller()
export class ItemsController {
  constructor(
    private readonly items: ItemsService,
    private readonly audit: AuditService,
    private readonly goals: SavingsGoalService,
  ) {}

  // ─── Student ───────────────────────────────────────────────────────────

  @Roles('STUDENT')
  @RequireFeature('shop.enabled')
  @Get('shop')
  shop(
    @CurrentUser() actor: ApiUser,
    @Query() query: ShopQueryDto,
  ): Promise<ShopItem[]> {
    return this.items.shop(actor.userId, query);
  }

  @RewardThrottle()
  @Roles('STUDENT')
  @RequireFeature('shop.enabled')
  @Post('shop/:id/purchase')
  @HttpCode(201)
  async purchase(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Body() body: PurchaseDto,
    @Req() req: Request,
  ): Promise<PurchaseResponse> {
    const res = await this.items.purchase(actor.userId, id, {
      equip: body?.equip,
    });
    void this.audit.record(actor, {
      action: 'shop.purchase',
      entity: 'Item',
      entityId: id,
      diff: {
        costCoins: res.item.costCoins,
        balanceAfter: res.coins,
        equipped: res.equipped,
      },
      ip: req.ip ?? null,
      userAgent: (req.headers['user-agent'] as string) ?? null,
    });
    return res;
  }

  /**
   * Save for one item (docs/08 §7); replaces the goal before it. 404 unknown
   * or retired, 409 already owned, 403 level or premium, 400 sale closed.
   * Read back in `GET /gamification/summary`.
   */
  @Roles('STUDENT')
  @RequireFeature('shop.enabled')
  @Put('shop/goal')
  setGoal(
    @CurrentUser() actor: ApiUser,
    @Body() body: SavingsGoalDto,
  ): Promise<SavingsGoal> {
    return this.goals.set(actor.userId, body.itemId);
  }

  @Roles('STUDENT')
  @RequireFeature('shop.enabled')
  @Delete('shop/goal/:itemId')
  @HttpCode(204)
  clearGoal(
    @CurrentUser() actor: ApiUser,
    @Param('itemId') itemId: string,
  ): Promise<void> {
    return this.goals.clear(actor.userId, itemId);
  }

  @Roles('STUDENT')
  @Get('inventory')
  inventory(@CurrentUser() actor: ApiUser): Promise<InventoryItem[]> {
    return this.items.inventory(actor.userId);
  }

  // ─── Admin ─────────────────────────────────────────────────────────────

  @Roles('ADMIN')
  @Get('item-categories')
  listCategories() {
    return this.items.listCategories();
  }

  @Roles('ADMIN')
  @Post('item-categories')
  createCategory(@Body() body: CreateItemCategoryDto) {
    return this.items.createCategory(body);
  }

  @Roles('ADMIN')
  @Get('items')
  listItems(): Promise<ItemResponse[]> {
    return this.items.listItems();
  }

  @Roles('ADMIN')
  @Post('items')
  async createItem(
    @CurrentUser() actor: ApiUser,
    @Body() body: CreateItemDto,
  ): Promise<ItemResponse> {
    const created = await this.items.createItem(body);
    void this.audit.record(actor, {
      action: 'item.create',
      entity: 'Item',
      entityId: created.id,
      after: itemAuditSnapshot(created),
    });
    return created;
  }

  @Roles('ADMIN')
  @Patch('items/:id')
  async updateItem(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Body() body: UpdateItemDto,
  ): Promise<ItemResponse> {
    const { before, after } = await this.items.updateItem(id, body);
    void this.audit.record(actor, {
      action: 'item.update',
      entity: 'Item',
      entityId: id,
      before: itemAuditSnapshot(before),
      after: itemAuditSnapshot(after),
    });
    return after;
  }

  @Roles('ADMIN')
  @Delete('items/:id')
  @HttpCode(204)
  async removeItem(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
  ): Promise<void> {
    const removed = await this.items.deleteItem(id);
    void this.audit.record(actor, {
      action: 'item.delete',
      entity: 'Item',
      entityId: id,
      before: itemAuditSnapshot(removed),
    });
  }

  /** Announce limited drops that just went live (also run by the job). */
  @Roles('ADMIN')
  @Post('admin/items/drops/announce')
  announceDrops(): Promise<{ drops: number; pushed: number }> {
    return this.items.announceDrops();
  }
}
