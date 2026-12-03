import { PET_CATALOG } from '@codify/domain';
import type { GamificationConfigService } from '../gamification/gamification-config.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { IdentityService } from './identity.service.js';

const RARE = PET_CATALOG.find((x) => x.art.material !== 'none' && x.art.aura)!;

function setup(over: { publicBaseMaterial?: boolean } = {}) {
  const prisma = {
    user: {
      findUniqueOrThrow: jest.fn(async () => ({
        id: 'u1',
        displayName: 'Ana',
        identityColor: 'c05',
        activePet: {
          entryKey: RARE.key,
          nickname: 'Fofa',
          xp: 10,
          accessoryItemId: null,
          accessoryItem: null,
        },
      })),
      update: jest.fn(async () => ({})),
    },
    equippedItem: {
      findMany: jest.fn(async () => [
        {
          slot: 'FRAME',
          itemId: 'f1',
          item: {
            id: 'f1',
            slug: 'gold',
            name: 'Gold',
            slot: 'FRAME',
            rarity: 'RARE',
            spriteAssetId: 'frame:stars',
            deletedAt: null,
          },
        },
        {
          slot: 'PET_ACCESSORY',
          itemId: 'h1',
          item: {
            id: 'h1',
            slug: 'pet-acc-laco',
            name: 'Bow',
            slot: 'PET_ACCESSORY',
            rarity: 'COMMON',
            spriteAssetId: 'petacc:laco',
            deletedAt: null,
          },
        },
      ]),
    },
    asset: { findMany: jest.fn(async () => []) },
  };
  const config = {
    get: jest.fn(async () => ({ teen: 500, adult: 2000 })),
    getMany: jest.fn(async () => ({
      'pets.stageXp': { teen: 500, adult: 2000 },
      'identity.publicBaseMaterial': over.publicBaseMaterial ?? false,
    })),
  };
  const svc = new IdentityService(
    prisma as unknown as PrismaService,
    config as unknown as GamificationConfigService,
  );
  return { svc, prisma };
}

describe('IdentityService', () => {
  it('GET /me/identity returns pet, FRAME/BACKGROUND/EMOTE and stored colour', async () => {
    const { svc } = setup();
    const me = await svc.get('u1');
    expect(me.displayName).toBe('Ana');
    expect(me.color).toBe('c05');
    expect(me.pet?.nickname).toBe('Fofa');
    expect(Object.keys(me.equipped)).toEqual(['FRAME']);
    expect(me.equipped.FRAME).toMatchObject({ itemId: 'f1', slug: 'gold' });
    expect(me.stale).toBeUndefined();
  });

  it('equip rejects TOP/HAT/PET_ACCESSORY with identity.slot_invalid', async () => {
    const { svc } = setup();
    for (const slot of ['TOP', 'HAT', 'PET_ACCESSORY', 'nope']) {
      await expect(svc.equip('u1', slot, 'x')).rejects.toMatchObject({
        status: 400,
        response: { code: 'identity.slot_invalid' },
      });
    }
  });

  it('color accepts the 12 keys and null; rejects others', async () => {
    const { svc, prisma } = setup();
    for (let i = 1; i <= 12; i++) {
      const key = `c${String(i).padStart(2, '0')}`;
      await svc.setColor('u1', key);
      expect(prisma.user.update).toHaveBeenLastCalledWith({
        where: { id: 'u1' },
        data: { identityColor: key },
      });
    }
    await svc.setColor('u1', null);
    expect(prisma.user.update).toHaveBeenLastCalledWith({
      where: { id: 'u1' },
      data: { identityColor: null },
    });
    for (const bad of ['c13', 'c00', 'red', '', '__proto__']) {
      await expect(svc.setColor('u1', bad)).rejects.toMatchObject({
        status: 400,
        response: { code: 'identity.color_invalid' },
      });
    }
  });

  it('owner pet keeps rare material with publicBaseMaterial on', async () => {
    const { svc } = setup({ publicBaseMaterial: true });
    const me = await svc.get('u1');
    expect(me.pet?.art.material).toBe(RARE.art.material);
    expect(me.pet?.art.material).not.toBe('none');
  });
});
