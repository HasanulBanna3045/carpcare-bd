"use client";

/**
 * IndexedDB storage for offline-first use.
 *
 * Two stores:
 *  - "outbox": writes made while offline, replayed when the connection returns.
 *  - "cache":  the last successful GET for each URL, so screens still render.
 *
 * Everything is namespaced by user id. A farmer must never see data belonging
 * to whoever used the phone before them.
 */

const DB_NAME = "carpcare-offline";
const DB_VERSION = 1;
const OUTBOX = "outbox";
const CACHE = "cache";

export interface OutboxItem {
  id?: number;
  userId: string;
  url: string;
  method: string;
  body: any;
  /** Record table this write belongs to (water-quality, disease, ...). */
  table: string;
  /** Client-side id so the optimistic row can be replaced after sync. */
  tempId: string;
  /** Extra fields needed to render the row before it reaches the server. */
  display: any;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(OUTBOX)) {
        const s = db.createObjectStore(OUTBOX, { keyPath: "id", autoIncrement: true });
        s.createIndex("userId", "userId", { unique: false });
      }
      if (!db.objectStoreNames.contains(CACHE)) {
        db.createObjectStore(CACHE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        try {
          const t = db.transaction(store, mode);
          const req = fn(t.objectStore(store));
          req.onsuccess = () => resolve(req.result as T);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

/* ------------------------------ outbox ------------------------------ */

export async function queueWrite(item: Omit<OutboxItem, "id" | "attempts">) {
  return tx<number>(OUTBOX, "readwrite", (s) =>
    s.add({ ...item, attempts: 0 })
  );
}

export async function getOutbox(userId: string): Promise<OutboxItem[]> {
  const all = await tx<OutboxItem[]>(OUTBOX, "readonly", (s) => s.getAll());
  return (all || []).filter((i) => i.userId === userId);
}

export async function removeFromOutbox(id: number) {
  return tx(OUTBOX, "readwrite", (s) => s.delete(id));
}

export async function updateOutboxItem(item: OutboxItem) {
  return tx(OUTBOX, "readwrite", (s) => s.put(item));
}

export async function clearOutbox(userId: string) {
  const items = await getOutbox(userId);
  await Promise.all(items.map((i) => (i.id ? removeFromOutbox(i.id) : null)));
}

/* ------------------------------- cache ------------------------------- */

export async function putCache(userId: string, url: string, data: any) {
  return tx(CACHE, "readwrite", (s) =>
    s.put({ key: `${userId}|${url}`, data, at: new Date().toISOString() })
  );
}

export async function getCache(
  userId: string,
  url: string
): Promise<{ data: any; at: string } | null> {
  const row = await tx<any>(CACHE, "readonly", (s) => s.get(`${userId}|${url}`));
  return row ? { data: row.data, at: row.at } : null;
}

/** Remove every cached payload and queued write (used on logout). */
export async function clearAllOffline() {
  await tx(CACHE, "readwrite", (s) => s.clear());
  await tx(OUTBOX, "readwrite", (s) => s.clear());
}
