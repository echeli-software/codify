import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

const row = {
  id: 'u1',
  email: 's@codify.local',
  displayName: 'S',
  role: 'STUDENT',
  locale: 'pt-BR',
  timezone: 'America/Sao_Paulo',
  marketingEmailOptIn: false,
  quietHoursStart: null,
  quietHoursEnd: null,
  onboardedAt: null,
  lastSeenAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  totalXp: 0,
  coins: 0,
  referralCode: null,
};

function setup() {
  const prisma = {
    $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    user: {
      update: jest.fn(async () => row),
      updateMany: jest.fn(async () => ({ count: 1 })),
      findMany: jest.fn(async () => []),
      count: jest.fn(async () => 0),
    },
  };
  return {
    svc: new UsersService(prisma as unknown as PrismaService),
    prisma,
  };
}

describe('UsersService.update', () => {
  it('stamps onboardedAt only while it is still unset', async () => {
    const { svc, prisma } = setup();
    await svc.update('u1', { onboarded: true, displayName: 'New' });
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', onboardedAt: null },
      data: { onboardedAt: expect.any(Date) },
    });
    // The flag itself is not a column.
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { displayName: 'New' } }),
    );
  });

  it('leaves onboardedAt alone without the flag', async () => {
    const { svc, prisma } = setup();
    await svc.update('u1', { onboarded: false, locale: 'en-US' });
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
  });
});

describe('UsersService.update displayName filter', () => {
  it('PATCH /me displayName blocked → 400 users.name_not_allowed', async () => {
    const { svc, prisma } = setup();
    for (const bad of [
      'sh1t',
      'p\u200Borr\u200Ba',
      'me@mail',
      'a'.repeat(81),
    ]) {
      await expect(
        svc.update('u1', { displayName: bad }),
      ).rejects.toMatchObject({
        status: 400,
        response: { code: 'users.name_not_allowed' },
      });
    }
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('a blank display name is users.name_not_allowed (F24)', async () => {
    const { svc, prisma } = setup();
    for (const blank of ['   ', '\u200B']) {
      await expect(
        svc.update('u1', { displayName: blank }),
      ).rejects.toMatchObject({
        status: 400,
        response: { code: 'users.name_not_allowed' },
      });
    }
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('stores the normalised name; 80 characters still fit', async () => {
    const { svc, prisma } = setup();
    await svc.update('u1', { displayName: '  Anne-Marie   O’Brien ' });
    expect(prisma.user.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { displayName: 'Anne-Marie O’Brien' } }),
    );
    await svc.update('u1', { displayName: 'a'.repeat(80) });
    expect(prisma.user.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { displayName: 'a'.repeat(80) } }),
    );
  });
});

describe('UsersService.listForAdmin', () => {
  it('filters by role and searches email, name or exact id', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20, q: ' ana ', role: 'TEACHER' });
    const where = {
      deletedAt: null,
      role: 'TEACHER',
      OR: [
        { email: { contains: 'ana', mode: 'insensitive' } },
        { displayName: { contains: 'ana', mode: 'insensitive' } },
        { id: 'ana' },
      ],
    };
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(prisma.user.count).toHaveBeenCalledWith({ where });
  });

  it('filters by locale, last-seen range and subscription status', async () => {
    const { svc, prisma } = setup();
    const from = new Date('2026-10-01T00:00:00Z');
    const to = new Date('2026-11-01T00:00:00Z');
    await svc.listForAdmin({
      skip: 0,
      take: 20,
      locale: 'en-US',
      lastSeenFrom: from,
      lastSeenTo: to,
      subscriptionStatus: 'ACTIVE',
    });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        locale: 'en-US',
        lastSeenAt: { gte: from, lte: to },
        subscriptions: { some: { status: 'ACTIVE' } },
      },
    });
  });

  it('subscriptionStatus NONE matches users without subscriptions', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20, subscriptionStatus: 'NONE' });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { deletedAt: null, subscriptions: { none: {} } },
    });
  });

  it('lists everyone not deleted without filters', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20 });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { deletedAt: null },
    });
  });
});
