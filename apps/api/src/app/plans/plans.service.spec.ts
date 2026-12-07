import { NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import { PlansService } from './plans.service.js';
import { PlansController } from './plans.controller.js';

const price = (over: Record<string, unknown> = {}) => ({
  id: 'pr1',
  planId: 'p1',
  currency: 'BRL',
  amountCents: 2990,
  period: 'MONTHLY',
  maxInstallments: null,
  isActive: true,
  stripePriceId: null,
  storeProductId: null,
  ...over,
});

const plan = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  slug: 'pro',
  name: 'Pro',
  description: null,
  tagline: null,
  isAllAccess: true,
  revenueCatEntitlementId: null,
  isActive: true,
  trialDays: 7,
  sortOrder: 0,
  stripeProductId: null,
  deletedAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  prices: [price()],
  categories: [{ categoryId: 'cat1' }],
  ...over,
});

const actor = { userId: 'a1', role: 'ADMIN' } as never;
const req = {
  ip: '1.2.3.4',
  headers: { 'user-agent': 'jest' },
} as never as Request;

/**
 * An in-memory plan row: `findFirst` reads the current state, the writes
 * mutate it, so the "after" read sees the change.
 */
function setup() {
  let current = plan();
  const tx = {
    plan: {
      update: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
        current = { ...current, ...data };
        return current;
      }),
    },
    planCategory: {
      deleteMany: jest.fn(async () => ({ count: 1 })),
      createMany: jest.fn(
        async ({ data }: { data: { categoryId: string }[] }) => {
          current = {
            ...current,
            categories: data.map((d) => ({ categoryId: d.categoryId })),
          };
          return { count: data.length };
        },
      ),
    },
  };
  const prisma = {
    plan: {
      findFirst: jest.fn(async (): Promise<unknown> => current),
      findUnique: jest.fn(async () => null),
      update: tx.plan.update,
    },
    planPrice: {
      findMany: jest.fn(async (): Promise<unknown[]> => current.prices),
      findFirst: jest.fn(
        async (): Promise<unknown> => ({
          ...current.prices[0],
          plan: { isActive: current.isActive },
        }),
      ),
      update: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const next = { ...current.prices[0], ...data };
        current = { ...current, prices: [next] };
        return next;
      }),
      delete: jest.fn(async () => {
        const [removed] = current.prices;
        current = { ...current, prices: [] };
        return removed;
      }),
    },
    $transaction: jest.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const svc = new PlansService(prisma as never, {} as never);
  const audit = {
    record: jest.fn<Promise<void>, [unknown, unknown]>(async () => undefined),
  };
  const ctrl = new PlansController(
    svc,
    audit as never,
    {
      devAuthEnabled: true,
    } as never,
  );
  return { svc, ctrl, prisma, audit };
}

describe('Plan audit before-state (SEC-3)', () => {
  it('PATCH returns and audits the plan before and after', async () => {
    const { ctrl, audit } = setup();
    const res = await ctrl.update(
      actor,
      'p1',
      { name: 'Pro+', trialDays: 14, categoryIds: ['cat2'] },
      req,
    );
    expect(res).toEqual(
      expect.objectContaining({
        name: 'Pro+',
        trialDays: 14,
        categoryIds: ['cat2'],
      }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        action: 'plan.update',
        entity: 'Plan',
        entityId: 'p1',
        ip: '1.2.3.4',
        before: expect.objectContaining({
          name: 'Pro',
          trialDays: 7,
          categoryIds: ['cat1'],
          prices: [expect.objectContaining({ id: 'pr1', amountCents: 2990 })],
        }),
        after: expect.objectContaining({
          name: 'Pro+',
          trialDays: 14,
          categoryIds: ['cat2'],
        }),
      }),
    );
    const { before } = audit.record.mock.calls[0][1] as {
      before: Record<string, unknown>;
    };
    expect(before).not.toHaveProperty('updatedAt');
  });

  it('DELETE soft-deletes and audits the plan as it was', async () => {
    const { ctrl, audit, prisma } = setup();
    await ctrl.remove(actor, 'p1', req);
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { deletedAt: expect.any(Date), isActive: false },
    });
    expect(audit.record).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        action: 'plan.delete',
        before: expect.objectContaining({
          slug: 'pro',
          isActive: true,
          prices: [expect.objectContaining({ id: 'pr1' })],
        }),
      }),
    );
  });

  it('price PATCH and DELETE audit the price line before (and after)', async () => {
    const { ctrl, audit } = setup();
    const res = await ctrl.updatePrice(
      actor,
      'p1',
      'pr1',
      { isActive: false },
      req,
    );
    expect(res.prices[0].isActive).toBe(false);
    expect(audit.record).toHaveBeenLastCalledWith(
      actor,
      expect.objectContaining({
        action: 'plan.price.update',
        diff: { priceId: 'pr1' },
        before: expect.objectContaining({ id: 'pr1', isActive: true }),
        after: expect.objectContaining({ id: 'pr1', isActive: false }),
      }),
    );

    const after = await ctrl.removePrice(actor, 'p1', 'pr1', req);
    expect(after.prices).toEqual([]);
    expect(audit.record).toHaveBeenLastCalledWith(
      actor,
      expect.objectContaining({
        action: 'plan.price.remove',
        before: expect.objectContaining({ id: 'pr1', amountCents: 2990 }),
      }),
    );
  });

  it('an unknown plan is a 404 and writes no audit row', async () => {
    const { ctrl, audit, prisma } = setup();
    prisma.plan.findFirst.mockResolvedValueOnce(null);
    await expect(
      ctrl.update(actor, 'nope', { name: 'X' }, req),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(audit.record).not.toHaveBeenCalled();
  });
});

describe('Pricing currency by country (docs/15 Phase 16)', () => {
  const prices = [
    price({ id: 'usd-m', currency: 'USD', amountCents: 999 }),
    price({ id: 'brl-m', currency: 'BRL', amountCents: 3990 }),
    price({ id: 'old', currency: 'USD', period: 'ANNUAL', isActive: false }),
  ];
  function priced(country: string | null) {
    const { svc, ctrl, prisma } = setup();
    prisma.plan.findFirst.mockResolvedValue(plan({ prices }));
    Object.assign(prisma, {
      user: { findUnique: jest.fn(async () => ({ country })) },
    });
    return { svc, ctrl };
  }
  const ids = (p: { prices: { id: string }[] }) => p.prices.map((x) => x.id);
  const as = (user: unknown, headers: Record<string, string> = {}) =>
    ({ user, headers }) as never as Request;
  const student = { userId: 'u1', role: 'STUDENT' };

  it('a student in Brazil gets the BRL prices only', async () => {
    const { ctrl } = priced('BR');
    expect(ids(await ctrl.detail(as(student), 'p1'))).toEqual(['brl-m']);
  });

  it('a student elsewhere, or with no country, gets USD only', async () => {
    expect(ids(await priced('DE').ctrl.detail(as(student), 'p1'))).toEqual([
      'usd-m',
    ]);
    expect(ids(await priced(null).ctrl.detail(as(student), 'p1'))).toEqual([
      'usd-m',
    ]);
  });

  it('a signed-out visitor is priced by the request country', async () => {
    const { ctrl } = priced(null);
    expect(
      ids(await ctrl.detail(as(undefined, { 'x-dev-country': 'BR' }), 'p1')),
    ).toEqual(['brl-m']);
    expect(ids(await ctrl.detail(as(undefined), 'p1'))).toEqual(['usd-m']);
  });

  it('staff see every price, inactive ones included', async () => {
    const { ctrl } = priced('BR');
    expect(ids(await ctrl.detail(as(actor), 'p1'))).toEqual([
      'usd-m',
      'brl-m',
      'old',
    ]);
  });

  it('installments are refused on anything but the BRL annual price', async () => {
    const { svc, prisma } = setup();
    Object.assign(prisma.planPrice, {
      findUnique: jest.fn(async () => null),
      findMany: jest.fn(async () => [price({ id: 'usd', currency: 'USD' })]),
      create: jest.fn(async () => ({})),
    });
    const add = (currency: string, period: 'MONTHLY' | 'ANNUAL') =>
      svc.addPrice('p1', {
        currency,
        period,
        amountCents: 9990,
        maxInstallments: 12,
      });
    await expect(add('USD', 'ANNUAL')).rejects.toMatchObject({
      response: { code: 'INSTALLMENTS_NOT_AVAILABLE' },
    });
    await expect(add('BRL', 'MONTHLY')).rejects.toMatchObject({
      response: { code: 'INSTALLMENTS_NOT_AVAILABLE' },
    });
    await expect(add('BRL', 'ANNUAL')).resolves.toBeDefined();
  });

  it('an active plan keeps an active USD price', async () => {
    const usd = price({ id: 'usd', currency: 'USD' });
    const brl = price({ id: 'brl' });
    const refused = { response: { code: 'USD_PRICE_REQUIRED' } };
    const withPrices = (prices: unknown[], isActive = true) => {
      const s = setup();
      Object.assign(s.prisma.planPrice, {
        findUnique: jest.fn(async () => null),
        findMany: jest.fn(async () => prices),
        create: jest.fn(async () => ({})),
      });
      s.prisma.plan.findFirst.mockResolvedValue(plan({ isActive, prices }));
      s.prisma.plan.findUnique.mockResolvedValue({ isActive } as never);
      return s;
    };
    const brlPrice = { currency: 'BRL', period: 'ANNUAL', amountCents: 100 };

    // A BRL price cannot be the first price of an active plan.
    await expect(
      withPrices([]).svc.addPrice('p1', brlPrice as never),
    ).rejects.toMatchObject(refused);
    await expect(
      withPrices([usd]).svc.addPrice('p1', brlPrice as never),
    ).resolves.toBeDefined();
    // An inactive plan is built in any order, but cannot go live like that.
    await expect(
      withPrices([], false).svc.addPrice('p1', brlPrice as never),
    ).resolves.toBeDefined();
    await expect(
      withPrices([brl], false).svc.update('p1', { isActive: true }),
    ).rejects.toMatchObject(refused);
    // The last USD price cannot be removed or switched off while BRL sells.
    await expect(
      withPrices([usd, brl]).svc.removePrice('p1', 'usd'),
    ).rejects.toMatchObject(refused);
    const off = withPrices([usd, brl]);
    off.prisma.planPrice.findFirst.mockResolvedValue({
      ...usd,
      plan: { isActive: true },
    });
    await expect(
      off.svc.updatePrice('p1', 'usd', { isActive: false }),
    ).rejects.toMatchObject(refused);
    // Creating a plan with regional prices only is refused too.
    const fresh = withPrices([]);
    fresh.prisma.plan.findUnique.mockResolvedValue(null);
    await expect(
      fresh.svc.create({
        slug: 'br-only',
        name: 'BR',
        prices: [brlPrice],
      } as never),
    ).rejects.toMatchObject(refused);
  });
});
