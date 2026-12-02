import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ItemsService, dropCopy } from './items.service.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { runInTranslationContext } from '../translations/translation-context.js';

const item = (over: Record<string, unknown> = {}) => ({
  id: 'i1',
  slug: 'hat',
  name: 'Top Hat',
  description: null,
  slot: 'HAT',
  categorySlug: 'hats',
  rarity: 'RARE',
  costCoins: 50,
  requiredLevel: 1,
  isPremiumOnly: false,
  isLimitedDrop: false,
  dropStartsAt: null,
  dropEndsAt: null,
  spriteAssetId: 'emoji:🎩',
  thumbnailAssetId: null,
  isActive: true,
  deletedAt: null,
  ...over,
});

/** Stored window is the first occurrence; it recurs yearly. */
const cartola = (over: Record<string, unknown> = {}) => ({
  key: 'cartola',
  entryKeys: [],
  startsAt: new Date('2025-12-30T00:00:00Z'),
  endsAt: new Date('2026-01-07T00:00:00Z'),
  goalLessons: 5,
  isActive: true,
  ...over,
});

const uniqueError = () =>
  new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'x',
  });

function setup() {
  const tx = {
    userItem: { create: jest.fn(async () => ({})) },
    equippedItem: { upsert: jest.fn(async () => ({})) },
    avatarSlotTombstone: { deleteMany: jest.fn(async () => ({ count: 0 })) },
  };
  const prisma = {
    item: {
      findFirst: jest.fn(async () => item() as unknown),
      findMany: jest.fn(async () => [] as unknown[]),
    },
    user: {
      findUniqueOrThrow: jest.fn(async () => ({ coins: 100, totalXp: 0 })),
      findMany: jest.fn(async () => [{ id: 'u1' }, { id: 'u2' }]),
    },
    subscription: { findMany: jest.fn(async () => []) },
    asset: {
      findMany: jest.fn(
        async (_args?: unknown) => [] as { id: string; url?: string }[],
      ),
    },
    equippedItem: { findMany: jest.fn(async () => [] as unknown[]) },
    userItem: {
      findUnique: jest.fn(async () => null),
      findFirst: jest.fn(async () => null),
      findMany: jest.fn(async () => [] as unknown[]),
    },
    idempotencyRecord: { create: jest.fn(async () => ({})) },
    petEvent: { findMany: jest.fn(async () => [] as unknown[]) },
    itemCategory: { findUnique: jest.fn(async () => ({ slug: 'habitats' })) },
    $transaction: jest.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const gamification = {
    spendCoins: jest.fn(async () => ({ coins: 50, spent: 50 })),
  };
  const push = { sendToUser: jest.fn(async () => ({ sent: 1 })) };
  const access = { hasActiveSubscription: jest.fn(async () => false) };
  const svc = new ItemsService(
    prisma as never,
    gamification as never,
    push as never,
    access as never,
  );
  return { svc, prisma, tx, gamification, push, access };
}

describe('ItemsService.purchase', () => {
  it('equips atomically in the purchase transaction when asked', async () => {
    const { svc, tx } = setup();
    const res = await svc.purchase('u1', 'i1', { equip: true });
    expect(res).toEqual(expect.objectContaining({ coins: 50, equipped: true }));
    expect(tx.equippedItem.upsert).toHaveBeenCalledWith({
      where: { userId_slot: { userId: 'u1', slot: 'HAT' } },
      create: { userId: 'u1', slot: 'HAT', itemId: 'i1' },
      update: { itemId: 'i1' },
    });
  });

  it('does not equip by default', async () => {
    const { svc, tx } = setup();
    const res = await svc.purchase('u1', 'i1');
    expect(res.equipped).toBe(false);
    expect(tx.equippedItem.upsert).not.toHaveBeenCalled();
  });

  it('a lost race on the same item is a 409, not a 500', async () => {
    const { svc, tx } = setup();
    tx.userItem.create.mockRejectedValueOnce(uniqueError());
    await expect(
      svc.purchase('u1', 'i1', { equip: true }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.equippedItem.upsert).not.toHaveBeenCalled();
  });

  it('purchasing a pet accessory never touches EquippedItem', async () => {
    const { svc, prisma, tx } = setup();
    prisma.item.findFirst.mockResolvedValueOnce(
      item({ slot: 'PET_ACCESSORY', spriteAssetId: 'petacc:laco' }),
    );
    const res = await svc.purchase('u1', 'i1', { equip: true });
    expect(res.equipped).toBe(false);
    expect(tx.userItem.create).toHaveBeenCalled();
    expect(tx.equippedItem.upsert).not.toHaveBeenCalled();
  });
});

describe('ItemsService pet accessories stay off the avatar', () => {
  it('equip rejects the PET_ACCESSORY slot', async () => {
    const { svc } = setup();
    await expect(svc.equip('u1', 'PET_ACCESSORY', 'i1')).rejects.toMatchObject({
      status: 400,
      response: { code: 'item.pet_accessory_not_equippable' },
    });
  });

  it('randomize never picks a pet accessory, even when asked', async () => {
    const { svc, prisma } = setup();
    await svc.randomize('u1', { slots: ['HAT', 'PET_ACCESSORY'] });
    const slots = (
      prisma.userItem.findMany.mock.calls[0] as unknown as [
        { where: { item: { slot: { in: string[] } } } },
      ]
    )[0].where.item.slot.in;
    expect(slots).toEqual(['HAT']);
  });
});

const ASSET = '01960000-0000-7000-8000-0000000000aa';

describe('ItemsService sprite URLs', () => {
  it('resolves an uploaded sprite to Asset.url in the shop (one query)', async () => {
    const { svc, prisma } = setup();
    prisma.item.findMany.mockResolvedValueOnce([
      item({ id: 'i1', spriteAssetId: ASSET }),
      item({ id: 'i2', spriteAssetId: 'emoji:🎩' }),
    ]);
    prisma.asset.findMany.mockResolvedValueOnce([
      { id: ASSET, url: 'https://cdn.test/crown.png' },
    ]);
    const shop = await svc.shop('u1', {});
    expect(shop.find((s) => s.id === 'i1')?.spriteUrl).toBe(
      'https://cdn.test/crown.png',
    );
    expect(shop.find((s) => s.id === 'i2')?.spriteUrl).toBeNull();
    expect(prisma.asset.findMany).toHaveBeenCalledTimes(1);
  });

  it('includes spriteUrl on equipped avatar refs', async () => {
    const { svc, prisma } = setup();
    prisma.user.findUniqueOrThrow.mockResolvedValueOnce({
      avatarConfig: null,
    } as never);
    prisma.equippedItem.findMany.mockResolvedValueOnce([
      {
        userId: 'u1',
        slot: 'HAT',
        itemId: 'i1',
        item: item({ spriteAssetId: ASSET }),
      },
    ]);
    prisma.asset.findMany.mockResolvedValueOnce([
      { id: ASSET, url: 'https://cdn.test/crown.png' },
    ]);
    const avatar = await svc.getAvatar('u1');
    expect(avatar.equipped.HAT?.spriteUrl).toBe('https://cdn.test/crown.png');
  });

  it('rejects an asset-id sprite that is not an uploaded, confirmed asset', async () => {
    const { svc, prisma } = setup();
    prisma.asset.findMany.mockResolvedValueOnce([]);
    await expect(
      svc.updateItem('i1', { spriteAssetId: ASSET, slot: 'BACKGROUND' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.asset.findMany).toHaveBeenCalledWith({
      where: { id: { in: [ASSET] }, confirmed: true },
      select: { id: true },
    });
  });
});

describe('ItemsService admin drop validation', () => {
  it('rejects a drop window that ends before it starts', async () => {
    const { svc, prisma } = setup();
    prisma.item.findFirst.mockResolvedValueOnce(
      item({
        isLimitedDrop: true,
        dropStartsAt: new Date('2026-10-10T00:00:00Z'),
      }),
    );
    await expect(
      svc.updateItem('i1', { dropEndsAt: '2026-10-09T00:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ItemsService.announceDrops', () => {
  const now = new Date('2026-10-07T12:00:00Z');

  it('announces each live drop once to the active audience', async () => {
    const { svc, prisma, push } = setup();
    prisma.item.findMany.mockResolvedValue([
      item({
        isLimitedDrop: true,
        dropStartsAt: new Date('2026-10-07T11:50:00Z'),
      }),
    ]);
    const first = await svc.announceDrops(now);
    expect(first).toEqual({ drops: 1, pushed: 2 });
    expect(prisma.idempotencyRecord.create).toHaveBeenCalledWith({
      data: { key: 'item_drop:i1', scope: 'item_drop' },
    });
    expect(push.sendToUser).toHaveBeenCalledTimes(2);

    prisma.idempotencyRecord.create.mockRejectedValueOnce(uniqueError());
    const second = await svc.announceDrops(now);
    expect(second).toEqual({ drops: 0, pushed: 0 });
    expect(push.sendToUser).toHaveBeenCalledTimes(2);
  });

  it('only looks at drops that started within the lookback window', async () => {
    const { svc, prisma } = setup();
    await svc.announceDrops(now);
    const where = (
      prisma.item.findMany.mock.calls[0] as unknown as [
        { where: { OR: { dropStartsAt: { lte: Date; gt: Date } }[] } },
      ]
    )[0].where.OR[0];
    expect(where.dropStartsAt.lte).toEqual(now);
    expect(now.getTime() - where.dropStartsAt.gt.getTime()).toBe(
      24 * 3600 * 1000,
    );
  });

  it('copy is localized', () => {
    expect(dropCopy('pt-BR', { id: 'i1', name: 'Hat' }).title).toBe(
      'Novidade na loja: Hat',
    );
    expect(dropCopy('en-US', { id: 'i1', name: 'Hat' }).body).toBe(
      'Now in the shop.',
    );
  });

  it('drop copy never mentions an ending or limited time', () => {
    for (const locale of ['pt-BR', 'en-US'])
      for (const seasonal of [false, true]) {
        const c = dropCopy(locale, { id: 'i1', name: 'Hat', seasonal });
        const text = `${c.title} ${c.body}`.toLowerCase();
        expect(text).not.toMatch(
          /limit|tempo|until|ends|ending|acaba|termina|expira|last chance|ûltim/,
        );
      }
    expect(
      dropCopy('en-US', { id: 'i1', name: 'Hat', seasonal: true }).body,
    ).toBe('Now in the shop. Returns every year.');
    expect(
      dropCopy('pt-BR', { id: 'i1', name: 'Hat', seasonal: true }).body,
    ).toBe('Já na loja. Volta todo ano.');
  });

  it('a seasonal drop is announced once per yearly occurrence', async () => {
    const { svc, prisma } = setup();
    // First occurrence 2025-12-30..2026-01-07, recurring yearly.
    prisma.item.findMany.mockResolvedValue([
      item({
        id: 'h1',
        slot: 'BACKGROUND',
        isLimitedDrop: true,
        seasonEventKey: 'cartola',
      }),
    ]);
    prisma.petEvent.findMany.mockResolvedValue([cartola()]);
    await svc.announceDrops(new Date('2026-12-30T10:00:00Z'));
    await svc.announceDrops(new Date('2027-12-30T10:00:00Z'));
    const keys = prisma.idempotencyRecord.create.mock.calls.map(
      (c) => (c[0] as { data: { key: string } }).data.key,
    );
    expect(keys).toEqual(['item_drop:h1:2026', 'item_drop:h1:2027']);
    // Selected by seasonEventKey, not by stored dates.
    const where = (
      prisma.item.findMany.mock.calls[0] as unknown as [
        { where: { OR: Record<string, unknown>[] } },
      ]
    )[0].where;
    expect(where.OR[1]).toEqual({ seasonEventKey: { not: null } });
  });

  it('does not announce a seasonal habitat mid-window, outside it, or for an inactive event', async () => {
    const { svc, prisma, push } = setup();
    prisma.item.findMany.mockResolvedValue([
      item({ id: 'h1', isLimitedDrop: true, seasonEventKey: 'cartola' }),
    ]);
    prisma.petEvent.findMany.mockResolvedValue([cartola()]);
    await svc.announceDrops(new Date('2027-01-03T10:00:00Z'));
    await svc.announceDrops(new Date('2026-06-01T10:00:00Z'));
    prisma.petEvent.findMany.mockResolvedValue([cartola({ isActive: false })]);
    await svc.announceDrops(new Date('2026-12-30T10:00:00Z'));
    expect(prisma.idempotencyRecord.create).not.toHaveBeenCalled();
    expect(push.sendToUser).not.toHaveBeenCalled();
  });
});

describe('ItemsService content translations (docs/11 §3)', () => {
  it('shop names, descriptions and category names follow the caller locale', async () => {
    const { prisma, gamification, push, access } = setup();
    const findMany = jest.fn(async () => [
      {
        entityType: 'ITEM',
        entityId: 'i1',
        locale: 'pt-BR',
        field: 'name',
        value: 'Top Hat (EN)',
      },
      {
        entityType: 'ITEM_CATEGORY',
        entityId: 'hats',
        locale: 'pt-BR',
        field: 'name',
        value: 'Hats',
      },
    ]);
    const localizer = new ContentLocalizer({
      contentTranslation: { findMany },
    } as never);
    const svc = new ItemsService(
      prisma as never,
      gamification as never,
      push as never,
      access as never,
      localizer,
    );
    prisma.item.findMany.mockResolvedValueOnce([
      { ...item({ id: 'i1' }), category: { name: 'Chapéus' } },
      {
        ...item({ id: 'i2', name: 'Óculos', description: 'Escuros' }),
        category: { name: 'Chapéus' },
      },
    ]);
    const ctx = await runInTranslationContext(
      { query: {}, headers: { 'accept-language': 'pt-BR' } } as never,
      async (c) => ({ shop: await svc.shop('u1', {}), c }),
    );
    const byId = new Map(ctx.shop.map((s) => [s.id, s]));
    expect(byId.get('i1')).toMatchObject({
      name: 'Top Hat (EN)',
      categoryName: 'Hats',
    });
    // i2 has no en-US text → source text + a fallback note for the header.
    expect(byId.get('i2')).toMatchObject({
      name: 'Óculos',
      description: 'Escuros',
    });
    expect(ctx.c.fallbackFrom).toBe('en-US');
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it('drop pushes use each recipient’s translated item name', async () => {
    const { prisma, gamification, push, access } = setup();
    const localizer = new ContentLocalizer({
      contentTranslation: {
        findMany: jest.fn(async () => [
          { entityId: 'i1', locale: 'pt-BR', value: 'Crown' },
        ]),
      },
    } as never);
    const svc = new ItemsService(
      prisma as never,
      gamification as never,
      push as never,
      access as never,
      localizer,
    );
    prisma.item.findMany.mockResolvedValueOnce([
      item({ isLimitedDrop: true, name: 'Coroa' }),
    ]);
    await svc.announceDrops(new Date('2026-11-07T12:00:00Z'));
    const build = (push.sendToUser.mock.calls[0] as unknown[])[1] as (u: {
      locale: string;
    }) => { title: string };
    expect(build({ locale: 'pt-BR' }).title).toContain('Crown');
    expect(build({ locale: 'en-US' }).title).toContain('Coroa');
  });
});

describe('ItemsService sprite/slot validation', () => {
  const input = (over: Record<string, unknown> = {}) => ({
    slug: 'wizard-hat',
    name: 'Wizard Hat',
    slot: 'HAT' as const,
    categorySlug: 'hats',
    spriteAssetId: 'part:hat.wizard',
    ...over,
  });
  function withCatalog() {
    const ctx = setup();
    const prisma = ctx.prisma as typeof ctx.prisma & Record<string, unknown>;
    Object.assign(prisma.item, {
      findUnique: jest.fn(async () => null),
      create: jest.fn(async ({ data }: { data: Record<string, unknown> }) =>
        item(data),
      ),
      update: jest.fn(async ({ data }: { data: Record<string, unknown> }) =>
        item(data),
      ),
    });
    prisma.itemCategory = {
      findUnique: jest.fn(async () => ({ slug: 'hats' })),
    };
    return ctx;
  }

  it('createItem rejects part:hat.wizard in slot TOP with 400', async () => {
    const { svc } = withCatalog();
    const err = await svc
      .createItem(input({ slot: 'TOP' }) as never)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BadRequestException);
    expect((err as BadRequestException).getResponse()).toMatchObject({
      code: 'item.sprite_slot_mismatch',
    });
  });

  it('createItem accepts part:held.guitar in HELD', async () => {
    const { svc } = withCatalog();
    const res = await svc.createItem(
      input({
        slug: 'guitar',
        slot: 'HELD',
        spriteAssetId: 'part:held.guitar',
      }) as never,
    );
    expect(res).toMatchObject({
      slot: 'HELD',
      spriteAssetId: 'part:held.guitar',
    });
  });

  it('updateItem rejects a slot change that no longer fits the sprite', async () => {
    const { svc, prisma } = withCatalog();
    prisma.item.findFirst.mockResolvedValueOnce(
      item({ spriteAssetId: 'part:hat.wizard' }),
    );
    const err = await svc
      .updateItem('i1', { slot: 'HELD' } as never)
      .catch((e: unknown) => e);
    expect((err as BadRequestException).getResponse()).toMatchObject({
      code: 'item.sprite_slot_mismatch',
    });
  });

  it('updateItem rejects an emoji sprite on a HAT', async () => {
    const { svc, prisma } = withCatalog();
    prisma.item.findFirst.mockResolvedValueOnce(
      item({ spriteAssetId: 'part:hat.wizard' }),
    );
    await expect(
      svc.updateItem('i1', { spriteAssetId: 'emoji:🎩' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ItemsService seasonal habitats', () => {
  const habitat = (over: Record<string, unknown> = {}) => ({
    ...item({
      id: 'h1',
      slug: 'cartola-habitat',
      slot: 'BACKGROUND',
      spriteAssetId: 'habitat:fireworks',
      isLimitedDrop: true,
      seasonEventKey: 'cartola',
      costCoins: 100,
    }),
    category: { name: 'Habitats' },
    ...over,
  });
  const shopAt = async (at: string, events = [cartola()]) => {
    jest.useFakeTimers().setSystemTime(new Date(at));
    try {
      const s = setup();
      s.prisma.item.findMany.mockResolvedValue([habitat()]);
      s.prisma.petEvent.findMany.mockResolvedValue(events);
      return { ...s, list: await s.svc.shop('u1', {}) };
    } finally {
      jest.useRealTimers();
    }
  };

  it('seasonal habitat is buyable inside its event window and hidden outside it', async () => {
    const inside = await shopAt('2026-12-31T12:00:00Z');
    expect(inside.list).toHaveLength(1);
    expect(inside.list[0]).toMatchObject({ canBuy: true, reason: 'ok' });
    expect((await shopAt('2026-06-01T12:00:00Z')).list).toHaveLength(0);
  });

  it('a seasonal habitat of an inactive event is neither shown nor sold', async () => {
    const off = await shopAt('2026-12-31T12:00:00Z', [
      cartola({ isActive: false }),
    ]);
    expect(off.list).toHaveLength(0);
    jest.useFakeTimers().setSystemTime(new Date('2026-12-31T12:00:00Z'));
    try {
      const { svc, prisma } = setup();
      prisma.item.findFirst.mockResolvedValue(habitat());
      prisma.petEvent.findMany.mockResolvedValue([
        cartola({ isActive: false }),
      ]);
      await expect(svc.purchase('u1', 'h1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('cartola habitat is buyable on Jan 3 of the following year', async () => {
    const jan3 = await shopAt('2027-01-03T12:00:00Z');
    expect(jan3.list).toHaveLength(1);
    expect(jan3.list[0].canBuy).toBe(true);
    // ...and purchase() agrees.
    jest.useFakeTimers().setSystemTime(new Date('2027-01-03T12:00:00Z'));
    try {
      const { svc, prisma } = setup();
      prisma.item.findFirst.mockResolvedValue(habitat());
      prisma.petEvent.findMany.mockResolvedValue([cartola()]);
      await expect(svc.purchase('u1', 'h1')).resolves.toMatchObject({
        coins: 50,
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('shop returns availableUntil/returnsYearly and the current occurrence dates', async () => {
    const { list } = await shopAt('2027-01-03T12:00:00Z');
    expect(list[0]).toMatchObject({
      returnsYearly: true,
      availableUntil: '2027-01-07T00:00:00.000Z',
      dropStartsAt: '2026-12-30T00:00:00.000Z',
      dropEndsAt: '2027-01-07T00:00:00.000Z',
    });
  });

  it('inventory returns the current occurrence dates for an owned seasonal item', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2027-01-03T12:00:00Z'));
    try {
      const { svc, prisma } = setup();
      prisma.userItem.findMany.mockResolvedValue([
        {
          itemId: 'h1',
          acquiredAt: new Date('2026-12-31T12:00:00Z'),
          source: 'PURCHASE',
          item: habitat(),
        },
      ]);
      prisma.petEvent.findMany.mockResolvedValue([cartola()]);
      const inv = await svc.inventory('u1');
      expect(inv[0].item).toMatchObject({
        dropStartsAt: '2026-12-30T00:00:00.000Z',
        dropEndsAt: '2027-01-07T00:00:00.000Z',
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('createItem stores null drop dates for a seasonal item and accepts a limited drop without dates', async () => {
    const { svc, prisma } = setup();
    (prisma.item as Record<string, unknown>)['findUnique'] = jest.fn(
      async () => null,
    );
    (prisma.item as Record<string, unknown>)['create'] = jest.fn(
      async ({ data }: { data: Record<string, unknown> }) =>
        item({ ...data, id: 'h1' }),
    );
    prisma.petEvent.findMany.mockResolvedValue([cartola()]);
    (prisma.petEvent as Record<string, unknown>)['findUnique'] = jest.fn(
      async () => cartola(),
    );
    await svc.createItem({
      slug: 'cartola-habitat',
      name: 'Palco',
      slot: 'BACKGROUND',
      categorySlug: 'habitats',
      spriteAssetId: 'habitat:fireworks',
      isLimitedDrop: true,
      seasonEventKey: 'cartola',
    } as never);
    const create = (prisma.item as unknown as { create: jest.Mock }).create;
    expect(create.mock.calls[0][0].data).toMatchObject({
      seasonEventKey: 'cartola',
      dropStartsAt: null,
      dropEndsAt: null,
    });
  });

  it('the service rejects habitat:/frame:/trick: tokens on the wrong slot', async () => {
    const { svc, prisma } = setup();
    (prisma.item as Record<string, unknown>)['findUnique'] = jest.fn(
      async () => null,
    );
    for (const [slot, ref] of [
      ['HAT', 'habitat:fireworks'],
      ['BACKGROUND', 'frame:gold'],
      ['FRAME', 'habitat:fireworks'],
      ['BACKGROUND', 'trick:spin'],
    ])
      await expect(
        svc.createItem({
          slug: 'x-item',
          name: 'X',
          slot,
          categorySlug: 'habitats',
          spriteAssetId: ref,
        } as never),
      ).rejects.toBeInstanceOf(BadRequestException);
  });
});
