import 'reflect-metadata';
import { ITEM_SLOTS, SPRITE_REF } from './items.dto.js';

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
});
