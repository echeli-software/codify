import { fnv1a, mulberry32, rngFromString } from './rng.js';

describe('pet rng', () => {
  it('mulberry32 matches the prototype rng sequence', () => {
    // Values from the prototype core.js `rng(424242)`.
    const proto = (s: number) => () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const a = mulberry32(424242),
      b = proto(424242);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('fnv1a hashes strings to stable unsigned 32-bit values', () => {
    expect(fnv1a('')).toBe(0x811c9dc5);
    expect(fnv1a('a')).toBe(0xe40c292c);
    expect(fnv1a('foobar')).toBe(0xbf9cf968);
  });

  it('rngFromString is deterministic per seed', () => {
    const a = rngFromString('x'),
      b = rngFromString('x'),
      c = rngFromString('y');
    const av = a();
    expect(b()).toBe(av);
    expect(c()).not.toBe(av);
  });
});
