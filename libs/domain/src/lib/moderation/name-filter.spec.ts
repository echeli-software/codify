import blocklist from './blocklist.v1.json' with { type: 'json' };
import {
  DISPLAY_NAME_MAX_LENGTH,
  NAME_BLOCKLIST_VERSION,
  NICKNAME_MAX_LENGTH,
  checkName,
  foldName,
  normalizeName,
} from './name-filter.js';

const nick = (raw: string | null | undefined) =>
  checkName(raw, { maxLength: NICKNAME_MAX_LENGTH });

const ZWJ = '‍';
const ZWSP = '​';
const ZWNJ = '‌';
const BOM = '﻿';

describe('normalizeName', () => {
  it('applies NFKC, strips control/format chars and collapses whitespace', () => {
    expect(normalizeName('  Dona \t  Capi  ')).toBe('Dona Capi');
    expect(normalizeName(`Bo${ZWSP}l${ZWJ}t${ZWNJ}${BOM}`)).toBe('Bolt');
    expect(normalizeName('Ｂｏｌｔ')).toBe('Bolt'); // fullwidth → ASCII
    expect(normalizeName('a\u0000b\u0007c')).toBe('abc');
    expect(normalizeName('José')).toBe('José'); // composed
  });
});

describe('checkName', () => {
  it("accepts José, Zoë, Ngozi, さくら, O'Brien, Anne-Marie, Cassandra, Dr. Who", () => {
    for (const name of [
      'José',
      'Zoë',
      'Ngozi',
      'さくら',
      "O'Brien",
      'O’Brien',
      'Anne-Marie',
      'Cassandra',
      'Dr. Who',
      'Ás',
      'Bob',
      'Scunthorpe',
      'Mohammed',
      'Иван', // Cyrillic names still pass; folding is only for matching.
      'Αλέξανδρος',
      'Nguyễn Thị Minh Khai',
      'R2-D2',
      'Agent 007',
      'Dona Capi',
    ]) {
      expect({ name, check: nick(name) }).toEqual({
        name,
        check: { ok: true, value: normalizeName(name) },
      });
    }
  });

  it('returns the normalised value and maps blank to null', () => {
    expect(nick('  Dona   Capi ')).toEqual({ ok: true, value: 'Dona Capi' });
    expect(nick('   ')).toEqual({ ok: true, value: null });
    expect(nick(`${ZWSP}${ZWJ}`)).toEqual({ ok: true, value: null });
    expect(nick('')).toEqual({ ok: true, value: null });
    expect(nick(null)).toEqual({ ok: true, value: null });
    expect(nick(undefined)).toEqual({ ok: true, value: null });
  });

  it('rejects emoji, @, /, URLs, 4+ digit runs', () => {
    expect(nick('Bolt 🐶')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('me@mail')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('a/b')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('https://x.io')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('Call_me')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('Bolt 1234')).toEqual({ ok: false, reason: 'digits' });
    expect(nick('11 99999 8888')).toEqual({ ok: false, reason: 'digits' });
    expect(nick('1️⃣2️⃣')).toEqual({
      ok: false,
      reason: 'chars',
    }); // keycap emoji
    expect(nick('...')).toEqual({ ok: false, reason: 'chars' });
    expect(nick('ㅤ')).toEqual({ ok: true, value: null }); // Hangul filler
    expect(nick('Bolt 123')).toEqual({ ok: true, value: 'Bolt 123' });
  });

  it('rejects a blocked word with zero-width joiners, fullwidth letters, leetspeak, repeated letters, dotted spelling', () => {
    const blocked = { ok: false, reason: 'blocked' };
    // Plain, any case, as a whole token anywhere in the name.
    expect(nick('shit')).toEqual(blocked);
    expect(nick('SHIT')).toEqual(blocked);
    expect(nick('Big shit dog')).toEqual(blocked);
    expect(nick('porra')).toEqual(blocked);
    expect(nick('Caralho')).toEqual(blocked);
    // Zero-width characters inside the word.
    expect(nick(`sh${ZWJ}it`)).toEqual(blocked);
    expect(nick(`s${ZWSP}h${ZWNJ}i${BOM}t`)).toEqual(blocked);
    // Fullwidth letters.
    expect(nick('ｓｈｉｔ')).toEqual(blocked);
    // Leetspeak 0 1 3 4 5 7.
    expect(nick('sh1t')).toEqual(blocked);
    expect(nick('5h17')).toEqual(blocked);
    expect(nick('p0rr4')).toEqual(blocked);
    expect(nick('m3rd4')).toEqual(blocked);
    // @ and $ are leet too; they never pass (blocked or chars).
    expect(nick('bit@ch').ok).toBe(false);
    expect(nick('$hit').ok).toBe(false);
    // Repeated letters, including words that have a real double letter (F22).
    expect(nick('shiiiiit')).toEqual(blocked);
    expect(nick('assssshole')).toEqual(blocked);
    expect(nick('asshole')).toEqual(blocked);
    expect(nick('poooorra')).toEqual(blocked);
    expect(nick('caraaaalho')).toEqual(blocked);
    // Diacritics.
    expect(nick('mérdá')).toEqual(blocked);
    // Dotted, hyphenated and spaced spellings.
    expect(nick('s.h.i.t')).toEqual(blocked);
    expect(nick('s-h-i-t')).toEqual(blocked);
    expect(nick('s h i t')).toEqual(blocked);
    expect(nick('my s.h.i.t dog')).toEqual(blocked);
    expect(nick("s'h'i't")).toEqual(blocked);
  });

  it('folds Cyrillic and Greek look-alikes to Latin (F23)', () => {
    const blocked = { ok: false, reason: 'blocked' };
    // F23's example was `fооl`; "fool" left the list (fix round 1), so the
    // same Cyrillic о is shown on "porra".
    expect(nick('p\u043Erra')).toEqual(blocked); // Cyrillic о
    expect(nick('\u0455hit')).toEqual(blocked); // Cyrillic ѕ
    expect(nick('p\u043Err\u0430')).toEqual(blocked); // Cyrillic о and а
    expect(nick('\u0440orra')).toEqual(blocked); // Cyrillic р
    expect(nick('p\u03BFrra')).toEqual(blocked); // Greek ο
    expect(nick('P\u039FRRA')).toEqual(blocked); // Greek capital Ο
    expect(nick('\u039Frra P\u039FRRA').ok).toBe(false);
  });

  it('maps Greek eta the same in both cases', () => {
    expect(foldName('\u0397')).toBe(foldName('\u03B7'));
    expect(nick('\u0397ITLER')).toEqual({ ok: false, reason: 'blocked' });
    expect(nick('\u03B7itler')).toEqual({ ok: false, reason: 'blocked' });
  });

  it('catches a blocked word split inside one word or across short words', () => {
    const blocked = { ok: false, reason: 'blocked' };
    expect(nick('Big sh.it dog')).toEqual(blocked);
    expect(nick('Bolt fu-ck')).toEqual(blocked);
    expect(nick('big sh2it')).toEqual(blocked);
    expect(nick('fu ck off')).toEqual(blocked);
  });

  it('real names still pass the split checks', () => {
    for (const name of [
      'José',
      'Zoë',
      'Ngozi',
      'さくら',
      "O'Brien",
      'Anne-Marie',
      'Cassandra',
      'Dr. Who',
      'Иван',
      'Ana Lu',
      'Mary Ann Lee',
      'Bo Li',
      'Jean-Luc Picard',
    ]) {
      expect({ name, ok: nick(name).ok }).toEqual({ name, ok: true });
    }
  });

  it('never matches inside a longer word', () => {
    for (const name of ['Cassandra', 'Shitake', 'Scunthorpe', 'Classic']) {
      expect(nick(name).ok).toBe(true);
    }
  });

  it('max 20 for nicknames; display names keep 80', () => {
    expect(NICKNAME_MAX_LENGTH).toBe(20);
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(80);
    expect(nick('a'.repeat(20))).toEqual({ ok: true, value: 'a'.repeat(20) });
    expect(nick('a'.repeat(21))).toEqual({ ok: false, reason: 'too_long' });
    // Length counts after whitespace normalisation, in code points.
    expect(nick(`  ${'a'.repeat(20)}  `).ok).toBe(true);
    expect(nick('さ'.repeat(20)).ok).toBe(true);
    const display = (s: string) =>
      checkName(s, { maxLength: DISPLAY_NAME_MAX_LENGTH });
    expect(display('a'.repeat(80))).toEqual({
      ok: true,
      value: 'a'.repeat(80),
    });
    expect(display('a'.repeat(81))).toEqual({ ok: false, reason: 'too_long' });
  });
});

describe('blocklist.v1.json', () => {
  const all = Object.values(blocklist.terms).flat();

  it('carries its version and pt-BR + en-US terms', () => {
    expect(NAME_BLOCKLIST_VERSION).toBe(1);
    expect(blocklist.version).toBe(NAME_BLOCKLIST_VERSION);
    expect(blocklist.terms['pt-BR'].length).toBeGreaterThan(10);
    expect(blocklist.terms['en-US'].length).toBeGreaterThan(10);
  });

  it('is stored already folded (repeated letters collapsed, F22)', () => {
    for (const term of all)
      expect({ term, folded: foldName(term) }).toEqual({
        term,
        folded: term,
      });
    expect(new Set(all).size).toBe(all.length);
  });

  it('records the real names it knowingly collides with', () => {
    // Deliberate curation: these real names are blocked by a term kept for
    // the harm it prevents (see blocklist.v1.json "knownCollisions").
    expect(blocklist.knownCollisions.map((c) => c.name)).toEqual([
      'Putta',
      'Nazi',
      'Niger',
      'Rapé',
      'Corno',
      'Fagg',
    ]);
    for (const { name } of blocklist.knownCollisions)
      expect({ name, check: nick(name) }).toEqual({
        name,
        check: { ok: false, reason: 'blocked' },
      });
  });

  it('holds no term that folds onto a common short word or name', () => {
    // Collapsing doubles makes "ass" → "as" (pt-BR article, the name Ás),
    // "boob" → "bob": such terms stay out of the list.
    for (const innocent of [
      'as',
      'bob',
      'pop',
      'but',
      'pe',
      'cu',
      'pinto',
      'fool', // folds to "fol": dropped in fix round 1
      'moron', // dropped in fix round 1
    ]) {
      expect(all).not.toContain(foldName(innocent));
    }
  });
});
