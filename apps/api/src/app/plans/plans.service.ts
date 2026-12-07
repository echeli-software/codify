import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Plan, PlanPrice, Prisma } from '@prisma/client';
import { planIncludesCourse } from '@codify/domain';
import {
  hasBrazilianMethods,
  pricesForCountry,
  lacksInternationalPrice,
} from '../billing/pricing-currency.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import {
  BILLING_PROVIDER,
  type BillingProvider,
} from '../billing/billing.provider.js';
import {
  ContentLocalizer,
  changedFields,
} from '../translations/content-localizer.service.js';
import type {
  CreatePlanDto,
  ListPlansQueryDto,
  PlanListResponse,
  PlanPriceInputDto,
  PlanPriceResponse,
  PlanResponse,
  UpdatePlanDto,
  UpdatePlanPriceDto,
} from './plans.dto.js';

/** How a read is shaped for its caller. */
export interface PlanReadOptions {
  includeInactive: boolean;
  localize?: boolean;
  /**
   * Non-staff callers: return only the prices in the pricing currency of
   * this country (null = unknown → USD). Omitted = every currency (staff).
   */
  pricedFor?: { country: string | null };
}

type PlanWithRelations = Plan & {
  prices: PlanPrice[];
  categories: { categoryId: string }[];
};

const PLAN_INCLUDE = {
  prices: { orderBy: { amountCents: 'asc' } },
  categories: { select: { categoryId: true } },
} satisfies Prisma.PlanInclude;

/**
 * Plan / PlanPrice / PlanCategory management + "Sync to Stripe".
 *
 * Reads: active plans are visible to any authenticated user (the student
 * paywall lists them). `includeInactive` is honored only for staff and
 * gated at the controller. Writes: ADMIN only (gated at controller).
 */
@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(BILLING_PROVIDER) private readonly billing: BillingProvider,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  /**
   * The country a caller is priced for: the one stored on their account
   * (`User.country`, refreshed daily from the edge), else the one detected
   * on this request (signed-out visitors, accounts with none yet).
   */
  async pricingCountry(
    userId: string | undefined,
    detected: string | null,
  ): Promise<string | null> {
    if (!userId) return detected;
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { country: true },
    });
    return row?.country ?? detected;
  }

  async list(
    query: ListPlansQueryDto,
    opts: PlanReadOptions,
  ): Promise<PlanListResponse> {
    const where: Prisma.PlanWhereInput = opts.includeInactive
      ? {}
      : { isActive: true, deletedAt: null };

    let plans = await this.prisma.plan.findMany({
      where,
      include: PLAN_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    // plans-including-this-course filter (course-detail chips / paywall).
    if (query.courseId) {
      const cats = await this.prisma.courseCategory.findMany({
        where: { courseId: query.courseId },
        select: { categoryId: true },
      });
      const courseCategoryIds = cats.map((c) => c.categoryId);
      plans = plans.filter((p) =>
        planIncludesCourse(
          {
            id: p.id,
            slug: p.slug,
            name: p.name,
            isAllAccess: p.isAllAccess,
            isActive: p.isActive,
            categoryIds: p.categories.map((c) => c.categoryId),
          },
          courseCategoryIds,
        ),
      );
    }

    const map = (p: PlanWithRelations) =>
      toResponse(p, opts.includeInactive, opts.pricedFor);
    const items = plans.map(map);
    if (opts.localize) await this.localizePlans(items, query.locale);
    return { items, total: items.length };
  }

  async getById(id: string, opts: PlanReadOptions): Promise<PlanResponse> {
    const plan = await this.prisma.plan.findFirst({
      where: opts.includeInactive
        ? { id }
        : { id, isActive: true, deletedAt: null },
      include: PLAN_INCLUDE,
    });
    if (!plan) throw new NotFoundException('Plan not found');
    const res = toResponse(plan, opts.includeInactive, opts.pricedFor);
    if (opts.localize) await this.localizePlans([res]);
    return res;
  }

  /** name / description / tagline in the caller's locale (docs/11 §3). */
  private async localizePlans(
    plans: PlanResponse[],
    locale?: string,
  ): Promise<void> {
    if (!this.localizer || plans.length === 0) return;
    const tr = await this.localizer.localize(
      [
        {
          entityType: 'PLAN',
          items: plans.map((p) => ({
            id: p.id,
            values: {
              name: p.name,
              description: p.description,
              tagline: p.tagline,
            },
          })),
        },
      ],
      locale,
    );
    for (const p of plans)
      tr.apply('PLAN', p.id, p, ['name', 'description', 'tagline']);
  }

  async create(input: CreatePlanDto): Promise<PlanResponse> {
    const existing = await this.prisma.plan.findUnique({
      where: { slug: input.slug },
    });
    if (existing) throw new ConflictException('Slug already in use');
    assertNoDuplicatePrices(input.prices);
    assertInternationalPrice(true, input.prices ?? []);

    const created = await this.withStoreProductConflict(() =>
      this.prisma.$transaction(async (tx) => {
        const plan = await tx.plan.create({
          data: {
            slug: input.slug,
            name: input.name,
            description: input.description ?? null,
            tagline: input.tagline ?? null,
            isAllAccess: input.isAllAccess ?? false,
            revenueCatEntitlementId: input.revenueCatEntitlementId || null,
            trialDays: input.trialDays ?? 7,
            sortOrder: input.sortOrder ?? 0,
          },
        });
        if (input.categoryIds?.length) {
          await tx.planCategory.createMany({
            data: input.categoryIds.map((categoryId) => ({
              planId: plan.id,
              categoryId,
            })),
          });
        }
        if (input.prices?.length) {
          input.prices.forEach(assertInstallmentsAllowed);
          await tx.planPrice.createMany({
            data: input.prices.map((p) => ({
              planId: plan.id,
              currency: p.currency,
              amountCents: p.amountCents,
              period: p.period,
              maxInstallments: p.maxInstallments ?? null,
              storeProductId: p.storeProductId || null,
            })),
          });
        }
        return plan;
      }),
    );
    return this.getById(created.id, { includeInactive: true });
  }

  /**
   * Patch a plan. Returns the plan before and after the patch so the
   * controller can audit both (docs/14 §12).
   */
  async update(
    id: string,
    patch: UpdatePlanDto,
  ): Promise<{ before: PlanResponse; after: PlanResponse }> {
    const target = await this.prisma.plan.findFirst({
      where: { id, deletedAt: null },
      include: PLAN_INCLUDE,
    });
    if (!target) throw new NotFoundException('Plan not found');
    if (patch.slug && patch.slug !== target.slug) {
      const dupe = await this.prisma.plan.findUnique({
        where: { slug: patch.slug },
      });
      if (dupe) throw new ConflictException('Slug already in use');
    }

    if (patch.isActive === true && !target.isActive)
      assertInternationalPrice(true, target.prices);

    await this.prisma.$transaction(async (tx) => {
      const data: Prisma.PlanUpdateInput = {};
      if (patch.slug !== undefined) data.slug = patch.slug;
      if (patch.name !== undefined) data.name = patch.name;
      if (patch.description !== undefined) data.description = patch.description;
      if (patch.tagline !== undefined) data.tagline = patch.tagline;
      if (patch.isAllAccess !== undefined) data.isAllAccess = patch.isAllAccess;
      if (patch.revenueCatEntitlementId !== undefined)
        data.revenueCatEntitlementId = patch.revenueCatEntitlementId || null;
      if (patch.isActive !== undefined) data.isActive = patch.isActive;
      if (patch.trialDays !== undefined) data.trialDays = patch.trialDays;
      if (patch.sortOrder !== undefined) data.sortOrder = patch.sortOrder;
      if (Object.keys(data).length)
        await tx.plan.update({ where: { id }, data });

      if (patch.categoryIds) {
        await tx.planCategory.deleteMany({ where: { planId: id } });
        if (patch.categoryIds.length) {
          await tx.planCategory.createMany({
            data: patch.categoryIds.map((categoryId) => ({
              planId: id,
              categoryId,
            })),
          });
        }
      }
    });
    // Source text changed → its translations need review (docs/11 §3).
    await this.localizer?.markSourceChanged(
      'PLAN',
      id,
      changedFields(target, patch, ['name', 'description', 'tagline']),
    );
    return {
      before: toResponse(target, true),
      after: await this.getById(id, { includeInactive: true }),
    };
  }

  /** Soft-delete a plan; returns it as it was (for the audit row). */
  async softDelete(id: string): Promise<PlanResponse> {
    const target = await this.prisma.plan.findFirst({
      where: { id, deletedAt: null },
      include: PLAN_INCLUDE,
    });
    if (!target) throw new NotFoundException('Plan not found');
    await this.prisma.plan.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return toResponse(target, true);
  }

  async addPrice(
    planId: string,
    input: PlanPriceInputDto,
  ): Promise<PlanResponse> {
    const plan = await this.prisma.plan.findFirst({
      where: { id: planId, deletedAt: null },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    const dupe = await this.prisma.planPrice.findUnique({
      where: {
        planId_currency_period: {
          planId,
          currency: input.currency,
          period: input.period,
        },
      },
    });
    if (dupe)
      throw new ConflictException(
        'A price for this currency + period already exists',
      );
    assertInstallmentsAllowed(input);
    assertInternationalPrice(plan.isActive, [
      ...(await this.prisma.planPrice.findMany({
        where: { planId },
        select: { currency: true, isActive: true },
      })),
      { currency: input.currency, isActive: true },
    ]);
    await this.withStoreProductConflict(() =>
      this.prisma.planPrice.create({
        data: {
          planId,
          currency: input.currency,
          amountCents: input.amountCents,
          period: input.period,
          maxInstallments: input.maxInstallments ?? null,
          storeProductId: input.storeProductId || null,
        },
      }),
    );
    return this.getById(planId, { includeInactive: true });
  }

  /** Patch a price's store product id / active flag / installments. */
  async updatePrice(
    planId: string,
    priceId: string,
    patch: UpdatePlanPriceDto,
  ): Promise<{
    plan: PlanResponse;
    before: PlanPriceResponse;
    after: PlanPriceResponse;
  }> {
    const price = await this.prisma.planPrice.findFirst({
      where: { id: priceId, planId, plan: { deletedAt: null } },
      include: { plan: { select: { isActive: true } } },
    });
    if (!price) throw new NotFoundException('Price not found');
    if (patch.isActive !== undefined && patch.isActive !== price.isActive)
      await this.assertPricesAfter(planId, price.plan.isActive, (p) =>
        p.id === priceId ? { ...p, isActive: patch.isActive } : p,
      );
    const data: Prisma.PlanPriceUpdateInput = {};
    if (patch.storeProductId !== undefined)
      data.storeProductId = patch.storeProductId || null;
    if (patch.isActive !== undefined) data.isActive = patch.isActive;
    if (patch.maxInstallments !== undefined) {
      assertInstallmentsAllowed({
        currency: price.currency,
        period: price.period,
        maxInstallments: patch.maxInstallments,
      });
      data.maxInstallments = patch.maxInstallments;
    }
    const updated = Object.keys(data).length
      ? await this.withStoreProductConflict(() =>
          this.prisma.planPrice.update({ where: { id: priceId }, data }),
        )
      : price;
    return {
      plan: await this.getById(planId, { includeInactive: true }),
      before: toPriceResponse(price),
      after: toPriceResponse(updated),
    };
  }

  /** Checks the USD rule against the plan's prices after `change`. */
  private async assertPricesAfter(
    planId: string,
    planActive: boolean,
    change: (p: PriceState) => PriceState | null,
  ): Promise<void> {
    if (!planActive) return;
    const prices = await this.prisma.planPrice.findMany({
      where: { planId },
      select: { id: true, currency: true, isActive: true },
    });
    assertInternationalPrice(
      true,
      prices.map(change).filter((p): p is PriceState => p !== null),
    );
  }

  /** storeProductId is globally unique: map the P2002 to a 409. */
  private async withStoreProductConflict<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictException(
          'That store product id is already used by another price',
        );
      }
      throw err;
    }
  }

  /** Delete a price line; returns the plan and the removed price. */
  async removePrice(
    planId: string,
    priceId: string,
  ): Promise<{ plan: PlanResponse; before: PlanPriceResponse }> {
    const price = await this.prisma.planPrice.findFirst({
      where: { id: priceId, planId },
    });
    if (!price) throw new NotFoundException('Price not found');
    const plan = await this.prisma.plan.findUnique({
      where: { id: planId },
      select: { isActive: true },
    });
    await this.assertPricesAfter(planId, plan?.isActive ?? false, (p) =>
      p.id === priceId ? null : p,
    );
    await this.prisma.planPrice.delete({ where: { id: priceId } });
    return {
      plan: await this.getById(planId, { includeInactive: true }),
      before: toPriceResponse(price),
    };
  }

  /**
   * Create/refresh the Stripe Product + Prices for a plan via the billing
   * provider, then persist the returned ids. Idempotent: re-syncing keeps
   * existing ids. See /docs/09-billing.md §4.
   */
  async syncToStripe(id: string): Promise<PlanResponse> {
    const plan = await this.prisma.plan.findFirst({
      where: { id, deletedAt: null },
      include: PLAN_INCLUDE,
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (!plan.prices.length) {
      throw new BadRequestException(
        'Add at least one price before syncing to Stripe',
      );
    }

    const result = await this.billing.syncPlan({
      plan: {
        id: plan.id,
        slug: plan.slug,
        name: plan.name,
        description: plan.description,
        stripeProductId: plan.stripeProductId,
      },
      prices: plan.prices.map((p) => ({
        id: p.id,
        currency: p.currency,
        amountCents: p.amountCents,
        period: p.period,
        maxInstallments: p.maxInstallments,
        stripePriceId: p.stripePriceId,
        isActive: p.isActive,
      })),
    });

    await this.prisma.$transaction([
      this.prisma.plan.update({
        where: { id },
        data: { stripeProductId: result.stripeProductId },
      }),
      ...result.prices.map((p) =>
        this.prisma.planPrice.update({
          where: { id: p.id },
          data: { stripePriceId: p.stripePriceId },
        }),
      ),
    ]);
    return this.getById(id, { includeInactive: true });
  }
}

function assertNoDuplicatePrices(
  prices: PlanPriceInputDto[] | undefined,
): void {
  if (!prices?.length) return;
  const seen = new Set<string>();
  for (const p of prices) {
    const key = `${p.currency}:${p.period}`;
    if (seen.has(key)) {
      throw new BadRequestException(`Duplicate price for ${key}`);
    }
    seen.add(key);
  }
}

/**
 * The audited fields of a plan (`diff.before` / `diff.after`): the stored
 * columns, categories and price lines, without timestamps or derived flags.
 */
export function planAuditSnapshot(p: PlanResponse): Record<string, unknown> {
  const stored: Record<string, unknown> = { ...p };
  delete stored['syncedToStripe'];
  delete stored['createdAt'];
  delete stored['updatedAt'];
  return stored;
}

function toPriceResponse(p: PlanPrice): PlanPriceResponse {
  return {
    id: p.id,
    currency: p.currency,
    amountCents: p.amountCents,
    period: p.period,
    maxInstallments: p.maxInstallments,
    isActive: p.isActive,
    stripePriceId: p.stripePriceId,
    storeProductId: p.storeProductId,
  };
}

/**
 * Installments are a Brazilian card option: only an annual price in reais
 * may carry them (docs/09 §Installments, docs/15 Phase 16).
 */
function assertInstallmentsAllowed(p: {
  currency: string;
  period: string;
  maxInstallments?: number | null;
}): void {
  if (p.maxInstallments == null) return;
  if (p.period !== 'ANNUAL' || !hasBrazilianMethods(p.currency))
    throw new BadRequestException({
      code: 'INSTALLMENTS_NOT_AVAILABLE',
      message: 'Installments are only available on the BRL annual price',
    });
}

interface PriceState {
  id: string;
  currency: string;
  isActive?: boolean;
}

/**
 * An active plan that sells in a regional currency must also sell in USD,
 * or it shows no price outside that region (docs/15 Phase 16). An inactive
 * plan may be built in any order.
 */
function assertInternationalPrice(
  planActive: boolean,
  prices: readonly { currency: string; isActive?: boolean }[],
): void {
  if (planActive && lacksInternationalPrice(prices))
    throw new BadRequestException({
      code: 'USD_PRICE_REQUIRED',
      message:
        'An active plan needs an active USD price: without one it has no price outside Brazil',
    });
}

/**
 * Staff see every price line; everyone else the active ones in their one
 * pricing currency (`pricedFor`, docs/15 Phase 16).
 */
function toResponse(
  p: PlanWithRelations,
  includeInactivePrices: boolean,
  pricedFor?: { country: string | null },
): PlanResponse {
  const visible = p.prices.filter((x) => includeInactivePrices || x.isActive);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    tagline: p.tagline,
    isAllAccess: p.isAllAccess,
    revenueCatEntitlementId: p.revenueCatEntitlementId,
    isActive: p.isActive,
    trialDays: p.trialDays,
    sortOrder: p.sortOrder,
    categoryIds: p.categories.map((c) => c.categoryId),
    prices: (pricedFor
      ? pricesForCountry(visible, pricedFor.country)
      : visible
    ).map(toPriceResponse),
    stripeProductId: p.stripeProductId,
    syncedToStripe: p.stripeProductId != null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
