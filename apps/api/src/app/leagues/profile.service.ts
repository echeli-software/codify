import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { effectiveStreak, isKnownAdult, localDateKey } from '@codify/domain';
import { levelFromXp, tierForLevel } from '@codify/ui-core';
import { PrismaService } from '../prisma/prisma.service.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import {
  DEFAULT_CONFIG_READER,
  loadPublicIdentities,
} from '../pets/pet-views.js';
import type { PublicIdentity } from '../pets/pets.dto.js';
import { coursesCompleted } from './learner-stats.js';
import { toStreakState } from '../gamification/gamification.service.js';

export interface PublicProfile {
  userId: string;
  displayName: string;
  level: number;
  tier: string;
  totalXp: number;
  /**
   * The portrait (pet, frame, background, colour). The only pet data on the
   * profile, so the `identity.publicBaseMaterial` flag covers it.
   */
  identity: PublicIdentity;
  /** The active pet's moderated nickname; null with no drawable pet (profile only). */
  nickname: string | null;
  badges: {
    slug: string;
    name: string;
    iconName: string | null;
    awardedAt: string;
  }[];
  stats: {
    lessonsCompleted: number;
    streakDays: number;
    longestStreak: number;
    friends: number;
    coursesCompleted: number;
    itemsOwned: number;
  };
}

/**
 * Read-only public profile (docs/15 Phase 9) — pet identity, badges, level, stats.
 * A minor's profile (or one with no date of birth yet) is visible only to
 * the user and their friends; anyone else gets the same 404 as an unknown
 * user (docs/14 "Minors").
 */
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly localizer?: ContentLocalizer,
    @Optional() private readonly config?: GamificationConfigService,
  ) {}

  async get(userId: string, viewerId: string): Promise<PublicProfile> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        displayName: true,
        totalXp: true,
        timezone: true,
        birthDate: true,
        activePet: { select: { nickname: true } },
      },
    });
    if (!user || !(await this.mayView(user, viewerId)))
      throw new NotFoundException('User not found');

    const [
      identities,
      userBadges,
      lessonsCompleted,
      streak,
      friendsA,
      friendsB,
      courses,
      itemsOwned,
    ] = await Promise.all([
      loadPublicIdentities(this.prisma, this.config ?? DEFAULT_CONFIG_READER, [
        userId,
      ]),
      this.prisma.userBadge.findMany({
        where: { userId },
        include: { badge: true },
        orderBy: { awardedAt: 'desc' },
      }),
      this.prisma.progress.count({ where: { userId } }),
      this.prisma.streak.findUnique({ where: { userId } }),
      this.prisma.friendship.count({ where: { userAId: userId } }),
      this.prisma.friendship.count({ where: { userBId: userId } }),
      coursesCompleted(this.prisma, [userId]),
      this.prisma.userItem.count({
        where: { userId, item: { deletedAt: null } },
      }),
    ]);

    // Badge names in the viewer's locale (docs/11 §3), one query.
    const shownBadges = userBadges.filter((ub) => ub.badge.isActive);
    const tr = await this.localizer?.localize([
      {
        entityType: 'BADGE',
        items: shownBadges.map((ub) => ({
          id: ub.badgeId,
          values: { name: ub.badge.name },
        })),
      },
    ]);

    const level = levelFromXp(user.totalXp);
    const liveStreak = effectiveStreak(
      streak ? toStreakState(streak) : null,
      localDateKey(new Date(), user.timezone),
    );
    const identity = identities.get(userId) as PublicIdentity;
    return {
      userId: user.id,
      displayName: user.displayName,
      level,
      tier: tierForLevel(level),
      totalXp: user.totalXp,
      identity,
      // No drawable pet (none, or its key left the catalog): no nickname.
      nickname: identity?.pet ? (user.activePet?.nickname ?? null) : null,
      badges: shownBadges.map((ub) => ({
        slug: ub.badge.slug,
        name:
          tr?.text('BADGE', ub.badgeId, 'name', ub.badge.name) ?? ub.badge.name,
        iconName: ub.badge.iconName,
        awardedAt: ub.awardedAt.toISOString(),
      })),
      stats: {
        lessonsCompleted,
        // Settled for today, like the summary (a missed day shows 0, not the
        // stale count the hourly settlement job hasn't written yet).
        streakDays: liveStreak.currentDays,
        longestStreak: liveStreak.longestDays,
        friends: friendsA + friendsB,
        coursesCompleted: courses.get(userId) ?? 0,
        itemsOwned,
      },
    };
  }

  /** Adults' profiles are public; everyone else's only to self + friends. */
  private async mayView(
    user: { id: string; birthDate: Date | null; timezone: string },
    viewerId: string,
  ): Promise<boolean> {
    if (user.id === viewerId || isKnownAdult(user)) return true;
    const [a, b] =
      user.id < viewerId ? [user.id, viewerId] : [viewerId, user.id];
    const friendship = await this.prisma.friendship.findUnique({
      where: { userAId_userBId: { userAId: a, userBId: b } },
      select: { userAId: true },
    });
    return !!friendship;
  }
}
