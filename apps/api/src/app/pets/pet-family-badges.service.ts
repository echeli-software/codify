import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { petEntry } from '@codify/domain';
import {
  BadgesService,
  type UnlockedBadge,
} from '../gamification/badges.service.js';
import { effectiveAvailability } from './pet-views.js';

type Tx = Prisma.TransactionClient;

/** Slug of the badge for completing a pet family (seeded for all 14). */
export const petFamilyBadgeSlug = (family: string) => `pet-family-${family}`;

/**
 * Family completion (spec §7.3): once a user owns every entry of a pet
 * family, they unlock `pet-family-<family>` through the regular badge
 * unlock path (UserBadge + the badge's flat reward), so the client shows
 * the badge overlay. A family's entries are its codex entries: every
 * renderable catalog row of that family not RETIRED (effective
 * availability) — retired entries never block completion.
 */
@Injectable()
export class PetFamilyBadgesService {
  constructor(private readonly badges: BadgesService) {}

  /**
   * Call in the adoption's transaction, after the PetInstance was created.
   * Returns the badge unlocked (at most one), or [] — including when the
   * family was already complete and its badge already owned.
   */
  async afterAdopt(
    tx: Tx,
    userId: string,
    entryKey: string,
  ): Promise<UnlockedBadge[]> {
    const family = petEntry(entryKey)?.family;
    if (!family) return [];
    const rows = await tx.petCatalogEntry.findMany({
      where: { family },
      select: { key: true, availability: true, availabilityOverride: true },
    });
    const keys = rows
      .filter((r) => effectiveAvailability(r) !== 'RETIRED' && petEntry(r.key))
      .map((r) => r.key);
    if (keys.length === 0) return [];
    const owned = await tx.petInstance.findMany({
      where: { userId, entryKey: { in: keys } },
      select: { entryKey: true },
    });
    if (new Set(owned.map((o) => o.entryKey)).size < keys.length) return [];
    const badge = await this.badges.unlockBySlug(
      tx,
      userId,
      petFamilyBadgeSlug(family),
    );
    return badge ? [badge] : [];
  }
}
