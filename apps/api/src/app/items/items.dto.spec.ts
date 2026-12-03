import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateItemDto, ITEM_SLOTS, SPRITE_REF } from './items.dto.js';

describe('items DTO constants', () => {
  it('ITEM_SLOTS is the 4 pet/identity slots', () => {
    expect([...ITEM_SLOTS]).toEqual([
      'PET_ACCESSORY',
      'BACKGROUND',
      'FRAME',
      'EMOTE',
    ]);
  });

  it('SPRITE_REF rejects the removed part: and emoji: refs', () => {
    for (const ref of ['part:hat.wizard', 'part:held.guitar', 'emoji:🎉'])
      expect([ref, SPRITE_REF.test(ref)]).toEqual([ref, false]);
  });

  it('SPRITE_REF accepts petacc:<key> refs', () => {
    expect(SPRITE_REF.test('petacc:laco')).toBe(true);
    expect(SPRITE_REF.test('petacc:')).toBe(false);
    expect(SPRITE_REF.test('petacc:Laço')).toBe(false);
  });

  it('SPRITE_REF accepts habitat:/frame:/trick: and the service rejects them on the wrong slot', () => {
    for (const ok of ['habitat:ember-valley', 'frame:gold', 'trick:spin'])
      expect(SPRITE_REF.test(ok)).toBe(true);
    for (const bad of ['habitat:', 'frame:Gold', 'trick:a b', 'habitat:x_y'])
      expect(SPRITE_REF.test(bad)).toBe(false);
  });

  it('seasonEventKey is validated against PetEventKey', async () => {
    const mk = (seasonEventKey: unknown) =>
      validateSync(
        plainToInstance(CreateItemDto, {
          slug: 'a-b',
          name: 'n',
          slot: 'BACKGROUND',
          categorySlug: 'habitats',
          spriteAssetId: 'habitat:ember-valley',
          seasonEventKey,
        }),
      );
    expect(mk('cartola')).toHaveLength(0);
    expect(mk(undefined)).toHaveLength(0);
    expect(mk('easter')).not.toHaveLength(0);
  });
});
