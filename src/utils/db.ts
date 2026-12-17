// IndexedDB helper to store custom defect images without localStorage's 5MB quota limits.
const DB_NAME = "DefectSOPDatabase";
const STORE_NAME = "custom_images";

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // Open without specifying explicit version so IndexedDB opens at current version (or version 1 if new),
    // preventing "requested version is less than existing version" errors.
    const request = indexedDB.open(DB_NAME);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const nextVersion = (db.version || 1) + 1;
        db.close();
        const upgradeReq = indexedDB.open(DB_NAME, nextVersion);
        upgradeReq.onupgradeneeded = (ev) => {
          const upgradedDb = (ev.target as IDBOpenDBRequest).result;
          if (!upgradedDb.objectStoreNames.contains(STORE_NAME)) {
            upgradedDb.createObjectStore(STORE_NAME);
          }
        };
        upgradeReq.onsuccess = (ev) => {
          resolve((ev.target as IDBOpenDBRequest).result);
        };
        upgradeReq.onerror = (ev) => {
          reject((ev.target as IDBOpenDBRequest).error);
        };
      } else {
        resolve(db);
      }
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
}

export async function getCustomImagesDB(): Promise<Record<string, string>> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.openCursor();
      const result: Record<string, string> = {};

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          const val = cursor.value;
          if (typeof val === "string" && val.trim().length > 0) {
            result[cursor.key as string] = val;
          }
          cursor.continue();
        } else {
          resolve(result);
        }
      };

      request.onerror = (event) => {
        reject((event.target as IDBRequest).error);
      };
    });
  } catch (err) {
    console.error("Failed to read from IndexedDB:", err);
    return {};
  }
}

export async function saveCustomImageDB(code: string, dataUrl: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(dataUrl, code);

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (err) {
    console.error("Failed to write to IndexedDB:", err);
  }
}

export async function deleteCustomImageDB(code: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(code);

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (err) {
    console.error("Failed to delete from IndexedDB:", err);
  }
}

export async function clearAllCustomImagesDB(): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = (event) => reject((event.target as IDBRequest).error);
    });
  } catch (err) {
    console.error("Failed to clear IndexedDB:", err);
  }
}

export async function saveAllCustomImagesDB(images: Record<string, string>): Promise<void> {
  if (!images || Object.keys(images).length === 0) {
    return; // Cegah penghapusan tidak sengaja saat menerima objek kosong
  }
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      
      const keys = Object.keys(images);
      let completed = 0;
      let hasError = false;

      keys.forEach((key) => {
        const putReq = store.put(images[key], key);
        putReq.onsuccess = () => {
          completed++;
          if (completed === keys.length && !hasError) {
            resolve();
          }
        };
        putReq.onerror = (event) => {
          hasError = true;
          reject((event.target as IDBRequest).error);
        };
      });
    });
  } catch (err) {
    console.error("Failed to update IndexedDB:", err);
  }
}
