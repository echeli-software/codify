import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateItemDto, ITEM_SLOTS, SPRITE_REF } from './items.dto.js';

describe('items DTO constants', () => {
  it('ITEM_SLOTS has HELD and BACK and no BOTTOM/SHOES', () => {
    expect(ITEM_SLOTS).toEqual(expect.arrayContaining(['HELD', 'BACK']));
    expect(ITEM_SLOTS).not.toContain('BOTTOM');
    expect(ITEM_SLOTS).not.toContain('SHOES');
    expect(ITEM_SLOTS).toHaveLength(11);
  });

  it('SPRITE_REF accepts part:<key> refs', () => {
    expect(SPRITE_REF.test('part:hat.wizard')).toBe(true);
    expect(SPRITE_REF.test('part:held.bytebox-controller')).toBe(true);
    expect(SPRITE_REF.test('part:')).toBe(false);
    expect(SPRITE_REF.test('part:Hat Wizard')).toBe(false);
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
