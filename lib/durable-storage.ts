import type { StateStorage } from "zustand/middleware";

const DB_NAME = "qryte-durable";
const STORE = "kv";

/**
 * Installed PWAs on iOS and Android often drop localStorage when the system
 * kills the webview (switching apps). IndexedDB survives that more reliably.
 * Session reads try localStorage first, then IndexedDB, and write both.
 */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDb().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function idbGet(key: string): Promise<string | null> {
  return db().then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => {
          const value = req.result;
          resolve(typeof value === "string" ? value : null);
        };
        req.onerror = () => reject(req.error ?? new Error("IndexedDB get failed"));
      }),
  );
}

function idbSet(key: string, value: string): Promise<void> {
  return db().then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction(STORE, "readwrite");
        const req = tx.objectStore(STORE).put(value, key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error("IndexedDB put failed"));
      }),
  );
}

function idbDelete(key: string): Promise<void> {
  return db().then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction(STORE, "readwrite");
        const req = tx.objectStore(STORE).delete(key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error("IndexedDB delete failed"));
      }),
  );
}

export function createDurableStateStorage(): StateStorage {
  return {
    getItem: async (name) => {
      if (typeof window === "undefined") return null;

      let fromLocal: string | null = null;
      try {
        fromLocal = window.localStorage.getItem(name);
      } catch {
        fromLocal = null;
      }
      if (fromLocal) {
        void idbSet(name, fromLocal).catch(() => undefined);
        return fromLocal;
      }

      try {
        const fromIdb = await withTimeout(idbGet(name), 1200, null);
        if (!fromIdb) return null;
        try {
          window.localStorage.setItem(name, fromIdb);
        } catch {
          /* quota or private mode */
        }
        return fromIdb;
      } catch {
        return null;
      }
    },
    setItem: async (name, value) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(name, value);
      } catch {
        /* quota */
      }
      try {
        await withTimeout(idbSet(name, value), 1200, undefined);
      } catch {
        /* ignore */
      }
    },
    removeItem: async (name) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(name);
      } catch {
        /* ignore */
      }
      try {
        await idbDelete(name);
      } catch {
        /* ignore */
      }
    },
  };
}
