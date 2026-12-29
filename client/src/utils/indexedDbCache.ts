const DB_NAME = 'dbc-cinema-wrapped-cache';
const DB_VERSION = 1;
const STORE_NAME = 'catalogue';

interface CachedEntry<T> {
  key: string;
  version: string;
  updatedAt: number;
  data: T;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readCachedCatalogue<T>(
  key: string,
  expectedVersion?: string,
  maxAgeMs = 15 * 60 * 1000
): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as CachedEntry<T> | undefined;
        if (!record) {
          resolve(null);
          return;
        }
        if (expectedVersion && record.version !== expectedVersion) {
          resolve(null);
          return;
        }
        if (Date.now() - record.updatedAt > maxAgeMs) {
          resolve(null);
          return;
        }
        resolve(record.data);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeCachedCatalogue<T>(
  key: string,
  version: string,
  data: T
): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        key,
        version,
        updatedAt: Date.now(),
        data,
      } satisfies CachedEntry<T>);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
