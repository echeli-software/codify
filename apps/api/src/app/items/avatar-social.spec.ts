import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Prisma } from '@prisma/client';
import {
  SKIN_COLORS,
  normalizeAvatarConfig,
  validateAvatarConfig,
} from '@codify/ui-core';
import { petEntry } from '@codify/domain';
import { RandomizeAvatarDto } from './items.dto.js';
import { ItemsService } from './items.service.js';
import {
  Day2PetPushService,
  day2Copy,
  nextDate,
} from './day2-pet-push.service.js';

const uniqueError = () =>
  new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'x',
  });

function itemsSetup(
  stored: unknown = { v: 2, seed: 'u1', skinColor: SKIN_COLORS[7] },
) {
  const prisma = {
    user: {
      findUniqueOrThrow: jest.fn(async () => ({
        avatarConfig: stored,
      })),
      findUnique: jest.fn(async () => ({ avatarUpdatedAt: null })),
      update: jest.fn(async (args: unknown) => args),
    },
    equippedItem: {
      findMany: jest.fn(async () => [] as unknown[]),
      upsert: jest.fn((args: unknown) => ({ upsert: args })),
    },
    userItem: {
      findMany: jest.fn(async () => [] as unknown[]),
      findFirst: jest.fn(async () => null),
    },
    asset: { findMany: jest.fn(async () => []) },
    $transaction: jest.fn(async (ops: unknown[]) => ops),
  };
  const svc = new ItemsService(
    prisma as never,
    {} as never,
    {} as never,
    {} as never,
  );
  return { svc, prisma };
}

describe('ItemsService avatar config (docs/08 §5)', () => {
  it('returns the full normalized config and no legacy pet name', async () => {
    const { svc } = itemsSetup({
      v: 2,
      seed: 'u1',
      skinColor: SKIN_COLORS[7],
      mouth: 'variant12',
      junk: 1,
    });
    const av = await svc.getAvatar('u1');
    expect(av.config).toEqual({
      ...normalizeAvatarConfig(null, 'u1'),
      seed: 'u1',
      skinColor: SKIN_COLORS[7],
      mouth: normalizeAvatarConfig({ v: 2, seed: 'u1' }, 'u1').mouth,
    });
    expect(validateAvatarConfig(av.config).ok).toBe(true);
    expect(av.activePet).toBeNull();
  });

  it('GET /avatar includes activePet from PetInstance', async () => {
    const { svc, prisma } = itemsSetup();
    prisma.user.findUniqueOrThrow.mockResolvedValueOnce({
      avatarConfig: null,
      activePet: { entryKey: 'capivara.base', nickname: 'Cappy', xp: 600 },
    } as never);
    const av = await svc.getAvatar('u1');
    expect(av.activePet).toEqual({
      art: petEntry('capivara.base')?.art,
      stage: 'teen',
      nickname: 'Cappy',
      names: petEntry('capivara.base')?.names,
    });
  });

  it('GET /avatar activePet wears the accessory, like the pet view', async () => {
    const { svc, prisma } = itemsSetup();
    expect(petEntry('capivara.base')?.art.accessory).toBe('none');
    prisma.user.findUniqueOrThrow.mockResolvedValueOnce({
      avatarConfig: null,
      activePet: {
        entryKey: 'capivara.base',
        nickname: null,
        xp: 0,
        accessoryItemId: 'bow',
        accessoryItem: { spriteAssetId: 'petacc:laco', deletedAt: null },
      },
    } as never);
    const av = await svc.getAvatar('u1');
    expect(av.activePet?.art).toEqual({
      ...petEntry('capivara.base')?.art,
      accessory: 'laco',
    });
    const select = (
      (prisma.user.findUniqueOrThrow.mock.calls.at(-1) as unknown[])[0] as {
        select: { activePet: { select: Record<string, unknown> } };
      }
    ).select.activePet.select;
    expect(select['accessoryItem']).toEqual({
      select: { spriteAssetId: true, deletedAt: true },
    });
  });

  it('merges a valid patch over the stored config', async () => {
    const { svc, prisma } = itemsSetup({
      v: 2,
      seed: 'u1',
      skinColor: SKIN_COLORS[7],
    });
    await svc.saveConfig('u1', { hair: 'long05', features: ['freckles'] });
    const data = (
      prisma.user.update.mock.calls[0][0] as {
        data: { avatarConfig: Record<string, unknown> };
      }
    ).data;
    expect(data.avatarConfig).toEqual({
      ...normalizeAvatarConfig({ v: 2, seed: 'u1' }, 'u1'),
      skinColor: SKIN_COLORS[7],
      hair: 'long05',
      features: ['freckles'],
    });
  });

  it('rejects unknown keys and off-palette values with problems', async () => {
    const { svc, prisma } = itemsSetup();
    const err = await svc
      .saveConfig('u1', { eyes: 'variant04', wings: true })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BadRequestException);
    const body = (err as BadRequestException).getResponse() as {
      code: string;
      errors: string[];
    };
    expect(body.code).toBe('avatar.config_invalid');
    expect(body.errors).toHaveLength(2);
    expect(body.errors[0]).toMatch(/^eyes: must be one of/);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

describe('ItemsService.randomize (docs/08 §9)', () => {
  it('equips one owned item per slot and keeps the skin tone', async () => {
    const { svc, prisma } = itemsSetup({
      v: 2,
      seed: 'u1',
      skinColor: SKIN_COLORS[4],
    });
    prisma.userItem.findMany.mockResolvedValueOnce([
      { itemId: 'h1', item: { slot: 'HAT' } },
      { itemId: 'h2', item: { slot: 'HAT' } },
      { itemId: 'p1', item: { slot: 'GLASSES' } },
    ]);
    await svc.randomize('u1', { look: true }, () => 0.99);
    const upserts = prisma.equippedItem.upsert.mock.calls.map(
      (c) => (c[0] as { create: { slot: string; itemId: string } }).create,
    );
    expect(upserts).toEqual([
      expect.objectContaining({ slot: 'HAT', itemId: 'h2' }),
      expect.objectContaining({ slot: 'GLASSES', itemId: 'p1' }),
    ]);
    const look = (
      prisma.user.update.mock.calls[0][0] as {
        data: { avatarConfig: Record<string, string> };
      }
    ).data.avatarConfig;
    expect(look['skinColor']).toBe(SKIN_COLORS[4]);
    expect(look['v']).toBe(2);
    // EMOTE is not shuffled by default.
    const where = (
      prisma.userItem.findMany.mock.calls[0] as unknown as [
        { where: { item: { slot: { in: string[] } } } },
      ]
    )[0].where.item.slot.in;
    expect(where).not.toContain('EMOTE');
  });

  it('never touches identity slots, even when asked for them', async () => {
    const { svc, prisma } = itemsSetup();
    prisma.userItem.findMany.mockResolvedValue([
      { itemId: 'f1', item: { slot: 'FRAME' } },
      { itemId: 'b1', item: { slot: 'BACKGROUND' } },
    ]);
    await svc.randomize('u1', { slots: ['FRAME', 'BACKGROUND', 'EMOTE'] });
    expect(prisma.equippedItem.upsert).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
    await svc.randomize('u1');
    const where = (
      prisma.userItem.findMany.mock.calls[0] as unknown as [
        { where: { item: { slot: { in: string[] } } } },
      ]
    )[0].where.item.slot.in;
    expect(where).not.toEqual(
      expect.arrayContaining(['FRAME', 'BACKGROUND', 'EMOTE']),
    );
    for (const s of ['FRAME', 'BACKGROUND', 'EMOTE'])
      expect(where).not.toContain(s);
  });

  it('writes nothing when nothing is owned', async () => {
    const { svc, prisma } = itemsSetup();
    await svc.randomize('u1');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('RandomizeAvatarDto validates lookOnly as a boolean', () => {
    const errs = (body: unknown) =>
      validateSync(plainToInstance(RandomizeAvatarDto, body)).length;
    expect(errs({ look: true, lookOnly: true })).toBe(0);
    expect(errs({ lookOnly: 'yes' })).toBeGreaterThan(0);
  });

  it('lookOnly shuffles the look and touches no equipment', async () => {
    const { svc, prisma } = itemsSetup({
      v: 2,
      seed: 'u1',
      skinColor: SKIN_COLORS[2],
    });
    prisma.userItem.findMany.mockResolvedValue([
      { itemId: 'h1', item: { slot: 'HAT' } },
    ]);
    await svc.randomize('u1', { look: true, lookOnly: true }, () => 0.5);
    expect(prisma.userItem.findMany).not.toHaveBeenCalled();
    expect(prisma.equippedItem.upsert).not.toHaveBeenCalled();
    const look = (
      prisma.user.update.mock.calls[0][0] as {
        data: { avatarConfig: Record<string, string> };
      }
    ).data.avatarConfig;
    expect(look['v']).toBe(2);
    expect(look['skinColor']).toBe(SKIN_COLORS[2]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});

describe('Day2PetPushService (docs/10 §2 Day-2 push)', () => {
  // 2026-03-03 23:10 UTC = 20:10 in São Paulo (UTC-3).
  const now = new Date('2026-03-03T23:10:00Z');
  const user = (over: Record<string, unknown> = {}) => ({
    id: 'u1',
    timezone: 'America/Sao_Paulo',
    onboardedAt: new Date('2026-03-02T15:00:00Z'),
    reminderMinute: null,
    quietHoursStart: null,
    quietHoursEnd: null,
    ...over,
  });

  function setup(users: unknown[], lessonsToday = 0) {
    const prisma = {
      user: { findMany: jest.fn(async () => users) },
      progress: { count: jest.fn(async () => lessonsToday) },
      idempotencyRecord: { create: jest.fn(async () => ({})) },
    };
    const notifications = {
      notify: jest.fn(async () => ({ push: { status: 'sent' } })),
    };
    const config = { get: jest.fn(async () => ({ teen: 500, adult: 2000 })) };
    const svc = new Day2PetPushService(
      prisma as never,
      notifications as never,
      config as never,
    );
    return { svc, prisma, notifications };
  }

  it('pushes "[pet] is waiting" at the reminder time on day 2, once', async () => {
    const { svc, notifications, prisma } = setup([user()]);
    await expect(svc.run(now)).resolves.toEqual({
      candidates: 1,
      sent: 1,
      skipped: 0,
    });
    expect(notifications.notify).toHaveBeenCalledWith(
      'u1',
      expect.any(Function),
      { now, respectQuietHours: true },
    );
    const build = (notifications.notify.mock.calls[0] as unknown[])[1] as (u: {
      locale: string;
    }) => { title: string; kind: string };
    expect(build({ locale: 'en-US' }).title).toBe('🐾 Your pet is waiting!');
    expect(build({ locale: 'en-US' }).kind).toBe('STREAK_REMINDER');
    prisma.idempotencyRecord.create.mockRejectedValueOnce(uniqueError());
    await expect(svc.run(now)).resolves.toEqual(
      expect.objectContaining({ candidates: 0 }),
    );
  });

  it('day-2 push uses the active pet nickname, else the species name', async () => {
    const titleFor = async (
      activePet: unknown,
      locale: string,
    ): Promise<string> => {
      const { svc, notifications } = setup([user({ activePet })]);
      await svc.run(now);
      const build = (
        notifications.notify.mock.calls[0] as unknown[]
      )[1] as (u: { locale: string }) => { title: string };
      return build({ locale }).title;
    };
    const named = { entryKey: 'capivara.base', nickname: 'Cappy', xp: 0 };
    const unnamed = { entryKey: 'capivara.base', nickname: null, xp: 0 };
    const names = petEntry('capivara.base')?.names;
    expect(await titleFor(named, 'en-US')).toBe('🐾 Cappy is waiting!');
    expect(await titleFor(unnamed, 'en-US')).toBe(
      `🐾 ${names?.['en-US']} is waiting!`,
    );
    expect(await titleFor(unnamed, 'pt-BR')).toBe(
      `🐾 ${names?.['pt-BR']} está te esperando!`,
    );
    expect(await titleFor(null, 'en-US')).toBe('🐾 Your pet is waiting!');
  });

  it('skips other days, other hours and learners already back', async () => {
    expect(
      (
        await setup([
          user({ onboardedAt: new Date('2026-03-03T12:00:00Z') }),
        ]).svc.run(now)
      ).candidates,
    ).toBe(0);
    expect(
      (await setup([user({ reminderMinute: 9 * 60 })]).svc.run(now)).candidates,
    ).toBe(0);
    expect((await setup([user()], 1).svc.run(now)).skipped).toBe(1);
    expect(
      (
        await setup([
          user({ quietHoursStart: 19 * 60, quietHoursEnd: 7 * 60 }),
        ]).svc.run(now)
      ).skipped,
    ).toBe(1);
  });

  it('copy and dates', () => {
    expect(nextDate('2026-02-28')).toBe('2026-03-01');
    expect(day2Copy('pt-BR', null).title).toBe('🐾 Seu pet está te esperando!');
  });
});
