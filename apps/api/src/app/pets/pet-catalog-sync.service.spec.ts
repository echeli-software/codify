import { PET_CATALOG } from '@codify/domain';
import { PetCatalogSyncService } from './pet-catalog-sync.service.js';

interface Row {
  key: string;
  no: number;
  rarity: string;
  availability: string;
  family: string;
  eventKey: string | null;
  codexOrder: number;
  availabilityOverride: string | null;
  codexOrderOverride: number | null;
}

/** In-memory `petCatalogEntry` delegate covering what the sync uses. */
function makePrisma(seed: Row[] = []) {
  const rows = new Map(seed.map((r) => [r.key, { ...r }]));
  const writes = { created: 0, updated: 0 };
  const prisma = {
    petCatalogEntry: {
      findMany: async () => [...rows.values()].map((r) => ({ ...r })),
      createMany: async ({
        data,
        skipDuplicates,
      }: {
        data: Partial<Row>[];
        skipDuplicates?: boolean;
      }) => {
        let count = 0;
        for (const d of data) {
          const key = String(d.key);
          if (rows.has(key)) {
            if (skipDuplicates) continue;
            throw new Error(`duplicate ${key}`);
          }
          count++;
          rows.set(key, {
            availabilityOverride: null,
            codexOrderOverride: null,
            eventKey: null,
            ...d,
          } as Row);
          writes.created++;
        }
        return { count };
      },
      update: async ({
        where,
        data,
      }: {
        where: { key: string };
        data: Partial<Row>;
      }) => {
        const row = rows.get(where.key);
        if (!row) throw new Error(`missing ${where.key}`);
        Object.assign(row, data);
        writes.updated++;
        return row;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { key: { in: string[] } };
        data: Partial<Row>;
      }) => {
        let count = 0;
        for (const k of where.key.in) {
          const row = rows.get(k);
          if (!row) continue;
          Object.assign(row, data);
          count++;
          writes.updated++;
        }
        return { count };
      },
    },
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
  };
  const row = (key: string): Row => {
    const r = rows.get(key);
    if (!r) throw new Error(`no row ${key}`);
    return r;
  };
  return { prisma, rows, row, writes };
}

describe('PetCatalogSyncService', () => {
  it('sync inserts 200 entries, is idempotent, keeps overrides, retires removed keys', async () => {
    const ghost: Row = {
      key: 'ghost.base',
      no: 9999,
      rarity: 'COMMON',
      availability: 'NEST',
      family: 'world',
      eventKey: null,
      codexOrder: 9999,
      availabilityOverride: null,
      codexOrderOverride: null,
    };
    const { prisma, rows, row, writes } = makePrisma([ghost]);
    const svc = new PetCatalogSyncService(prisma as never);

    const first = await svc.sync();
    expect(first).toEqual({ inserted: 200, updated: 0, retired: 1 });
    expect(rows.size).toBe(201);
    expect(row('ghost.base').availability).toBe('RETIRED');
    for (const e of PET_CATALOG) {
      expect(row(e.key)).toMatchObject({
        no: e.no,
        rarity: e.rarity,
        availability: e.availability,
        family: e.family,
        eventKey: e.event ?? null,
        codexOrder: e.no,
      });
    }

    // Admin overrides and a drifted code-owned column.
    const bat = row('morcego.event.bruxa');
    expect(bat.eventKey).toBe('bruxa');
    bat.availabilityOverride = 'RETIRED';
    bat.codexOrderOverride = 3;
    bat.rarity = 'COMMON';

    const second = await svc.sync();
    expect(second).toEqual({ inserted: 0, updated: 1, retired: 0 });
    expect(rows.get('morcego.event.bruxa')).toMatchObject({
      rarity: 'RARE',
      availabilityOverride: 'RETIRED',
      codexOrderOverride: 3,
    });

    // Availability drift from code is synced back; the override still wins at read time.
    row('capivara.base').availability = 'TREAT_ONLY';
    expect(await svc.sync()).toEqual({ inserted: 0, updated: 1, retired: 0 });
    expect(row('capivara.base').availability).toBe('NEST');
    expect(row('morcego.event.bruxa').availabilityOverride).toBe('RETIRED');

    // Idempotent: nothing left to write.
    const before = { ...writes };
    expect(await svc.sync()).toEqual({ inserted: 0, updated: 0, retired: 0 });
    expect(writes).toEqual(before);
  });

  it('tolerates a row inserted concurrently between read and insert (skipDuplicates)', async () => {
    const { prisma, rows } = makePrisma();
    const findMany = prisma.petCatalogEntry.findMany;
    prisma.petCatalogEntry.findMany = async () => {
      const snapshot = await findMany();
      // Another instance inserts one entry after our read.
      const e = PET_CATALOG[0];
      rows.set(e.key, {
        key: e.key,
        no: e.no,
        rarity: e.rarity,
        availability: e.availability,
        family: e.family,
        eventKey: e.event ?? null,
        codexOrder: e.no,
        availabilityOverride: null,
        codexOrderOverride: null,
      });
      return snapshot;
    };
    const svc = new PetCatalogSyncService(prisma as never);
    await expect(svc.sync()).resolves.toEqual({
      inserted: 199,
      updated: 0,
      retired: 0,
    });
    expect(rows.size).toBe(200);
  });
});
