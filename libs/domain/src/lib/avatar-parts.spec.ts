import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  AVATAR_PARTS,
  isValidSpriteForSlot,
  partKeyOf,
  petAccessoryKeyOf,
  PET_SHOP_ACCESSORY_KEYS,
  type AvatarPartSlot,
} from './avatar-parts.js';

const PREFIX_SLOT: Record<string, AvatarPartSlot> = {
  top: 'TOP',
  hat: 'HAT',
  hair: 'HAIR',
  glasses: 'GLASSES',
  accessory: 'ACCESSORY',
  background: 'BACKGROUND',
  held: 'HELD',
  back: 'BACK',
};

describe('AVATAR_PARTS', () => {
  it('has 49 keys, slot prefix matches slot', () => {
    const keys = Object.keys(AVATAR_PARTS);
    expect(keys).toHaveLength(49);
    for (const key of keys) {
      const prefix = key.split('.')[0];
      expect([key, AVATAR_PARTS[key].slot]).toEqual([key, PREFIX_SLOT[prefix]]);
      expect(key).toMatch(/^[a-z0-9.-]+$/);
    }
  });

  it('has 8 parts per themed collection and the blaze hat as the only reward', () => {
    const counts: Record<string, number> = {};
    for (const p of Object.values(AVATAR_PARTS))
      counts[p.collection] = (counts[p.collection] ?? 0) + 1;
    expect(counts).toEqual({
      basics: 8,
      medieval: 8,
      futuristic: 8,
      gamer: 8,
      music: 8,
      world: 8,
      rewards: 1,
    });
    expect(AVATAR_PARTS['hat.blaze']).toEqual({
      slot: 'HAT',
      collection: 'rewards',
    });
  });
});

describe('tools/scripts/avatar-part-keys.json (shop seed)', () => {
  it('equals AVATAR_PARTS minus the rewards collection', () => {
    const json = JSON.parse(
      readFileSync(
        resolve(__dirname, '../../../../tools/scripts/avatar-part-keys.json'),
        'utf8',
      ),
    );
    const expected = Object.fromEntries(
      Object.entries(AVATAR_PARTS)
        .filter(([, p]) => p.collection !== 'rewards')
        .map(([k, p]) => [k, { slot: p.slot, collection: p.collection }]),
    );
    expect(json).toEqual(expected);
    expect(Object.keys(json)).toHaveLength(48);
  });
});

describe('tools/scripts/seed-shop.mjs (pet accessories)', () => {
  it('seeds one petacc item per shop accessory key', () => {
    const seed = readFileSync(
      resolve(__dirname, '../../../../tools/scripts/seed-shop.mjs'),
      'utf8',
    );
    const block = seed.slice(
      seed.indexOf('const PET_ACCESSORIES = ['),
      seed.indexOf('function petAccessoryItems'),
    );
    const keys = [...block.matchAll(/\[\s*'([a-z]+)',/g)].map((m) => m[1]);
    expect(keys).toEqual([...PET_SHOP_ACCESSORY_KEYS]);
  });
});

describe('partKeyOf', () => {
  it('extracts the key of a part: ref, null otherwise', () => {
    expect(partKeyOf('part:hat.wizard')).toBe('hat.wizard');
    expect(partKeyOf('emoji:🎩')).toBeNull();
    expect(partKeyOf('part:')).toBeNull();
    expect(partKeyOf('https://cdn.test/part:hat.wizard')).toBeNull();
  });
});

describe('isValidSpriteForSlot', () => {
  it('isValidSpriteForSlot: part slot mismatch → false; emoji only EMOTE; color only BACKGROUND/FRAME; uuid/https → true', () => {
    // part: the key must exist and match the slot
    expect(isValidSpriteForSlot('part:hat.wizard', 'HAT')).toBe(true);
    expect(isValidSpriteForSlot('part:hat.wizard', 'TOP')).toBe(false);
    expect(isValidSpriteForSlot('part:held.guitar', 'HELD')).toBe(true);
    expect(isValidSpriteForSlot('part:back.cape', 'BACK')).toBe(true);
    expect(isValidSpriteForSlot('part:hat.unknown', 'HAT')).toBe(false);
    expect(isValidSpriteForSlot('part:hat.wizard', 'PET_ACCESSORY')).toBe(
      false,
    );
    // emoji: only EMOTE
    expect(isValidSpriteForSlot('emoji:🐱', 'PET_ACCESSORY')).toBe(false);
    expect(isValidSpriteForSlot('emoji:🎉', 'EMOTE')).toBe(true);
    expect(isValidSpriteForSlot('emoji:🎩', 'HAT')).toBe(false);
    expect(isValidSpriteForSlot('emoji:🌌', 'BACKGROUND')).toBe(false);
    // color: only BACKGROUND / FRAME
    expect(isValidSpriteForSlot('color:#88ccff', 'BACKGROUND')).toBe(true);
    expect(isValidSpriteForSlot('color:#ffd700', 'FRAME')).toBe(true);
    expect(isValidSpriteForSlot('color:#ffd700', 'TOP')).toBe(false);
    expect(isValidSpriteForSlot('color:#ffd700', 'PET_ACCESSORY')).toBe(false);
    // uploaded assets fit any slot
    const uuid = '0b6f7c1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e';
    expect(isValidSpriteForSlot(uuid, 'TOP')).toBe(true);
    expect(isValidSpriteForSlot('https://cdn.test/a.png', 'HELD')).toBe(true);
  });

  it('isValidSpriteForSlot petacc only on PET_ACCESSORY', () => {
    for (const key of PET_SHOP_ACCESSORY_KEYS)
      expect(isValidSpriteForSlot(`petacc:${key}`, 'PET_ACCESSORY')).toBe(true);
    expect(isValidSpriteForSlot('petacc:laco', 'HAT')).toBe(false);
    expect(isValidSpriteForSlot('petacc:laco', 'ACCESSORY')).toBe(false);
    // only shop accessories (not built-in catalog ones, not unknown keys)
    expect(isValidSpriteForSlot('petacc:bruxa', 'PET_ACCESSORY')).toBe(false);
    expect(isValidSpriteForSlot('petacc:', 'PET_ACCESSORY')).toBe(false);
    // PET_ACCESSORY accepts nothing else
    const uuid = '0b6f7c1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e';
    expect(isValidSpriteForSlot(uuid, 'PET_ACCESSORY')).toBe(false);
    expect(isValidSpriteForSlot('/api/assets/dev/a.png', 'PET_ACCESSORY')).toBe(
      false,
    );
  });
});

describe('petAccessoryKeyOf', () => {
  it('extracts a shop accessory key of a petacc: ref, null otherwise', () => {
    expect(petAccessoryKeyOf('petacc:coroa')).toBe('coroa');
    expect(petAccessoryKeyOf('petacc:bruxa')).toBeNull();
    expect(petAccessoryKeyOf('part:hat.wizard')).toBeNull();
    expect(petAccessoryKeyOf(null)).toBeNull();
  });
});
