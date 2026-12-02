import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { SiteSettingsService } from '../site-settings/site-settings.service.js';
import type {
  Prisma,
  SubscriptionStatus,
  User,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ageGroup,
  birthDateKey,
  checkName,
  DISPLAY_NAME_MAX_LENGTH,
} from '@codify/domain';
import {
  AGE_SELECT,
  ageGroupWhere,
  assertAdultFor,
  type AgeGroupFilter,
} from './age-policy.js';
import {
  COUNTRY_UNKNOWN,
  type AdminUserCountry,
  type AdminUserListItem,
  type MeResponse,
  type UpdateMeDto,
} from './users.dto.js';

const ME_FIELDS = {
  id: true,
  email: true,
  displayName: true,
  role: true,
  locale: true,
  timezone: true,
  marketingEmailOptIn: true,
  quietHoursStart: true,
  quietHoursEnd: true,
  onboardedAt: true,
  lastSeenAt: true,
  createdAt: true,
  totalXp: true,
  coins: true,
  activityFeedOptIn: true,
  theme: true,
  onboardingGoal: true,
  birthDate: true,
  country: true,
} as const;

/**
 * A display name through the name filter (max 80). Blank is not allowed
 * either (F24: `User.displayName` is required): both are 400
 * `users.name_not_allowed`. Returns the normalised name.
 */
export function checkedDisplayName(raw: string): string {
  const check = checkName(raw, { maxLength: DISPLAY_NAME_MAX_LENGTH });
  if (check.ok && check.value) return check.value;
  throw new BadRequestException({
    code: 'users.name_not_allowed',
    reason: check.ok ? 'blank' : check.reason,
    message: 'Pick another name',
  });
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly site?: SiteSettingsService,
  ) {}

  async getById(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: ME_FIELDS,
    });
    if (!user) throw new NotFoundException('User not found');
    return toMeResponse(user);
  }

  async update(userId: string, patch: UpdateMeDto): Promise<MeResponse> {
    const { onboarded, ...fields } = patch;
    if (fields.displayName !== undefined)
      fields.displayName = checkedDisplayName(fields.displayName);
    // docs/14 "Minors": these opt-ins are for known adults only.
    if (fields.activityFeedOptIn || fields.marketingEmailOptIn) {
      const age = (await this.prisma.user.findUnique({
        where: { id: userId },
        select: AGE_SELECT,
      })) ?? { birthDate: null };
      if (fields.activityFeedOptIn) assertAdultFor(age, 'activityFeedOptIn');
      if (fields.marketingEmailOptIn)
        assertAdultFor(age, 'marketingEmailOptIn');
    }
    // docs/04 Settings "Locale enable/disable": a disabled locale can't be picked.
    if (fields.locale && this.site) {
      const { locales } = await this.site.get();
      if (!locales.enabled.includes(fields.locale))
        throw new BadRequestException({
          code: 'LOCALE_DISABLED',
          message: `Locale ${fields.locale} is not enabled`,
        });
    }
    if (onboarded === true) {
      // Only the first completion stamps the date.
      await this.prisma.user.updateMany({
        where: { id: userId, onboardedAt: null },
        data: { onboardedAt: new Date() },
      });
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: fields,
      select: ME_FIELDS,
    });
    return toMeResponse(user);
  }

  async listForAdmin(opts: {
    skip: number;
    take: number;
    q?: string;
    role?: UserRole;
    locale?: string;
    lastSeenFrom?: Date;
    lastSeenTo?: Date;
    subscriptionStatus?: SubscriptionStatusFilter;
    /** docs/14 "Minors": minor | adult | none (not given). */
    ageGroup?: AgeGroupFilter;
    /** ISO 3166-1 alpha-2 (upper case) or COUNTRY_UNKNOWN. */
    country?: string;
  }): Promise<{
    items: AdminUserListItem[];
    total: number;
  }> {
    const q = opts.q?.trim();
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(opts.role ? { role: opts.role } : {}),
      ...(opts.locale ? { locale: opts.locale } : {}),
      ...(opts.lastSeenFrom || opts.lastSeenTo
        ? {
            lastSeenAt: {
              ...(opts.lastSeenFrom ? { gte: opts.lastSeenFrom } : {}),
              ...(opts.lastSeenTo ? { lte: opts.lastSeenTo } : {}),
            },
          }
        : {}),
      ...subscriptionWhere(opts.subscriptionStatus),
      ...ageGroupWhere(opts.ageGroup),
      ...(opts.country
        ? {
            country: opts.country === COUNTRY_UNKNOWN ? null : opts.country,
          }
        : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { displayName: { contains: q, mode: 'insensitive' } },
              { id: q },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        skip: opts.skip,
        take: opts.take,
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          locale: true,
          lastSeenAt: true,
          createdAt: true,
          birthDate: true,
          timezone: true,
          country: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        locale: u.locale,
        lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        ageGroup: ageGroup(u),
        country: u.country ?? null,
      })),
      total,
    };
  }

  /**
   * Countries present among (not deleted) users, most users first; the
   * unknown bucket (country null) last. Feeds the Users country filter.
   */
  async countriesForAdmin(): Promise<{ items: AdminUserCountry[] }> {
    const rows = await this.prisma.user.groupBy({
      by: ['country'],
      where: { deletedAt: null },
      _count: { _all: true },
    });
    const items = rows
      .map((r) => ({ country: r.country ?? null, users: r._count._all }))
      .sort(
        (a, b) =>
          Number(a.country === null) - Number(b.country === null) ||
          b.users - a.users ||
          (a.country ?? '').localeCompare(b.country ?? ''),
      );
    return { items };
  }

  async getDetailForAdmin(id: string): Promise<MeResponse> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: ME_FIELDS,
    });
    if (!user) throw new NotFoundException('User not found');
    // Staff see the age group, never the date itself (docs/14 "Minors").
    const detail = toMeResponse(user);
    delete detail.birthDate;
    return detail;
  }
}

/**
 * `subscriptionStatus` list filter: a SubscriptionStatus matches users with
 * any subscription in that status; `NONE` matches users who never had one.
 */
export type SubscriptionStatusFilter = SubscriptionStatus | 'NONE';

function subscriptionWhere(
  status: SubscriptionStatusFilter | undefined,
): Prisma.UserWhereInput {
  if (!status) return {};
  if (status === 'NONE') return { subscriptions: { none: {} } };
  return { subscriptions: { some: { status } } };
}

function toMeResponse(u: Pick<User, keyof typeof ME_FIELDS>): MeResponse {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    locale: u.locale,
    timezone: u.timezone,
    marketingEmailOptIn: u.marketingEmailOptIn,
    quietHoursStart: u.quietHoursStart ?? null,
    quietHoursEnd: u.quietHoursEnd ?? null,
    onboardedAt: u.onboardedAt?.toISOString() ?? null,
    lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    totalXp: u.totalXp,
    coins: u.coins,
    activityFeedOptIn: u.activityFeedOptIn,
    theme: (u.theme as MeResponse['theme']) ?? null,
    onboardingGoal: (u.onboardingGoal as MeResponse['onboardingGoal']) ?? null,
    birthDate: birthDateKey(u.birthDate),
    ageGroup: ageGroup(u),
    country: u.country ?? null,
  };
}
