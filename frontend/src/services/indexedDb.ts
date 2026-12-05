const DB_NAME = 'smartwrite-local-db';
const DB_VERSION = 1;

export type StoreName =
  | 'documents'
  | 'branches'
  | 'checkpoints'
  | 'history'
  | 'recovery_records'
  | 'settings'
  | 'auth_state';

const memoryFallback = new Map<string, Map<string, unknown>>();

function getMemoryStore(store: StoreName): Map<string, unknown> {
  let map = memoryFallback.get(store);
  if (!map) {
    map = new Map<string, unknown>();
    memoryFallback.set(store, map);
  }
  return map;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const stores: StoreName[] = [
        'documents',
        'branches',
        'checkpoints',
        'history',
        'recovery_records',
        'settings',
        'auth_state',
      ];
      for (const s of stores) {
        if (!db.objectStoreNames.contains(s)) {
          db.createObjectStore(s, { keyPath: 'id' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGetAll<T>(store: StoreName): Promise<T[]> {
  if (!hasIndexedDb()) {
    return Array.from(getMemoryStore(store).values()) as T[];
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(store: StoreName, id: string): Promise<T | null> {
  if (!hasIndexedDb()) {
    return (getMemoryStore(store).get(id) as T | undefined) ?? null;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut<T extends { id: string }>(store: StoreName, item: T): Promise<void> {
  if (!hasIndexedDb()) {
    getMemoryStore(store).set(item.id, item);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDelete(store: StoreName, id: string): Promise<void> {
  if (!hasIndexedDb()) {
    getMemoryStore(store).delete(id);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
