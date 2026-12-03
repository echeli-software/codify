import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FRAME_KEYS,
  HABITAT_KEYS,
  HABITAT_SWATCH,
  PET_SHOP_ACCESSORY_KEYS,
  SHOP_ACCESSORY_WEARERS,
  TRICK_KEYS,
  isValidSpriteForSlot,
  parseCosmeticToken,
  petAccessoryKeyOf,
  petCanWearShopAccessory,
} from './cosmetics.js';
import type { ItemSlot } from './items.js';
import { PET_CATALOG } from './pets/pet-catalog.js';

interface CatalogItem {
  slug: string;
  slot: ItemSlot;
  token: string;
  category: string;
  rarity: string;
  costCoins: number;
  requiredLevel: number;
  isPremiumOnly: boolean;
  seasonEventKey?: string;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
}

const catalog: CatalogItem[] = JSON.parse(
  readFileSync(
    resolve(__dirname, '../../../../tools/scripts/shop-catalog.json'),
    'utf8',
  ),
);
const bySlot = (slot: ItemSlot) => catalog.filter((i) => i.slot === slot);

describe('tools/scripts/shop-catalog.json', () => {
  it('shop catalog has 48 items: 18 BACKGROUND, 12 FRAME, 12 PET_ACCESSORY, 6 EMOTE', () => {
    expect(catalog).toHaveLength(48);
    expect(bySlot('BACKGROUND')).toHaveLength(18);
    expect(bySlot('FRAME')).toHaveLength(12);
    expect(bySlot('PET_ACCESSORY')).toHaveLength(12);
    expect(bySlot('EMOTE')).toHaveLength(6);
    expect(new Set(catalog.map((i) => i.slug)).size).toBe(48);
    for (const i of catalog) {
      expect(
        i.name && i.namePt && i.description && i.descriptionPt,
      ).toBeTruthy();
    }
  });

  it('every item sits in its slot’s pet category', () => {
    const categoryOf: Record<string, string> = {
      BACKGROUND: 'habitats',
      FRAME: 'frames',
      PET_ACCESSORY: 'pet-accessories',
      EMOTE: 'tricks',
    };
    for (const i of catalog)
      expect([i.slug, i.category]).toEqual([i.slug, categoryOf[i.slot]]);
  });

  it('total price is 28,650 and ≥ 27,000', () => {
    const total = catalog.reduce((a, i) => a + i.costCoins, 0);
    expect(total).toBe(28_650);
    expect(total).toBeGreaterThanOrEqual(27_000);
  });

  it('exactly 10 premium-only, none seasonal', () => {
    const premium = catalog.filter((i) => i.isPremiumOnly);
    expect(premium).toHaveLength(10);
    expect(premium.filter((i) => i.seasonEventKey)).toEqual([]);
  });

  it('every token is valid for its slot and parses to a known key', () => {
    for (const i of catalog) {
      expect([i.slug, isValidSpriteForSlot(i.token, i.slot)]).toEqual([
        i.slug,
        true,
      ]);
      expect([i.slug, parseCosmeticToken(i.token)]).not.toEqual([i.slug, null]);
    }
  });

  it('never sells a built-in accessory key, ember-valley or frame-green', () => {
    const builtIn = new Set(
      PET_CATALOG.map((e) => e.art.accessory).filter(
        (a) =>
          a !== 'none' &&
          !(PET_SHOP_ACCESSORY_KEYS as readonly string[]).includes(a),
      ),
    );
    // F3 list; `bandana` is in the PetArtAccessory type but no catalog pet wears it.
    expect([...builtIn].sort()).toEqual(
      [
        'laranja',
        'bruxa',
        'gorro',
        'fone',
        'cartola',
        'carnaval',
        'folhas',
        'c_br',
        'c_mx',
        'c_jp',
        'c_gr',
        'c_cn',
        'c_cr',
      ].sort(),
    );
    for (const i of catalog) {
      const t = parseCosmeticToken(i.token);
      if (t?.kind === 'petacc') expect(builtIn.has(t.key)).toBe(false);
      expect(i.token).not.toBe('habitat:ember-valley');
      expect(i.slug).not.toBe('habitat-ember-valley');
      expect(i.slug).not.toBe('frame-green');
      expect(i.token).not.toBe('color:#009c3b');
    }
    // every shop key is sold exactly once; ember-valley is the only one not
    const sold = catalog.map((i) => i.token);
    for (const k of PET_SHOP_ACCESSORY_KEYS)
      expect(sold).toContain(`petacc:${k}`);
    for (const k of FRAME_KEYS) expect(sold).toContain(`frame:${k}`);
    for (const k of TRICK_KEYS) expect(sold).toContain(`trick:${k}`);
    for (const k of HABITAT_KEYS.filter((k) => k !== 'ember-valley'))
      expect(sold).toContain(`habitat:${k}`);
  });

  it('6 seasonal habitats map one-to-one to the 6 PetEventKeys', () => {
    const seasonal = catalog.filter((i) => i.seasonEventKey);
    expect(seasonal).toHaveLength(6);
    expect(seasonal.every((i) => i.slot === 'BACKGROUND')).toBe(true);
    expect(seasonal.map((i) => i.seasonEventKey).sort()).toEqual(
      ['bruxa', 'carnaval', 'cartola', 'folhas', 'fone', 'gorro'].sort(),
    );
  });

  it('prices and rarity follow the table', () => {
    const rarity = (c: number) =>
      c < 300
        ? 'COMMON'
        : c < 600
          ? 'UNCOMMON'
          : c < 1000
            ? 'RARE'
            : c < 2000
              ? 'EPIC'
              : 'LEGENDARY';
    const existing = new Set([
      'frame-gold',
      'frame-wood',
      'frame-neon',
      'frame-legendary',
      'founding-frame',
      'pet-acc-laco',
      'pet-acc-flor',
      'pet-acc-estrela',
      'pet-acc-coroa',
    ]);
    for (const i of catalog.filter((i) => !existing.has(i.slug)))
      expect([i.slug, i.rarity]).toEqual([i.slug, rarity(i.costCoins)]);
    for (const k of ['laco', 'flor', 'estrela', 'coroa'])
      expect(catalog.find((i) => i.slug === `pet-acc-${k}`)?.rarity).toBe(
        'UNCOMMON',
      );
    const price = (s: string) => catalog.find((i) => i.slug === s)?.costCoins;
    expect(price('habitat-space')).toBe(1500);
    expect(price('frame-legendary')).toBe(5000);
    expect(price('pet-acc-cogumelo')).toBe(400);
    expect(price('trick-sparkle')).toBe(800);
  });
});

describe('HABITAT_SWATCH', () => {
  it('has a #rrggbb colour for every habitat', () => {
    expect(Object.keys(HABITAT_SWATCH).sort()).toEqual(
      [...HABITAT_KEYS].sort(),
    );
    for (const v of Object.values(HABITAT_SWATCH))
      expect(v).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('isValidSpriteForSlot', () => {
  const uuid = '0b6f7c1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e';
  it('petacc/habitat/frame/trick prefixes fit only their own slot; uploads fit BACKGROUND and FRAME', () => {
    const slots: ItemSlot[] = [
      'PET_ACCESSORY',
      'BACKGROUND',
      'FRAME',
      'EMOTE',
      'TOP',
      'HAT',
      'HAIR',
      'GLASSES',
      'ACCESSORY',
      'HELD',
      'BACK',
    ];
    const own: Record<string, ItemSlot> = {
      'petacc:laco': 'PET_ACCESSORY',
      'habitat:sky': 'BACKGROUND',
      'frame:leaves': 'FRAME',
      'trick:spin': 'EMOTE',
    };
    for (const [ref, ok] of Object.entries(own))
      for (const s of slots)
        expect([ref, s, isValidSpriteForSlot(ref, s)]).toEqual([
          ref,
          s,
          s === ok,
        ]);
    for (const ref of [
      uuid,
      'https://cdn.test/a.png',
      '/api/assets/dev/a.png',
      'color:#88ccff',
    ])
      for (const s of slots)
        expect([ref, s, isValidSpriteForSlot(ref, s)]).toEqual([
          ref,
          s,
          s === 'BACKGROUND' || s === 'FRAME',
        ]);
  });

  it('rejects unknown keys', () => {
    expect(isValidSpriteForSlot('petacc:bruxa', 'PET_ACCESSORY')).toBe(false);
    expect(isValidSpriteForSlot('petacc:', 'PET_ACCESSORY')).toBe(false);
    expect(isValidSpriteForSlot('habitat:nowhere', 'BACKGROUND')).toBe(false);
    expect(isValidSpriteForSlot('frame:nope', 'FRAME')).toBe(false);
    expect(isValidSpriteForSlot('trick:nope', 'EMOTE')).toBe(false);
    expect(isValidSpriteForSlot(uuid, 'PET_ACCESSORY')).toBe(false);
  });

  it('rejects the removed part: and emoji: refs in every slot', () => {
    for (const s of [
      'PET_ACCESSORY',
      'BACKGROUND',
      'FRAME',
      'EMOTE',
    ] as const) {
      expect([s, isValidSpriteForSlot('emoji:🎉', s)]).toEqual([s, false]);
      expect([s, isValidSpriteForSlot('part:hat.wizard', s)]).toEqual([
        s,
        false,
      ]);
    }
    expect(isValidSpriteForSlot('part:hat.wizard', 'HAT')).toBe(false);
  });
});

describe('parseCosmeticToken', () => {
  it('parses each kind', () => {
    expect(parseCosmeticToken('habitat:sky')).toEqual({
      kind: 'habitat',
      key: 'sky',
    });
    expect(parseCosmeticToken('habitat:ember-valley')).toEqual({
      kind: 'habitat',
      key: 'ember-valley',
    });
    expect(parseCosmeticToken('frame:laurel')).toEqual({
      kind: 'frame',
      key: 'laurel',
    });
    expect(parseCosmeticToken('trick:flip')).toEqual({
      kind: 'trick',
      key: 'flip',
    });
    expect(parseCosmeticToken('petacc:coroa')).toEqual({
      kind: 'petacc',
      key: 'coroa',
    });
    expect(parseCosmeticToken('color:#ffd700')).toEqual({
      kind: 'color',
      hex: '#ffd700',
    });
    expect(parseCosmeticToken('https://cdn.test/a.png')).toEqual({
      kind: 'upload',
      ref: 'https://cdn.test/a.png',
    });
  });

  it('parseCosmeticToken returns null for unknown keys', () => {
    for (const bad of [
      'habitat:nope',
      'frame:',
      'trick:Spin',
      'petacc:bruxa',
      'color:red',
      'color:#12345',
      'part:hat.wizard',
      'emoji:🎩',
      '',
      null,
      undefined,
    ])
      expect(parseCosmeticToken(bad)).toBeNull();
  });
});

describe('petAccessoryKeyOf', () => {
  it('extracts a shop accessory key of a petacc: ref, null otherwise', () => {
    expect(petAccessoryKeyOf('petacc:coroa')).toBe('coroa');
    expect(petAccessoryKeyOf('petacc:cogumelo')).toBe('cogumelo');
    expect(petAccessoryKeyOf('petacc:bruxa')).toBeNull();
    expect(petAccessoryKeyOf('part:hat.wizard')).toBeNull();
    expect(petAccessoryKeyOf('habitat:sky')).toBeNull();
    expect(petAccessoryKeyOf(null)).toBeNull();
  });
});

describe('shop accessory wearers', () => {
  it('SHOP_ACCESSORY_WEARERS is 164', () => {
    expect(SHOP_ACCESSORY_WEARERS).toBe(164);
    expect(petCanWearShopAccessory({ art: { accessory: 'none' } })).toBe(true);
    expect(petCanWearShopAccessory({ art: { accessory: 'laco' } })).toBe(false);
  });
});
