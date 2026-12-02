import { DB_VERSION, upgradeDb } from './db';

/** Just enough of IndexedDB for `upgradeDb`: named stores and a cursor. */
function fakeDb(stores: Record<string, Map<string, unknown>>) {
  const names = new Set(Object.keys(stores));
  const store = (name: string) => {
    const data = (stores[name] ??= new Map());
    return {
      clear: jest.fn(() => data.clear()),
      createIndex: jest.fn(),
      openCursor: () => {
        const keys = [...data.keys()];
        let i = 0;
        const req: {
          result: unknown;
          onsuccess: (() => void) | null;
        } = { result: null, onsuccess: null };
        const step = () => {
          const key = keys[i++];
          req.result =
            key === undefined
              ? null
              : {
                  value: data.get(key),
                  delete: () => data.delete(key),
                  continue: () => queueMicrotask(step),
                };
          req.onsuccess?.();
        };
        queueMicrotask(step);
        return req;
      },
    };
  };
  const db = {
    objectStoreNames: { contains: (n: string) => names.has(n) },
    createObjectStore: jest.fn((n: string) => {
      names.add(n);
      return store(n);
    }),
    deleteObjectStore: jest.fn((n: string) => {
      names.delete(n);
      delete stores[n];
    }),
  };
  const txn = { objectStore: store };
  return {
    db: db as unknown as IDBDatabase,
    txn: txn as unknown as IDBTransaction,
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('upgradeDb', () => {
  it('v4 upgrade drops old bundles and queued avatar_* events', async () => {
    const identity = new Map<string, unknown>([
      ['current', { userId: 'u1', avatarUrl: 'https://img.clerk.test/p.png' }],
    ]);
    const queue = new Map<string, unknown>([
      ['e1', { clientEventId: 'e1', kind: 'avatar_equip' }],
      ['e2', { clientEventId: 'e2', kind: 'lesson_complete' }],
      ['e3', { clientEventId: 'e3', kind: 'avatar_config_update' }],
    ]);
    const { db, txn } = fakeDb({ identity, queue });
    upgradeDb(db, txn, 3);
    await flush();
    expect(identity.size).toBe(0);
    expect([...queue.keys()]).toEqual(['e2']);
  });

  it('v5 upgrade from v4 clears queued avatar_* kinds and keeps the look bundle', async () => {
    const bundle = { userId: 'u1', look: null };
    const identity = new Map<string, unknown>([['current', bundle]]);
    const queue = new Map<string, unknown>([
      ['e1', { clientEventId: 'e1', kind: 'avatar_equip' }],
      ['e2', { clientEventId: 'e2', kind: 'identity_equip' }],
      ['e3', { clientEventId: 'e3', kind: 'avatar_config_update' }],
    ]);
    const { db, txn } = fakeDb({ identity, queue });
    upgradeDb(db, txn, 4);
    await flush();
    expect([...queue.keys()]).toEqual(['e2']);
    expect(identity.get('current')).toBe(bundle);
    expect(DB_VERSION).toBe(5);
  });

  it('the old dressing-room bundle store is deleted on upgrade', async () => {
    const { db, txn } = fakeDb({
      assets: new Map([['current', { avatar: {}, inventory: [] }]]),
    });
    upgradeDb(db, txn, 4);
    await flush();
    expect(db.objectStoreNames.contains('assets')).toBe(false);
  });

  it('a fresh install only creates the stores', async () => {
    const { db, txn } = fakeDb({});
    upgradeDb(db, txn, 0);
    await flush();
    expect(
      (db.createObjectStore as unknown as jest.Mock).mock.calls.map(
        (c) => c[0],
      ),
    ).toEqual(expect.arrayContaining(['identity', 'queue', 'telemetry']));
    expect(db.objectStoreNames.contains('assets')).toBe(false);
  });
});
