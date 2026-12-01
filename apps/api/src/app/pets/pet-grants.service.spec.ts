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
  const svc = new PetGrantsService(db.configService as never, wallets, {
    notify,
  } as never);
  /**
   * Like every real transaction owner: run `fn` in a transaction, then —
   * only once it committed — flush its pet notices. A throw skips the flush.
   */
  const tx = async <T>(fn: (t: never) => Promise<T>) => {
    const owner: { tx?: object } = {};
    const out = await db.prisma.$transaction((t) => {
      owner.tx = t;
      return fn(t as never);
    });
    if (owner.tx) await svc.flush(owner.tx as never);
    return out;
  };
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
    expect(notify).toHaveBeenCalledTimes(1);

    notify.mockClear();
    const absorbed = await tx((t) =>
      svc.grant(t, 'u1', { invites: 1, treats: 1 }, 'streak:30'),
    );
    expect(absorbed).toEqual({ invites: 0, treats: 0 });
    expect(db.wallet()).toMatchObject({ invites: 3, treats: 3 });
    expect(notify).not.toHaveBeenCalled();
  });

  it('sends one PET_REWARD per transaction naming everything granted, after commit', async () => {
    const { svc, notify, tx } = setup();
    await tx(async (t) => {
      await svc.grant(t, 'u1', { invites: 1 }, 'streak:7');
      await svc.grant(t, 'u1', { invites: 1 }, 'level5:5');
      await svc.grant(t, 'u1', { treats: 1 }, 'course3:3');
      expect(svc.grantedIn(t, 'u1')).toEqual({ invites: 2, treats: 1 });
      // Nothing goes out before the commit.
      expect(notify).not.toHaveBeenCalled();
    });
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
    expect(notify).not.toHaveBeenCalled();
    expect(db.idempotency.has('pet_grant:u1:streak:7')).toBe(false);
  });

  it('a rolled-back attempt and its committed retry notify once, with the retry totals', async () => {
    const { svc, notify, tx } = setup();
    let attempt = 0;
    const run = () =>
      tx(async (t) => {
        attempt += 1;
        await svc.grant(t, 'u1', { invites: 1 }, 'streak:7');
        if (attempt === 1) {
          await svc.grant(t, 'u1', { treats: 1 }, 'streak:30');
          throw new Error('serialization failure');
        }
      });
    await expect(run()).rejects.toThrow('serialization failure');
    await run();
    expect(notify).toHaveBeenCalledTimes(1);
    const content = (
      notify.mock.calls[0] as unknown as [
        string,
        (u: { locale: string }) => { title: string },
      ]
    )[1];
    expect(content({ locale: 'en-US' }).title).toBe(
      'You got an adoption invite 🪺',
    );
  });

  it('flush is once per transaction (a second flush sends nothing)', async () => {
    const { db, svc, notify } = setup();
    const owner: { tx?: object } = {};
    await db.prisma.$transaction(async (t) => {
      owner.tx = t;
      await svc.grant(t as never, 'u1', { invites: 1 }, 'streak:7');
    });
    await svc.flush(owner.tx as never);
    await svc.flush(owner.tx as never);
    expect(notify).toHaveBeenCalledTimes(1);
  });
});

describe('PetGrantsService.lessonCompleted', () => {
  it('grants the course invite only when the lesson completed the course', async () => {
    const { db, svc, tx } = setup({ courses: { c1: 2 } });
    const first = await tx(async (t) => {
      await db.prisma.progress.create({
        data: { userId: 'u1', courseId: 'c1' },
      });
      return svc.lessonCompleted(t, 'u1', 'c1');
    });
    expect(first).toEqual({ invites: 0, treats: 0 });
    const last = await tx(async (t) => {
      await (t as typeof db.prisma).progress.create({
        data: { userId: 'u1', courseId: 'c1' },
      });
      return svc.lessonCompleted(t, 'u1', 'c1');
    });
    expect(last).toEqual({ invites: 1, treats: 0 });
    expect(db.wallet().coursesCompleted).toBe(1);
  });

  it('locks the wallet before counting, so parallel completions of the last two lessons still grant once', async () => {
    const { db, svc, tx } = setup({ courses: { c1: 2 } });
    const complete = () =>
      tx(async (t) => {
        // Each tx inserts its Progress row (visible to others on commit)…
        await (t as typeof db.prisma).progress.create({
          data: { userId: 'u1', courseId: 'c1' },
        });
        return svc.lessonCompleted(t, 'u1', 'c1');
      });
    const results = await Promise.all([complete(), complete()]);
    expect(results).toContainEqual({ invites: 1, treats: 0 });
    expect(db.wallet()).toMatchObject({ invites: 1, coursesCompleted: 1 });
    // …and counts only after holding the wallet lock.
    expect(db.events.slice(0, 2)).toEqual(['lock:u1', 'count:u1']);
  });
});

describe('PetGrantsService lock order', () => {
  const order = (db: ReturnType<typeof makeFakePetsDb>) =>
    db.lockCalls.map((c) =>
      /FROM "User"/.test(c.sql)
        ? 'User'
        : /FROM "PetWallet"/.test(c.sql)
          ? 'PetWallet'
          : c.sql,
    );

  it('grant (e.g. a league promotion with no XP) locks User before PetWallet', async () => {
    const { db, svc, tx } = setup();
    await tx((t) => svc.promotedInto(t, 'u1', 'GOLD'));
    expect(order(db).slice(0, 2)).toEqual(['User', 'PetWallet']);
  });

  it('lessonCompleted locks User before PetWallet', async () => {
    const { db, svc, tx } = setup({ courses: { c1: 2 } });
    await tx((t) => svc.lessonCompleted(t, 'u1', 'c1'));
    expect(order(db).slice(0, 2)).toEqual(['User', 'PetWallet']);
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
        for (const source of ['study', 'event', 'gift'] as const) {
          const c = petRewardCopy(locale, g, source);
          expect(`${c.title} ${c.body}`).not.toMatch(/expir|venc|expira/i);
          expect(c.deepLink).toBe('/pets');
        }
      }
  });

  it('study copy by default; a gift from the Codify team for admin grants', () => {
    const g = { invites: 1, treats: 0 };
    expect(petRewardCopy('pt-BR', g).body).toBe(
      'Seus estudos renderam. Abra um ninho quando quiser.',
    );
    expect(petRewardCopy('pt-BR', g, 'gift').body).toBe(
      'Um presente da equipe Codify. Abra um ninho quando quiser.',
    );
    expect(petRewardCopy('en-US', g, 'gift').body).toBe(
      'A gift from the Codify team. Open a nest whenever you like.',
    );
  });

  it('one transaction granting from two sources sends one notice per source', async () => {
    const { svc, notify, tx } = setup();
    await tx(async (t) => {
      await svc.grant(t, 'u1', { invites: 1 }, 'streak:7');
      await svc.grant(t, 'u1', { treats: 1 }, 'admin:a:k', 'gift');
      expect(svc.grantedIn(t, 'u1')).toEqual({ invites: 1, treats: 1 });
    });
    const bodies = (notify.mock.calls as unknown[][]).map(
      (c) =>
        (c[1] as (ctx: { locale: string }) => { body: string })({
          locale: 'en-US',
        }).body,
    );
    expect(bodies).toEqual([
      'Your studying paid off. Open a nest whenever you like.',
      'A gift from the Codify team. Open a nest whenever you like.',
    ]);
  });
});
