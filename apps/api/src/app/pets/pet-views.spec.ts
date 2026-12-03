import {
  defaultIdentityColor,
  PET_CATALOG,
  petVariantWords,
  publicPetNames,
  type PetCatalogEntryDef,
} from '@codify/domain';
import {
  GamificationConfigService,
  validateConfigValue,
} from '../gamification/gamification-config.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import {
  identityEquippedSelect,
  IDENTITY_USER_SELECT,
  loadPublicIdentities,
  toPetView,
  toPublicIdentity,
  type ActivePetRow,
} from './pet-views.js';

const STAGE_XP = { teen: 500, adult: 2000 };
const OFF = { stageXp: STAGE_XP, publicBaseMaterial: false };
const ON = { stageXp: STAGE_XP, publicBaseMaterial: true };

/** A legendary-looking entry: rare material, rare part and an aura. */
const RARE: PetCatalogEntryDef = (() => {
  const e = PET_CATALOG.find(
    (x) => x.art.material !== 'none' && x.art.rarePart !== 'none' && x.art.aura,
  );
  if (!e) throw new Error('catalog has no material + rarePart + aura entry');
  return e;
})();
const COMMON = PET_CATALOG.find((x) => x.art.material === 'none')!;

function pet(
  entryKey: string,
  extra: Partial<ActivePetRow> = {},
): ActivePetRow {
  return { entryKey, nickname: 'Secret Nick', xp: 2500, ...extra };
}

function user(
  activePet: ActivePetRow | null,
  identityColor: string | null = null,
) {
  return { id: 'user-1', displayName: 'Ana', identityColor, activePet };
}

const FORBIDDEN = [
  'rarity',
  'family',
  'source',
  'key',
  'entryKey',
  'xp',
  'mood',
  'nickname',
];

/** Every object key anywhere under `v`. */
function allKeys(v: unknown, out: string[] = []): string[] {
  if (v && typeof v === 'object') {
    for (const [k, child] of Object.entries(v)) {
      out.push(k);
      allKeys(child, out);
    }
  }
  return out;
}

describe('toPublicIdentity', () => {
  it('PublicIdentity keys are exactly displayName, pet, frame, background, color; pet keys exactly art, stage, names', () => {
    const id = toPublicIdentity(
      user(pet(RARE.key)),
      [
        {
          slot: 'FRAME',
          spriteAssetId: 'frame:stars',
          deletedAt: null,
          spriteUrl: null,
        },
        {
          slot: 'BACKGROUND',
          spriteAssetId: 'habitat:sky',
          deletedAt: null,
          spriteUrl: null,
        },
      ],
      OFF,
    );
    expect(Object.keys(id).sort()).toEqual(
      ['background', 'color', 'displayName', 'frame', 'pet'].sort(),
    );
    expect(Object.keys(id.pet!).sort()).toEqual(['art', 'names', 'stage']);
    expect(Object.keys(id.frame!).sort()).toEqual([
      'spriteAssetId',
      'spriteUrl',
    ]);
    expect(Object.keys(id.background!).sort()).toEqual([
      'spriteAssetId',
      'spriteUrl',
    ]);
    // Exact-name scan (preflight F42): nothing private anywhere in the tree.
    const keys = allKeys(id);
    for (const k of FORBIDDEN) expect(keys).not.toContain(k);
    expect(JSON.stringify(id)).not.toContain('Secret Nick');
    expect(JSON.stringify(id)).not.toContain(RARE.key);
    expect(id.displayName).toBe('Ana');
    expect(id.pet!.stage).toBe('adult');
    expect(id.pet!.names).toEqual(publicPetNames(RARE));
    expect(id.frame).toEqual({ spriteAssetId: 'frame:stars', spriteUrl: null });
  });

  it('public string scan: no rarity, material, colour, event, country or family word for any catalog pet, flag on or off', () => {
    // Word list from the same tables the entry names are built from.
    const words = [
      ...petVariantWords('en-US'),
      ...petVariantWords('pt-BR'),
      'COMMON',
      'UNCOMMON',
      'RARE',
      'LEGENDARY',
      'NEST',
      'TREAT_ONLY',
      'EVENT',
    ];
    const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}_])(${words.map(escape).join('|')})(?![\\p{L}\\p{N}_])`,
      'u',
    );
    // Every rarity, family (country included) and event is covered.
    expect(new Set(PET_CATALOG.map((e) => e.rarity)).size).toBe(4);
    expect(PET_CATALOG.some((e) => e.family === 'world')).toBe(true);
    expect(PET_CATALOG.some((e) => e.event)).toBe(true);
    for (const e of PET_CATALOG)
      for (const opts of [OFF, ON]) {
        const json = JSON.stringify(
          toPublicIdentity(user(pet(e.key)), [], opts),
        );
        expect([e.key, json.match(pattern)?.[0] ?? null]).toEqual([
          e.key,
          null,
        ]);
      }
  });

  it('fullNames (staff owner view) keeps the full entry names', () => {
    const id = toPublicIdentity(user(pet(RARE.key)), [], {
      ...OFF,
      fullNames: true,
    });
    expect(id.pet!.names).toEqual(RARE.names);
  });

  it('publicBaseMaterial strips material, rarePart and aura; owner PetView unchanged', () => {
    expect(['crystal', 'wings', 'halo']).toContain(RARE.art.rarePart);
    const off = toPublicIdentity(user(pet(RARE.key)), [], OFF);
    expect(off.pet!.art.material).toBe(RARE.art.material);
    expect(off.pet!.art.rarePart).toBe(RARE.art.rarePart);
    expect(off.pet!.art.aura).toBe(true);

    const on = toPublicIdentity(user(pet(RARE.key)), [], ON);
    expect(on.pet!.art.material).toBe('none');
    expect(on.pet!.art.rarePart).toBe('none');
    expect('aura' in on.pet!.art).toBe(false);
    // Everything else in the art is untouched.
    expect(on.pet!.art).toEqual(
      Object.fromEntries(
        Object.entries(RARE.art)
          .filter(([k]) => k !== 'aura')
          .map(([k, v]) => [
            k,
            k === 'material' || k === 'rarePart' ? 'none' : v,
          ]),
      ),
    );

    // The catalog entry was not mutated, and the owner view never reads the flag.
    expect(RARE.art.material).not.toBe('none');
    expect(RARE.art.rarePart).not.toBe('none');
    expect(RARE.art.aura).toBe(true);
    const owner = toPetView(
      {
        id: 'p1',
        entryKey: RARE.key,
        nickname: 'Secret Nick',
        adoptedAt: new Date(0),
        source: 'NEST',
        xp: 2500,
        accessoryItemId: null,
      },
      STAGE_XP,
    );
    expect(owner!.art.material).toBe(RARE.art.material);
    expect(owner!.art.rarePart).toBe(RARE.art.rarePart);
    expect(owner!.art.aura).toBe(true);
    expect(owner!.rarity).toBe(RARE.rarity);
  });

  it('deleted item / unknown token / retired pet key → null parts', () => {
    const frame = (spriteAssetId: string, extra = {}) => ({
      slot: 'FRAME' as const,
      spriteAssetId,
      deletedAt: null,
      spriteUrl: null,
      ...extra,
    });
    const bg = (spriteAssetId: string, extra = {}) => ({
      ...frame(spriteAssetId, extra),
      slot: 'BACKGROUND' as const,
    });
    const run = (
      eq: Parameters<typeof toPublicIdentity>[1],
      p: ActivePetRow | null = pet(COMMON.key),
    ) => toPublicIdentity(user(p), eq, OFF);

    // Soft-deleted item.
    expect(
      run([frame('frame:stars', { deletedAt: new Date() })]).frame,
    ).toBeNull();
    expect(
      run([bg('habitat:sky', { deletedAt: new Date() })]).background,
    ).toBeNull();
    // Unknown key under a known prefix; legacy part:/emoji:.
    expect(run([frame('frame:nope')]).frame).toBeNull();
    expect(run([bg('habitat:retired-place')]).background).toBeNull();
    expect(run([bg('part:hair-long')]).background).toBeNull();
    expect(run([frame('emoji:🧢')]).frame).toBeNull();
    // A token that belongs to another slot.
    expect(run([frame('habitat:sky')]).frame).toBeNull();
    expect(run([bg('trick:spin')]).background).toBeNull();
    // An uploaded asset that no longer resolves has nothing to draw.
    expect(
      run([frame('0190a0b0-0000-7000-8000-000000000000')]).frame,
    ).toBeNull();
    expect(
      run([
        frame('0190a0b0-0000-7000-8000-000000000000', {
          spriteUrl: 'https://cdn.example/f.png',
        }),
      ]).frame,
    ).toEqual({
      spriteAssetId: '0190a0b0-0000-7000-8000-000000000000',
      spriteUrl: 'https://cdn.example/f.png',
    });
    expect(run([bg('color:#ffd700')]).background).toEqual({
      spriteAssetId: 'color:#ffd700',
      spriteUrl: null,
    });
    // A pet whose key left the catalog, and no pet at all.
    expect(run([], pet('gone.retired.key')).pet).toBeNull();
    expect(run([], null).pet).toBeNull();
    // Still a renderable identity: name and colour always there.
    const empty = run([frame('frame:nope')], pet('gone.retired.key'));
    expect(empty).toEqual({
      displayName: 'Ana',
      pet: null,
      frame: null,
      background: null,
      color: defaultIdentityColor('user-1'),
    });
  });

  it('a deleted shop accessory is not drawn on the public pet', () => {
    const wearer = PET_CATALOG.find((e) => e.art.accessory === 'none')!;
    const worn = toPublicIdentity(
      user(
        pet(wearer.key, {
          accessoryItemId: 'i1',
          accessoryItem: { spriteAssetId: 'petacc:laco', deletedAt: null },
        }),
      ),
      [],
      OFF,
    );
    expect(worn.pet!.art.accessory).toBe('laco');
    const gone = toPublicIdentity(
      user(
        pet(wearer.key, {
          accessoryItemId: 'i1',
          accessoryItem: {
            spriteAssetId: 'petacc:laco',
            deletedAt: new Date(),
          },
        }),
      ),
      [],
      OFF,
    );
    expect(gone.pet!.art.accessory).toBe('none');
  });

  it('color resolves the stored key or the hash default', () => {
    expect(toPublicIdentity(user(null, 'c07'), [], OFF).color).toBe('c07');
    expect(toPublicIdentity(user(null, null), [], OFF).color).toBe(
      defaultIdentityColor('user-1'),
    );
    expect(toPublicIdentity(user(null, 'c99'), [], OFF).color).toBe(
      defaultIdentityColor('user-1'),
    );
    expect(toPublicIdentity(user(null, '#ff0000'), [], OFF).color).toBe(
      defaultIdentityColor('user-1'),
    );
  });
});

describe('identity selects', () => {
  it('select only what the public identity reads', () => {
    expect(Object.keys(IDENTITY_USER_SELECT).sort()).toEqual([
      'activePet',
      'displayName',
      'id',
      'identityColor',
    ]);
    const args = identityEquippedSelect(['a', 'b']);
    expect(args.where).toEqual({
      userId: { in: ['a', 'b'] },
      slot: { in: ['FRAME', 'BACKGROUND'] },
    });
    expect(args.select.item.select).toEqual({
      spriteAssetId: true,
      deletedAt: true,
    });
  });
});

describe('loadPublicIdentities', () => {
  const ASSET = '0190a0b0-0000-7000-8000-0000000000aa';

  function makeDb(config: Record<string, unknown> = {}) {
    const calls = { user: 0, equipped: 0, asset: 0, config: 0 };
    const users = [
      {
        id: 'u1',
        displayName: 'Ana',
        identityColor: 'c03',
        activePet: pet(RARE.key),
      },
      { id: 'u2', displayName: 'Bia', identityColor: null, activePet: null },
    ];
    const equipped = [
      {
        userId: 'u1',
        slot: 'FRAME',
        item: { spriteAssetId: ASSET, deletedAt: null },
      },
      {
        userId: 'u1',
        slot: 'BACKGROUND',
        item: { spriteAssetId: 'habitat:sky', deletedAt: null },
      },
      {
        userId: 'u2',
        slot: 'FRAME',
        item: { spriteAssetId: 'frame:stars', deletedAt: new Date() },
      },
    ];
    const prisma = {
      user: {
        findMany: async (args: { where: { id: { in: string[] } } }) => {
          calls.user++;
          return users.filter((u) => args.where.id.in.includes(u.id));
        },
      },
      equippedItem: {
        findMany: async (args: {
          where: { userId: { in: string[] }; slot: { in: string[] } };
        }) => {
          calls.equipped++;
          return equipped.filter(
            (e) =>
              args.where.userId.in.includes(e.userId) &&
              args.where.slot.in.includes(e.slot),
          );
        },
      },
      asset: {
        findMany: async (args: { where: { id: { in: string[] } } }) => {
          calls.asset++;
          return args.where.id.in
            .filter((id) => id === ASSET)
            .map((id) => ({ id, url: 'https://cdn.example/frame.png' }));
        },
      },
      gamificationConfig: {
        findUnique: async ({ where }: { where: { key: string } }) => {
          calls.config++;
          return where.key in config
            ? {
                key: where.key,
                value: config[where.key],
                updatedAt: new Date(),
              }
            : null;
        },
        findMany: async ({ where }: { where: { key: { in: string[] } } }) => {
          calls.config++;
          return where.key.in
            .filter((k) => k in config)
            .map((k) => ({ key: k, value: config[k], updatedAt: new Date() }));
        },
      },
    };
    const db = prisma as unknown as PrismaService;
    return { db, calls, cfg: new GamificationConfigService(db) };
  }

  it('maps every requested user in one query per table', async () => {
    const { db, calls, cfg } = makeDb();
    const map = await loadPublicIdentities(db, cfg, ['u1', 'u2', 'u1']);
    expect([...map.keys()].sort()).toEqual(['u1', 'u2']);
    expect(calls).toEqual({ user: 1, equipped: 1, asset: 1, config: 1 });

    const ana = map.get('u1')!;
    expect(ana.color).toBe('c03');
    expect(ana.frame).toEqual({
      spriteAssetId: ASSET,
      spriteUrl: 'https://cdn.example/frame.png',
    });
    expect(ana.background).toEqual({
      spriteAssetId: 'habitat:sky',
      spriteUrl: null,
    });
    expect(ana.pet!.art.material).toBe(RARE.art.material);

    const bia = map.get('u2')!;
    expect(bia).toEqual({
      displayName: 'Bia',
      pet: null,
      frame: null,
      background: null,
      color: defaultIdentityColor('u2'),
    });
  });

  it('reads identity.publicBaseMaterial from config (toggling it strips material)', async () => {
    const on = makeDb({ 'identity.publicBaseMaterial': true });
    const map = await loadPublicIdentities(on.db, on.cfg, ['u1']);
    expect(map.get('u1')!.pet!.art.material).toBe('none');
    expect(map.get('u1')!.pet!.art.rarePart).toBe('none');
    expect('aura' in map.get('u1')!.pet!.art).toBe(false);
  });

  it('public names are the bare species name; ownerView keeps the entry names and the rare look', async () => {
    const on = makeDb({ 'identity.publicBaseMaterial': true });
    const pub = await loadPublicIdentities(on.db, on.cfg, ['u1']);
    expect(pub.get('u1')!.pet!.names).toEqual(publicPetNames(RARE));
    const staff = await loadPublicIdentities(on.db, on.cfg, ['u1'], {
      ownerView: true,
    });
    expect(staff.get('u1')!.pet!.names).toEqual(RARE.names);
    expect(staff.get('u1')!.pet!.art.material).toBe(RARE.art.material);
  });

  it('no ids → no queries', async () => {
    const { db, calls, cfg } = makeDb();
    expect((await loadPublicIdentities(db, cfg, [])).size).toBe(0);
    expect(calls).toEqual({ user: 0, equipped: 0, asset: 0, config: 0 });
  });
});

describe('identity.publicBaseMaterial config', () => {
  it('is a boolean, default false, and can be turned on (preflight F35)', async () => {
    expect(validateConfigValue('identity.publicBaseMaterial', true)).toBeNull();
    expect(
      validateConfigValue('identity.publicBaseMaterial', false),
    ).toBeNull();
    expect(
      validateConfigValue('identity.publicBaseMaterial', 'true'),
    ).not.toBeNull();
    expect(
      validateConfigValue('identity.publicBaseMaterial', 1),
    ).not.toBeNull();

    const rows = new Map<string, unknown>();
    const prisma = {
      gamificationConfig: {
        findUnique: async ({ where }: { where: { key: string } }) =>
          rows.has(where.key)
            ? {
                key: where.key,
                value: rows.get(where.key),
                updatedAt: new Date(),
              }
            : null,
      },
    } as unknown as PrismaService;
    const cfg = new GamificationConfigService(prisma);
    expect(await cfg.get('identity.publicBaseMaterial')).toBe(false);
    rows.set('identity.publicBaseMaterial', true);
    expect(await cfg.get('identity.publicBaseMaterial')).toBe(true);
    rows.set('identity.publicBaseMaterial', 'yes');
    expect(await cfg.get('identity.publicBaseMaterial')).toBe(false);
  });
});
