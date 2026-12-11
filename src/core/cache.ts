/** Cache IndexedDB très simple (clé -> ArrayBuffer + date). Sans effet si IndexedDB est absent (tests Node). */
const DB = 'nathstudio-earth64';
const STORE = 'http';

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((res) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => res(null);
  });
}

let dbp: Promise<IDBDatabase | null> | null = null;
const db = () => (dbp ??= open());

export interface CacheEntry { t: number; type: string; data: ArrayBuffer }

export async function cacheGet(key: string, ttlMs: number): Promise<CacheEntry | null> {
  const d = await db();
  if (!d) return null;
  return new Promise((res) => {
    const rq = d.transaction(STORE).objectStore(STORE).get(key);
    rq.onsuccess = () => {
      const v = rq.result as CacheEntry | undefined;
      res(v && Date.now() - v.t < ttlMs ? v : null);
    };
    rq.onerror = () => res(null);
  });
}

export async function cacheSet(key: string, type: string, data: ArrayBuffer): Promise<void> {
  const d = await db();
  if (!d) return;
  await new Promise<void>((res) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ t: Date.now(), type, data } satisfies CacheEntry, key);
    tx.oncomplete = () => res();
    tx.onerror = () => res();
  });
}
