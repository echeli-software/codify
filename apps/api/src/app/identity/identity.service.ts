import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { ItemSlot, Prisma } from '@prisma/client';
import { IDENTITY_COLORS, type IdentityColorKey } from '@codify/domain';
import {
  GAMIFICATION_CONFIG_DEFAULTS,
  GamificationConfigService,
} from '../gamification/gamification-config.service.js';
import type { EquippedRef } from '../items/items.dto.js';
import { loadSpriteUrls, spriteUrlFor } from '../items/sprite-urls.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ACTIVE_PET_SELECT, toPublicPet } from '../pets/pet-views.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { identityWriteTime, isStaleWrite } from './identity-lww.js';
import {
  IDENTITY_SLOTS,
  type IdentitySlot,
  type MeIdentity,
} from './identity.dto.js';

/** The Prisma surface a slot write needs (the client or a transaction). */
export type IdentityTx = Pick<
  Prisma.TransactionClient,
  'equippedItem' | 'avatarSlotTombstone'
>;

/**
 * The user's own identity (pets-only identity): active pet, equipped
 * FRAME / BACKGROUND / EMOTE and the stored colour. The single writer of
 * `EquippedItem` slots: `equipSlot` (last-write-wins + unequip tombstones,
 * docs/16 §8) and `equipSlotInTx` (purchase-and-equip).
 */
@Injectable()
export class IdentityService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly gamificationConfig?: GamificationConfigService,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  /** The owner view: the pet carries its nickname and is never flag-stripped. */
  async get(userId: string): Promise<MeIdentity> {
    const [user, equipped, stageXp] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          displayName: true,
          identityColor: true,
          activePet: { select: ACTIVE_PET_SELECT },
        },
      }),
      this.prisma.equippedItem.findMany({
        where: { userId, slot: { in: [...IDENTITY_SLOTS] } },
        include: { item: true },
      }),
      this.gamificationConfig?.get('pets.stageXp') ??
        GAMIFICATION_CONFIG_DEFAULTS['pets.stageXp'],
    ]);
    const live = equipped.filter(
      (e) =>
        !e.item.deletedAt &&
        (IDENTITY_SLOTS as readonly string[]).includes(e.slot),
    );
    const urls = await loadSpriteUrls(
      this.prisma,
      live.map((e) => e.item.spriteAssetId),
    );
    const map: MeIdentity['equipped'] = {};
    for (const e of live) {
      map[e.slot as IdentitySlot] = {
        itemId: e.itemId,
        slug: e.item.slug,
        name: e.item.name,
        slot: e.slot,
        rarity: e.item.rarity,
        spriteAssetId: e.item.spriteAssetId,
        spriteUrl: spriteUrlFor(e.item.spriteAssetId, urls),
      } satisfies EquippedRef;
    }
    await this.localizeEquipped(map);
    return {
      displayName: user.displayName,
      pet: toPublicPet(user.activePet, stageXp),
      equipped: map,
      color: (user.identityColor as IdentityColorKey | null) ?? null,
    };
  }

  /** PUT /me/identity/equip: FRAME, BACKGROUND or EMOTE only. */
  async equip(
    userId: string,
    slot: string,
    itemId: string | null | undefined,
    clientTimestamp?: string | null,
  ): Promise<MeIdentity> {
    if (!(IDENTITY_SLOTS as readonly string[]).includes(slot))
      throw new BadRequestException({
        code: 'identity.slot_invalid',
        message: 'Only FRAME, BACKGROUND and EMOTE can be equipped',
      });
    const { stale } = await this.equipSlot(
      userId,
      slot as ItemSlot,
      itemId ?? null,
      clientTimestamp,
    );
    const me = await this.get(userId);
    return stale ? { ...me, stale: true } : me;
  }

  /** PUT /me/identity/color: a palette key, or null for the per-user default. */
  async setColor(userId: string, color: string | null): Promise<MeIdentity> {
    if (color !== null && !Object.hasOwn(IDENTITY_COLORS, color))
      throw new BadRequestException({
        code: 'identity.color_invalid',
        message: 'Unknown identity colour',
      });
    await this.prisma.user.update({
      where: { id: userId },
      data: { identityColor: color },
    });
    return this.get(userId);
  }

  /**
   * Equip an owned item into its slot, or unequip when itemId is null.
   * With a `clientTimestamp` (offline queue) the change is last-write-wins
   * per slot (docs/16 §8, `stale: true` when it lost): an equip loses to a
   * newer `EquippedItem.updatedAt` and to a newer unequip, which leaves an
   * `AvatarSlotTombstone` behind. Live writes (no timestamp) always win.
   * Slot-agnostic: callers restrict the slots they accept.
   */
  async equipSlot(
    userId: string,
    slot: ItemSlot,
    itemId: string | null | undefined,
    clientTimestamp?: string | null,
  ): Promise<{ stale: boolean }> {
    const at = identityWriteTime(clientTimestamp);
    if (!itemId) return this.unequip(userId, slot, at, !!clientTimestamp);
    if (clientTimestamp) {
      const where = { userId_slot: { userId, slot } };
      const [row, tombstone] = await Promise.all([
        this.prisma.equippedItem.findUnique({
          where,
          select: { updatedAt: true },
        }),
        this.prisma.avatarSlotTombstone.findUnique({
          where,
          select: { clearedAt: true },
        }),
      ]);
      if (
        isStaleWrite(at, row?.updatedAt) ||
        isStaleWrite(at, tombstone?.clearedAt)
      )
        return { stale: true };
    }
    const owned = await this.prisma.userItem.findUnique({
      where: { userId_itemId: { userId, itemId } },
      include: { item: true },
    });
    if (!owned) throw new ForbiddenException('You do not own this item');
    if (owned.item.deletedAt)
      throw new NotFoundException({
        code: 'identity.item_gone',
        message: 'This item is no longer available',
      });
    if (owned.item.slot !== slot)
      throw new BadRequestException(
        `Item belongs to slot ${owned.item.slot}, not ${slot}`,
      );
    await this.prisma.$transaction((tx) =>
      this.equipSlotInTx(tx, userId, slot, itemId, at, !!clientTimestamp),
    );
    return { stale: false };
  }

  /**
   * The slot write itself, for callers already inside a transaction (shop
   * purchase-and-equip). Ownership is the caller's to establish. The equip
   * supersedes an older unequip of the slot; `updatedAt` is only set for an
   * offline (`withTime`) write.
   */
  async equipSlotInTx(
    tx: IdentityTx,
    userId: string,
    slot: ItemSlot,
    itemId: string,
    at: Date = new Date(),
    withTime = false,
  ): Promise<void> {
    await tx.equippedItem.upsert({
      where: { userId_slot: { userId, slot } },
      create: { userId, slot, itemId, ...(withTime ? { updatedAt: at } : {}) },
      update: { itemId, ...(withTime ? { updatedAt: at } : {}) },
    });
    await tx.avatarSlotTombstone.deleteMany({
      where: { userId, slot, clearedAt: { lte: at } },
    });
  }

  /**
   * Empty a slot at `at`. The tombstone keeps the latest unequip time
   * (max of the stored one and `at`) so an older queued equip replayed
   * later loses. With `lww` (offline queue) the equipped row is removed
   * only when it is not newer than `at`; otherwise the unequip is `stale`.
   */
  private async unequip(
    userId: string,
    slot: ItemSlot,
    at: Date,
    lww: boolean,
  ): Promise<{ stale: boolean }> {
    const where = { userId_slot: { userId, slot } };
    const stale = await this.prisma.$transaction(async (tx) => {
      const tombstone = await tx.avatarSlotTombstone.findUnique({
        where,
        select: { clearedAt: true },
      });
      if (!tombstone || tombstone.clearedAt.getTime() < at.getTime())
        await tx.avatarSlotTombstone.upsert({
          where,
          create: { userId, slot, clearedAt: at },
          update: { clearedAt: at },
        });
      const removed = await tx.equippedItem.deleteMany({
        where: { userId, slot, ...(lww ? { updatedAt: { lte: at } } : {}) },
      });
      if (!lww || removed.count > 0) return false;
      // Nothing removed: the slot was already empty, or a newer equip holds it.
      return !!(await tx.equippedItem.findUnique({
        where,
        select: { updatedAt: true },
      }));
    });
    return { stale };
  }

  private async localizeEquipped(map: MeIdentity['equipped']): Promise<void> {
    const refs = Object.values(map).filter((r): r is EquippedRef => !!r);
    if (!this.localizer || refs.length === 0) return;
    const tr = await this.localizer.localize([
      {
        entityType: 'ITEM',
        items: refs.map((r) => ({ id: r.itemId, values: { name: r.name } })),
      },
    ]);
    for (const r of refs) tr.apply('ITEM', r.itemId, r, ['name']);
  }
}
