import { AccountExportService } from './account-export.service.js';

/**
 * Prisma stand-in: every `findMany` returns [] unless the model is given
 * rows, and records its `where` so the test can check it is scoped to the
 * caller.
 */
function makePrisma(rows: Record<string, unknown[]>, profile: object | null) {
  const calls: { model: string; args: Record<string, unknown> }[] = [];
  const model = (name: string) => ({
    findMany: jest.fn(async (args: Record<string, unknown>) => {
      calls.push({ model: name, args });
      return rows[name] ?? [];
    }),
    findUnique: jest.fn(async (args: Record<string, unknown>) => {
      calls.push({ model: name, args });
      if (name === 'user') return profile;
      return (rows[name] ?? [])[0] ?? null;
    }),
  });
  const prisma = new Proxy({} as Record<string, ReturnType<typeof model>>, {
    get(target, prop: string) {
      target[prop] ??= model(prop);
      return target[prop];
    },
  });
  return { prisma, calls };
}

describe('AccountExportService.build (GET /me/export)', () => {
  it('includes the caller’s pets: instances, wallet, nests, event progress and the active pet', async () => {
    const pet = {
      id: 'pet-1',
      entryKey: 'capivara.base',
      nickname: 'Bolota',
      adoptedAt: new Date('2026-11-20T00:00:00Z'),
      source: 'STARTER_NEST',
      xp: 40,
      accessoryItemId: 'item-hat',
    };
    const wallet = {
      invites: 2,
      treats: 1,
      nestsSinceRarePlus: 3,
      promotedTiers: ['SILVER'],
      coursesCompleted: 1,
      starterNestUsed: true,
      updatedAt: new Date('2026-11-21T00:00:00Z'),
    };
    const nest = {
      id: 'nest-1',
      kind: 'starter',
      candidates: ['capivara.base', 'gato.base', 'sapo.base'],
      rerollUsed: false,
      status: 'RESOLVED',
      seed: 'abc',
      rerollSeed: null,
      dropTableVersion: 1,
      chosenKey: 'capivara.base',
      createdAt: new Date('2026-11-20T00:00:00Z'),
      resolvedAt: new Date('2026-11-20T00:01:00Z'),
    };
    const eventProgress = {
      eventKey: 'gorro',
      year: 2026,
      lessons: 3,
      awardedAt: null,
      awardedEntryKey: null,
    };
    const { prisma, calls } = makePrisma(
      {
        petInstance: [pet],
        petWallet: [wallet],
        petNest: [nest],
        petEventProgress: [eventProgress],
      },
      { id: 'u1', email: 'a@b.c', activePetId: 'pet-1' },
    );
    const svc = new AccountExportService(prisma as never);

    const out = await svc.build('u1', new Date('2026-12-01T00:00:00Z'));

    expect(out['profile']).toMatchObject({ activePetId: 'pet-1' });
    expect(out['pets']).toEqual([pet]);
    expect(out['petWallet']).toEqual(wallet);
    expect(out['petNests']).toEqual([nest]);
    expect(out['petEventProgress']).toEqual([eventProgress]);

    // The profile select asks for activePetId; every pet query is the caller's.
    const user = calls.find((c) => c.model === 'user');
    expect(user?.args).toMatchObject({
      where: { id: 'u1' },
      select: expect.objectContaining({ activePetId: true }),
    });
    for (const m of ['petInstance', 'petWallet', 'petNest', 'petEventProgress'])
      expect(calls.find((c) => c.model === m)?.args).toMatchObject({
        where: { userId: 'u1' },
      });
    const petSelect = calls.find((c) => c.model === 'petInstance')?.args[
      'select'
    ];
    expect(petSelect).toMatchObject({ nickname: true, accessoryItemId: true });
    const nestSelect = calls.find((c) => c.model === 'petNest')?.args['select'];
    expect(nestSelect).toMatchObject({
      candidates: true,
      seed: true,
      rerollSeed: true,
    });
  });

  it('a user with no pets exports empty lists and a null wallet', async () => {
    const { prisma } = makePrisma({}, { id: 'u1', activePetId: null });
    const out = await new AccountExportService(prisma as never).build('u1');
    expect(out['pets']).toEqual([]);
    expect(out['petWallet']).toBeNull();
    expect(out['petNests']).toEqual([]);
    expect(out['petEventProgress']).toEqual([]);
  });

  it('export has identityColor and equips, no avatarConfig', async () => {
    const { prisma, calls } = makePrisma(
      {
        equippedItem: [
          { slot: 'FRAME', itemId: 'f1', item: { slug: 'frame-gold' } },
          { slot: 'BACKGROUND', itemId: 'b1', item: { slug: 'habitat-sky' } },
          { slot: 'PET_ACCESSORY', itemId: 'p1', item: { slug: 'petacc-x' } },
        ],
      },
      {
        id: 'u1',
        activePetId: 'pet-1',
        identityColor: 'c07',
        mentoredPetId: 'pet-2',
      },
    );
    const out = await new AccountExportService(prisma as never).build('u1');

    const select = calls.find((c) => c.model === 'user')?.args[
      'select'
    ] as Record<string, unknown>;
    expect(select).toMatchObject({
      identityColor: true,
      mentoredPetId: true,
      savingsGoalItemId: true,
    });
    expect(select).not.toHaveProperty('avatarConfig');
    expect(out['profile']).toMatchObject({
      identityColor: 'c07',
      mentoredPetId: 'pet-2',
    });
    expect(out['identity']).toEqual({
      color: 'c07',
      frame: 'frame-gold',
      background: 'habitat-sky',
      emote: null,
    });
  });

  it('export lists reports made, without target', async () => {
    const made = {
      reason: 'PET_NICKNAME',
      createdAt: new Date('2026-12-01T10:00:00Z'),
      status: 'OPEN',
    };
    const { prisma, calls } = makePrisma(
      { userReport: [made] },
      { id: 'u1', activePetId: null },
    );
    const out = await new AccountExportService(prisma as never).build('u1');
    expect(out['reportsMade']).toEqual([made]);
    const call = calls.find((c) => c.model === 'userReport');
    // Only reports the user made; never the target or the snapshot.
    expect(call?.args).toMatchObject({ where: { reporterId: 'u1' } });
    expect(call?.args['select']).toEqual({
      reason: true,
      createdAt: true,
      status: true,
    });
  });
});
