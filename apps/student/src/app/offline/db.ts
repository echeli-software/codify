/**
 * Tiny IndexedDB wrapper.  Two object stores back the offline subsystem:
 *
 *   identity   key='current' → CachedIdentity bundle from GET /me + auth
 *   queue      keyPath='clientEventId' → typed QueuedEvent rows
 *
 * Why no idb / dexie: this is ~80 LOC, the API surface is small, and
 * adding a runtime dep for that would dwarf the code. If the queue grows
 * to thousands of rows or we add encryption-at-rest for quiz keys
 * (per /docs/16-offline §9), we can swap in idb without changing callers.
 */

const DB_NAME = 'codify-offline';
export const DB_VERSION = 5;
const STORE_IDENTITY = 'identity';
const STORE_QUEUE = 'queue';
/** Per-course download records (keyPath 'courseId'). Phase 8b. */
const STORE_DOWNLOADS = 'downloads';
/** Downloaded lesson content (keyPath 'lessonId', index 'byCourse'). Phase 8b. */
const STORE_DL_LESSONS = 'dl_lessons';
/**
 * Retired in v5: the offline dressing room's avatar + inventory bundle.
 * The identity bundle's look replaces it.
 */
const RETIRED_STORE_ASSETS = 'assets';
/** Telemetry events buffered while offline (key 'buffer' → event array). v3. */
const STORE_TELEMETRY = 'telemetry';
/**
 * Downloaded ContentTranslation values (keyPath 'key' = locale|type|id,
 * index 'byCourse'). v3 — read by the offline translation source.
 */
const STORE_DL_TRANSLATIONS = 'dl_translations';

let openP: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (openP) return openP;
  openP = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      upgradeDb(req.result, req.transaction, ev.oldVersion);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      // Let a later call retry (e.g. storage was blocked transiently).
      openP = null;
      reject(req.error);
    };
  });
  return openP;
}

/**
 * Schema upgrade from `oldVersion` (0 = fresh install). Exported for the
 * spec; IndexedDB calls it from `onupgradeneeded`.
 */
export function upgradeDb(
  db: IDBDatabase,
  txn: IDBTransaction | null,
  oldVersion: number,
): void {
  if (!db.objectStoreNames.contains(STORE_IDENTITY)) {
    db.createObjectStore(STORE_IDENTITY);
  }
  if (!db.objectStoreNames.contains(STORE_QUEUE)) {
    const store = db.createObjectStore(STORE_QUEUE, {
      keyPath: 'clientEventId',
    });
    store.createIndex('byTimestamp', 'clientTimestamp', { unique: false });
  }
  // v2: download cache (Phase 8b).
  if (!db.objectStoreNames.contains(STORE_DOWNLOADS)) {
    db.createObjectStore(STORE_DOWNLOADS, { keyPath: 'courseId' });
  }
  if (!db.objectStoreNames.contains(STORE_DL_LESSONS)) {
    const ls = db.createObjectStore(STORE_DL_LESSONS, {
      keyPath: 'lessonId',
    });
    ls.createIndex('byCourse', 'courseId', { unique: false });
  }
  // v3: offline telemetry buffer.
  if (!db.objectStoreNames.contains(STORE_TELEMETRY)) {
    db.createObjectStore(STORE_TELEMETRY);
  }
  if (!db.objectStoreNames.contains(STORE_DL_TRANSLATIONS)) {
    const ts = db.createObjectStore(STORE_DL_TRANSLATIONS, {
      keyPath: 'key',
    });
    ts.createIndex('byCourse', 'courseId', { unique: false });
  }
  // v4: pets-only identity. The bundle's avatar/provider-photo shape is
  // gone (refilled by the next prime).
  if (oldVersion > 0 && oldVersion < 4 && txn) {
    txn.objectStore(STORE_IDENTITY).clear();
  }
  // v5: queued dressing-room edits (`avatar_*`) can no longer replay — run
  // again for devices that reached v4 before this sweep existed — and the
  // dressing room's own bundle store goes.
  if (oldVersion > 0 && oldVersion < 5 && txn) {
    const cursorReq = txn.objectStore(STORE_QUEUE).openCursor();
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) return;
      const kind = (cursor.value as { kind?: unknown } | null)?.kind;
      if (typeof kind === 'string' && kind.startsWith('avatar_'))
        cursor.delete();
      cursor.continue();
    };
  }
  if (db.objectStoreNames.contains(RETIRED_STORE_ASSETS)) {
    db.deleteObjectStore(RETIRED_STORE_ASSETS);
  }
}

/**
 * Run a transaction.  `fn` returns either an `IDBRequest` (single-shot
 * get/put/delete) or a `Promise<T>` (cursor-driven aggregations).  The
 * wrapper resolves to whichever the request produced.
 */
async function tx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | Promise<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    const result = fn(store);
    if (result instanceof IDBRequest) {
      result.onsuccess = () => resolve(result.result);
      result.onerror = () => reject(result.error);
    } else {
      result.then(resolve, reject);
    }
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('aborted'));
  });
}

export const idbStores = {
  STORE_IDENTITY,
  STORE_QUEUE,
  STORE_DOWNLOADS,
  STORE_DL_LESSONS,
  STORE_TELEMETRY,
  STORE_DL_TRANSLATIONS,
};

/** True when IndexedDB exists in this runtime (false in jsdom/SSR). */
export function idbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

export { openDb, tx };
