import { PetGrantsService, petRewardCopy } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { makeFakePetsDb } from './testing/fake-pets-db.js';

function setup(opts: Parameters<typeof makeFakePetsDb>[0] = {}) {
  const db = makeFakePetsDb(opts);
  const wallets = new PetWalletService(
    db.prisma as never,
    db.configService as never,
  );
  const notify = jest.fn(async () => ({ status: 'ok' }));
  const svc = new PetGrantsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    { notify } as never,
  );
  // Short back-off in tests (the fake commits within a few ticks).
  svc.commitPollMs = [0, 5, 20, 100];
  const tx = <T>(fn: (t: never) => Promise<T>) =>
    db.prisma.$transaction((t) => fn(t as never));
  return { db, svc, notify, tx };
}

describe('PetGrantsService.grant', () => {
  it('credits the wallet once per reason key and returns what was granted', async () => {
    const { db, svc, tx } = setup();
    const first = await tx((t) =>
      svc.grant(t, 'u1', { invites: 1 }, 'streak:7'),
    );
    const replay = await tx((t) =>
      svc.grant(t, 'u1', { invites: 1 }, 'streak:7'),
    );
    expect(first).toEqual({ invites: 1, treats: 0 });
    expect(replay).toEqual({ invites: 0, treats: 0 });
    expect(db.wallet().invites).toBe(1);
    expect(db.idempotency.get('pet_grant:u1:streak:7')).toMatchObject({
      scope: 'pet_grant',
      userId: 'u1',
    });
  });

  it('caps at 3 held; when the cap absorbs the whole grant no notification is sent', async () => {
    const { db, svc, notify, tx } = setup({
      wallets: [{ userId: 'u1', invites: 2, treats: 3 }],
    });
    const partial = await tx((t) =>
      svc.grant(t, 'u1', { invites: 2 }, 'level5:5'),
    );
    expect(partial).toEqual({ invites: 1, treats: 0 });
    expect(db.wallet().invites).toBe(3);
    await svc.settled();
    expect(notify).toHaveBeenCalledTimes(1);

    notify.mockClear();
    const absorbed = await tx((t) =>
      svc.grant(t, 'u1', { invites: 1, treats: 1 }, 'streak:30'),
    );
    expect(absorbed).toEqual({ invites: 0, treats: 0 });
    expect(db.wallet()).toMatchObject({ invites: 3, treats: 3 });
    await svc.settled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('sends one PET_REWARD per transaction naming everything granted, after commit', async () => {
    const { svc, notify, tx } = setup();
    await tx(async (t) => {
      await svc.grant(t, 'u1', { invites: 1 }, 'streak:7');
      await svc.grant(t, 'u1', { invites: 1 }, 'level5:5');
      await svc.grant(t, 'u1', { treats: 1 }, 'course3:3');
      expect(svc.grantedIn(t, 'u1')).toEqual({ invites: 2, treats: 1 });
    });
    await svc.settled();
    expect(notify).toHaveBeenCalledTimes(1);
    const [userId, content] = notify.mock.calls[0] as unknown as [
      string,
      (u: { locale: string }) => { kind: string; title: string },
    ];
    expect(userId).toBe('u1');
    const pt = content({ locale: 'pt-BR' });
    expect(pt.kind).toBe('PET_REWARD');
    expect(pt.title).toBe(
      'Você ganhou 2 convites de adoção 🪺 e um petisco ✨',
    );
  });

  it('a rolled-back grant sends nothing', async () => {
    const { db, svc, notify, tx } = setup();
    await expect(
      tx(async (t) => {
        await svc.grant(t, 'u1', { invites: 1 }, 'streak:7');
        throw new Error('later step failed');
      }),
    ).rejects.toThrow('later step failed');
    await svc.settled();
    expect(notify).not.toHaveBeenCalled();
    expect(db.idempotency.has('pet_grant:u1:streak:7')).toBe(false);
  });
});

describe('PetGrantsService.courseCompleted', () => {
  it('completing the last lesson of a course grants an invite; every 3rd course also a treat', async () => {
    const { db, svc, tx } = setup();
    const results = [];
    for (const c of ['c1', 'c2', 'c3'])
      results.push(await tx((t) => svc.courseCompleted(t, 'u1', c)));
    expect(results).toEqual([
      { invites: 1, treats: 0 },
      { invites: 1, treats: 0 },
      { invites: 1, treats: 1 },
    ]);
    expect(db.wallet()).toMatchObject({
      invites: 3,
      treats: 1,
      coursesCompleted: 3,
    });
    expect(db.idempotency.has('pet_grant:u1:course3:3')).toBe(true);
  });

  it('a course already counted is not counted again (e.g. a lesson added later)', async () => {
    const { db, svc, tx } = setup();
    await tx((t) => svc.courseCompleted(t, 'u1', 'c1'));
    const again = await tx((t) => svc.courseCompleted(t, 'u1', 'c1'));
    expect(again).toEqual({ invites: 0, treats: 0 });
    expect(db.wallet().coursesCompleted).toBe(1);
  });

  it('a course still counts toward every 3rd when the invite cap absorbed its invite', async () => {
    const { db, svc, tx } = setup({
      wallets: [{ userId: 'u1', invites: 3, coursesCompleted: 2 }],
    });
    const r = await tx((t) => svc.courseCompleted(t, 'u1', 'c3'));
    expect(r).toEqual({ invites: 0, treats: 1 });
    expect(db.wallet().coursesCompleted).toBe(3);
  });
});

describe('PetGrantsService.promotedInto', () => {
  it('first promotion into GOLD grants a treat; second GOLD promotion does not', async () => {
    const { db, svc, tx } = setup();
    const first = await tx((t) => svc.promotedInto(t, 'u1', 'GOLD'));
    const second = await tx((t) => svc.promotedInto(t, 'u1', 'GOLD'));
    expect(first).toEqual({ invites: 0, treats: 1 });
    expect(second).toEqual({ invites: 0, treats: 0 });
    expect(db.wallet()).toMatchObject({ treats: 1, promotedTiers: ['GOLD'] });
  });
});

describe('petRewardCopy', () => {
  it('names what was received in en-US and pt-BR, never mentioning expiry', () => {
    expect(petRewardCopy('pt-BR', { invites: 1, treats: 0 }).title).toBe(
      'Você ganhou um convite de adoção 🪺',
    );
    expect(petRewardCopy('en-US', { invites: 1, treats: 0 }).title).toBe(
      'You got an adoption invite 🪺',
    );
    expect(petRewardCopy('en-US', { invites: 0, treats: 2 }).title).toBe(
      'You got 2 treats ✨',
    );
    for (const locale of ['pt-BR', 'en-US'])
      for (const g of [
        { invites: 1, treats: 0 },
        { invites: 0, treats: 1 },
        { invites: 2, treats: 1 },
      ]) {
        const c = petRewardCopy(locale, g);
        expect(`${c.title} ${c.body}`).not.toMatch(/expir|venc|expira/i);
        expect(c.deepLink).toBe('/pets');
      }
  });
});
