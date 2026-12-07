import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import { requestCountry } from '../common/client-country.js';
import { AppConfigService } from '../config/app-config.service.js';
import { PlansService, planAuditSnapshot } from './plans.service.js';
import {
  CreatePlanDto,
  ListPlansQueryDto,
  PlanPriceInputDto,
  UpdatePlanDto,
  UpdatePlanPriceDto,
  type PlanListResponse,
  type PlanResponse,
} from './plans.dto.js';

/**
 * Plan catalog. Reads are public — the signed-out /pricing page, the
 * student paywall and course-detail chips list active plans, optionally
 * filtered to plans-including-a-course; staff callers may also see
 * inactive ones. All mutations + Stripe sync are ADMIN only.
 */
@Controller('plans')
export class PlansController {
  constructor(
    private readonly plans: PlansService,
    private readonly audit: AuditService,
    private readonly config: AppConfigService,
  ) {}

  /**
   * Staff read every currency (they edit prices); everyone else only the
   * prices in their pricing currency (docs/15 Phase 16).
   */
  private async pricedFor(
    req: Request,
  ): Promise<{ country: string | null } | undefined> {
    if (isStaff(req.user)) return undefined;
    const detected = requestCountry(req, {
      devOverride: this.config.devAuthEnabled,
    });
    return {
      country: await this.plans.pricingCountry(req.user?.userId, detected),
    };
  }

  @Public()
  @Get()
  async list(
    @Req() req: Request,
    @Query() query: ListPlansQueryDto,
  ): Promise<PlanListResponse> {
    const includeInactive =
      isStaff(req.user) && query.includeInactive === 'true';
    // Staff read source text (they edit it); everyone else gets the
    // caller's locale (docs/11 §3).
    return this.plans.list(query, {
      includeInactive,
      localize: !isStaff(req.user),
      pricedFor: await this.pricedFor(req),
    });
  }

  @Public()
  @Get(':id')
  async detail(
    @Req() req: Request,
    @Param('id') id: string,
  ): Promise<PlanResponse> {
    return this.plans.getById(id, {
      includeInactive: isStaff(req.user),
      localize: !isStaff(req.user),
      pricedFor: await this.pricedFor(req),
    });
  }

  @Roles('ADMIN')
  @Post()
  async create(
    @CurrentUser() actor: ApiUser,
    @Body() body: CreatePlanDto,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const created = await this.plans.create(body);
    void this.audit.record(actor, {
      ...auditMeta('plan.create', created.id, null, req),
      after: planAuditSnapshot(created),
    });
    return created;
  }

  @Roles('ADMIN')
  @Patch(':id')
  async update(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Body() body: UpdatePlanDto,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const { before, after } = await this.plans.update(id, body);
    void this.audit.record(actor, {
      ...auditMeta('plan.update', id, null, req),
      before: planAuditSnapshot(before),
      after: planAuditSnapshot(after),
    });
    return after;
  }

  @Roles('ADMIN')
  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Req() req: Request,
  ): Promise<void> {
    const removed = await this.plans.softDelete(id);
    void this.audit.record(actor, {
      ...auditMeta('plan.delete', id, null, req),
      before: planAuditSnapshot(removed),
    });
  }

  @Roles('ADMIN')
  @Post(':id/prices')
  async addPrice(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Body() body: PlanPriceInputDto,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const updated = await this.plans.addPrice(id, body);
    void this.audit.record(
      actor,
      auditMeta('plan.price.add', id, { ...body }, req),
    );
    return updated;
  }

  @Roles('ADMIN')
  @Patch(':id/prices/:priceId')
  async updatePrice(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Param('priceId') priceId: string,
    @Body() body: UpdatePlanPriceDto,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const { plan, before, after } = await this.plans.updatePrice(
      id,
      priceId,
      body,
    );
    void this.audit.record(actor, {
      ...auditMeta('plan.price.update', id, { priceId }, req),
      before: { ...before },
      after: { ...after },
    });
    return plan;
  }

  @Roles('ADMIN')
  @Delete(':id/prices/:priceId')
  async removePrice(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Param('priceId') priceId: string,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const { plan, before } = await this.plans.removePrice(id, priceId);
    void this.audit.record(actor, {
      ...auditMeta('plan.price.remove', id, { priceId }, req),
      before: { ...before },
    });
    return plan;
  }

  @Roles('ADMIN')
  @Post(':id/sync-stripe')
  async sync(
    @CurrentUser() actor: ApiUser,
    @Param('id') id: string,
    @Req() req: Request,
  ): Promise<PlanResponse> {
    const synced = await this.plans.syncToStripe(id);
    void this.audit.record(
      actor,
      auditMeta(
        'plan.sync_stripe',
        id,
        { stripeProductId: synced.stripeProductId },
        req,
      ),
    );
    return synced;
  }
}

function isStaff(actor: ApiUser | undefined): boolean {
  return (
    actor?.role === 'ADMIN' ||
    actor?.role === 'TEACHER' ||
    actor?.role === 'SUPPORT'
  );
}

function auditMeta(
  action: string,
  entityId: string,
  diff: Record<string, unknown> | null,
  req: Request,
) {
  return {
    action,
    entity: 'Plan',
    entityId,
    diff,
    ip: req.ip ?? null,
    userAgent: (req.headers['user-agent'] as string) ?? null,
  };
}
