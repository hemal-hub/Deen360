import type { QuranSurah } from '../types';

const DB_NAME = 'deen360_offline_v1';
const DB_VERSION = 1;
const STORE_SURAH = 'surahs';

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_SURAH)) {
          db.createObjectStore(STORE_SURAH, { keyPath: 'number' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedSurah(surahNumber: number): Promise<QuranSurah | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAH, 'readonly');
      const store = tx.objectStore(STORE_SURAH);
      const req = store.get(surahNumber);
      req.onsuccess = () => {
        const result = req.result as QuranSurah | undefined;
        resolve(result && Array.isArray(result.ayahs) && result.ayahs.length > 0 ? result : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedSurah(surah: QuranSurah): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAH, 'readwrite');
      const store = tx.objectStore(STORE_SURAH);
      store.put(surah);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listCachedSurahNumbers(): Promise<number[]> {
  const db = await openOfflineDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAH, 'readonly');
      const store = tx.objectStore(STORE_SURAH);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const keys = Array.isArray(req.result) ? req.result.map(Number).filter(Number.isInteger) : [];
        resolve(keys);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}
