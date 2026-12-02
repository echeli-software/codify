import { upgradeDb } from './db';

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

  it('a fresh install only creates the stores', async () => {
    const { db, txn } = fakeDb({});
    upgradeDb(db, txn, 0);
    await flush();
    expect(
      (db.createObjectStore as unknown as jest.Mock).mock.calls.map(
        (c) => c[0],
      ),
    ).toEqual(
      expect.arrayContaining(['identity', 'queue', 'assets', 'telemetry']),
    );
  });
});
