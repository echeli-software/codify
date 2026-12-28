import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Item, ItemSlot } from '@prisma/client';
import { evaluatePurchase, type PurchaseEligibility } from '@codify/domain';
import { levelFromXp } from '@codify/ui-core';
import { AccessService } from '../billing/access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import {
  effectiveDropWindow,
  withEffectiveWindow,
  type EffectiveDropWindow,
} from './effective-drop-window.js';
import { loadSpriteUrls, spriteUrlFor } from './sprite-urls.js';

/** The item a learner saves for, as Today draws it. */
export interface SavingsGoal {
  itemId: string;
  name: string;
  slot: ItemSlot;
  spriteAssetId: string;
  spriteUrl: string | null;
  costCoins: number;
  /** Last day of a limited or seasonal sale (ISO); null when open-ended. */
  availableUntil: string | null;
  returnsYearly: boolean;
}

export interface SavingsGoalState {
  savingsGoal: SavingsGoal | null;
  /** The item picked, when it can no longer be bought: offer a new pick. */
  savingsGoalGoneId: string | null;
}

const NONE: SavingsGoalState = {
  savingsGoal: null,
  savingsGoalGoneId: null,
};

/**
 * One item to save for (docs/08 §7). Only coins may be missing: a retired
 * item, a closed sale, premium, a level or owning it already all end the
 * goal, and are checked on every read.
 */
@Injectable()
export class SavingsGoalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  async state(userId: string, now = new Date()): Promise<SavingsGoalState> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { savingsGoalItem: true },
    });
    const item = user.savingsGoalItem;
    if (!item) return NONE;
    const { reason, window } = await this.check(userId, item, now);
    if (!onlyCoinsMissing(reason))
      return { savingsGoal: null, savingsGoalGoneId: item.id };
    return {
      savingsGoal: await this.view(item, window),
      savingsGoalGoneId: null,
    };
  }

  /** Pin an item; it replaces the one before. */
  async set(
    userId: string,
    itemId: string,
    now = new Date(),
  ): Promise<SavingsGoal> {
    const item = await this.prisma.item.findFirst({
      where: { id: itemId, deletedAt: null, isActive: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    const { reason, window } = await this.check(userId, item, now);
    if (!onlyCoinsMissing(reason)) throw goalError(reason);
    await this.prisma.user.update({
      where: { id: userId },
      data: { savingsGoalItemId: item.id },
    });
    return this.view(item, window);
  }

  /** Let go of `itemId`; a goal picked since on another device stays. */
  async clear(userId: string, itemId: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, savingsGoalItemId: itemId },
      data: { savingsGoalItemId: null },
    });
  }

  private async check(
    userId: string,
    item: Item,
    now: Date,
  ): Promise<{
    reason: PurchaseEligibility['reason'];
    window: EffectiveDropWindow;
  }> {
    const [user, owned, isPremium, events] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { coins: true, totalXp: true },
      }),
      this.prisma.userItem.findUnique({
        where: { userId_itemId: { userId, itemId: item.id } },
        select: { id: true },
      }),
      item.isPremiumOnly ? this.access.hasActiveSubscription(userId) : false,
      item.seasonEventKey
        ? this.prisma.petEvent.findMany({ where: { key: item.seasonEventKey } })
        : [],
    ]);
    const window = effectiveDropWindow(
      item,
      new Map(events.map((e) => [e.key, e])),
      now,
    );
    if (item.deletedAt || !item.isActive)
      return { reason: 'not_available', window };
    const { reason } = evaluatePurchase({
      item: withEffectiveWindow(item, window),
      userCoins: user.coins,
      userLevel: levelFromXp(user.totalXp),
      isPremium,
      owned: !!owned,
      now,
    });
    return { reason, window };
  }

  private async view(
    item: Item,
    window: EffectiveDropWindow,
  ): Promise<SavingsGoal> {
    const urls = await loadSpriteUrls(this.prisma, [item.spriteAssetId]);
    const goal: SavingsGoal = {
      itemId: item.id,
      name: item.name,
      slot: item.slot,
      spriteAssetId: item.spriteAssetId,
      spriteUrl: spriteUrlFor(item.spriteAssetId, urls),
      costCoins: item.costCoins,
      availableUntil: window.availableUntil?.toISOString() ?? null,
      returnsYearly: window.returnsYearly,
    };
    const tr = await this.localizer?.localize([
      {
        entityType: 'ITEM',
        items: [{ id: item.id, values: { name: item.name } }],
      },
    ]);
    tr?.apply('ITEM', item.id, goal, ['name']);
    return goal;
  }
}

function onlyCoinsMissing(reason: PurchaseEligibility['reason']): boolean {
  return reason === 'ok' || reason === 'insufficient_coins';
}

function goalError(reason: PurchaseEligibility['reason']) {
  switch (reason) {
    case 'owned':
      return new ConflictException('You already own this item');
    case 'premium_required':
      return new ForbiddenException('This item is premium-only');
    case 'level_locked':
      return new ForbiddenException('Your level is too low for this item');
    default:
      return new BadRequestException('This item is not currently available');
  }
}
