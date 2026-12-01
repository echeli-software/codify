import {
  parseSpriteRef,
  partGroupsForSlot,
  reconcileSpriteForSlot,
  spriteModesForSlot,
  spriteErrorKey,
  spriteRefOf,
} from './items.page';

describe('items page part sprites', () => {
  it('part mode lists only keys for the selected slot', () => {
    const groups = partGroupsForSlot('HAT');
    const keys = groups.flatMap((g) => g.keys);
    expect(keys).toContain('hat.wizard');
    expect(keys.every((k) => k.startsWith('hat.'))).toBe(true);
    expect(groups.map((g) => g.collection)).toContain('medieval');
    expect(partGroupsForSlot('PET')).toEqual([]);
  });

  it('switching slot clears an incompatible part key', () => {
    const f = {
      slot: 'TOP' as const,
      spriteMode: 'part' as const,
      part: 'hat.wizard',
    };
    reconcileSpriteForSlot(f);
    expect(f.part).toBe('');
    const ok = {
      slot: 'HAT' as const,
      spriteMode: 'part' as const,
      part: 'hat.wizard',
    };
    reconcileSpriteForSlot(ok);
    expect(ok.part).toBe('hat.wizard');
    const e = { slot: 'HAT' as const, spriteMode: 'emoji' as const, part: '' };
    reconcileSpriteForSlot(e);
    expect(e.spriteMode).toBe('asset');
  });

  it('save blocked with spriteSlot error for color: on HAT', () => {
    expect(spriteErrorKey('color:#fff', 'HAT')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('part:hat.wizard', 'TOP')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('part:hat.wizard', 'HAT')).toBeNull();
    expect(spriteErrorKey('', 'HAT')).toBe('admin.items.spriteRequired');
  });

  it('offers emoji/color only where valid and round-trips part refs', () => {
    expect(spriteModesForSlot('HAT')).toEqual(['asset', 'part']);
    expect(spriteModesForSlot('PET')).toEqual(['asset', 'emoji']);
    expect(spriteModesForSlot('FRAME')).toEqual(['asset', 'color']);
    const p = parseSpriteRef('part:hat.wizard');
    expect(p).toMatchObject({ mode: 'part', part: 'hat.wizard' });
    expect(
      spriteRefOf({
        spriteMode: 'part',
        part: 'hat.wizard',
        sprite: null,
        emoji: '',
        color: '',
      }),
    ).toBe('part:hat.wizard');
  });
});
