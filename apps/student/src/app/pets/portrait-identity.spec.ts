import { defaultIdentityColor, petEntry } from '@codify/domain';
import { ownPortrait, toPortraitIdentity } from './portrait-identity';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');
const pet = {
  art: capi.art,
  stage: 'baby' as const,
  nickname: 'Capi',
  names: capi.names,
};

describe('toPortraitIdentity', () => {
  it('reads the frame, habitat and pet from the identity equips', () => {
    const id = toPortraitIdentity(
      {
        displayName: 'Ana',
        activePet: pet,
        equipped: {
          FRAME: { spriteAssetId: 'frame:stars' },
          BACKGROUND: { spriteAssetId: 'habitat:sky', spriteUrl: null },
          HAT: { spriteAssetId: 'part:hat.wizard' },
        },
      },
      'u1',
    );
    expect(id.frame?.spriteAssetId).toBe('frame:stars');
    expect(id.background?.spriteAssetId).toBe('habitat:sky');
    expect(id.pet?.nickname).toBe('Capi');
    expect(id.trick).toBeUndefined();
  });

  it('uses the per-user default colour unless one is stored', () => {
    const src = { displayName: 'Ana', activePet: null };
    expect(toPortraitIdentity(src, 'u1').color).toBe(
      defaultIdentityColor('u1'),
    );
    expect(toPortraitIdentity({ ...src, color: 'c03' }, 'u1').color).toBe(
      'c03',
    );
    expect(toPortraitIdentity({ ...src, color: 'nope' }, 'u1').color).toBe(
      defaultIdentityColor('u1'),
    );
  });

  it('carries the equipped trick only on the own portrait', () => {
    const src = {
      displayName: 'Ana',
      equipped: { EMOTE: { spriteAssetId: 'trick:dance' } },
    };
    expect(toPortraitIdentity(src, 'u1').trick).toBeUndefined();
    expect(toPortraitIdentity(src, 'u1', { own: true }).trick).toBe('dance');
  });

  it('maps a public identity: no nickname, colour kept, never a trick', () => {
    const id = toPortraitIdentity(
      {
        displayName: 'Bia',
        pet: { art: capi.art, stage: 'teen', names: capi.names },
        frame: { spriteAssetId: 'frame:stars', spriteUrl: null },
        background: null,
        color: 'c05',
      },
      'u2',
      { own: true },
    );
    expect(id).toEqual({
      displayName: 'Bia',
      pet: { art: capi.art, stage: 'teen', names: capi.names },
      frame: { spriteAssetId: 'frame:stars', spriteUrl: null },
      background: null,
      color: 'c05',
    });
  });

  it('ownPortrait reads the bundle look against the server user id', () => {
    const bundle = {
      userId: 'auth-1',
      serverUserId: 'srv-1',
      displayName: 'Ana',
      activePet: pet,
      look: {
        equipped: {
          FRAME: { itemId: 'f', spriteAssetId: 'frame:stars' },
          BACKGROUND: undefined,
          EMOTE: { itemId: 't', spriteAssetId: 'trick:dance' },
        },
        color: null,
      },
    } as never;
    const id = ownPortrait(bundle);
    expect(id?.color).toBe(defaultIdentityColor('srv-1'));
    expect(id?.frame?.spriteAssetId).toBe('frame:stars');
    expect(id?.trick).toBe('dance');
    expect(id?.pet?.nickname).toBe('Capi');
    expect(ownPortrait(null)).toBeNull();
  });
});
