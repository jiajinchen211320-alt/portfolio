const DB_NAME = 'portfolio_exhibition_media_v1';
const STORE_NAME = 'blobs';

const objectUrlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<string> {
  const key = `idb://${id}`;
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(key, objectUrl);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Even if IndexedDB is blocked in private mode, objectUrlCache keeps current session working
  }

  return key;
}

export async function resolveMediaBlob(url: string): Promise<Blob | null> {
  if (!url.startsWith('idb://')) return null;
  const id = url.slice('idb://'.length);
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    return blob || null;
  } catch {
    return null;
  }
}

export function publicAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/assets/') || url.startsWith('/published/')) {
    return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  }
  if (url.startsWith('assets/') || url.startsWith('published/')) {
    return `${import.meta.env.BASE_URL}${url}`;
  }
  return url;
}

export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url.startsWith('idb://')) return publicAssetUrl(url);
  const cached = objectUrlCache.get(url);
  if (cached) return cached;

  const id = url.slice('idb://'.length);
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      objectUrlCache.set(url, objectUrl);
      return objectUrl;
    }
  } catch {
    // ignore
  }
  return '';
}

export async function deleteMediaBlob(url: string): Promise<void> {
  if (!url.startsWith('idb://')) return;
  const cached = objectUrlCache.get(url);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(url);
  }
  const id = url.slice('idb://'.length);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
