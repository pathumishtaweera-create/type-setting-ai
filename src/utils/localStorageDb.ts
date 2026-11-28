import type { DocumentItem } from '../App';

const DB_NAME = 'sinhala_ocr_private_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const DOCUMENTS_KEY = 'user_documents_v1';
const SELECTED_ID_STORAGE_KEY = 'sinhala_ocr_selected_doc_id_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });
}

export async function loadLocalDocuments(): Promise<DocumentItem[]> {
  try {
    const db = await openDatabase();
    return await new Promise<DocumentItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DOCUMENTS_KEY);

      req.onsuccess = () => {
        const result = req.result;
        if (Array.isArray(result)) {
          resolve(result as DocumentItem[]);
        } else {
          resolve([]);
        }
      };

      req.onerror = () => {
        reject(req.error ?? new Error('Failed to read documents from IndexedDB.'));
      };

      tx.oncomplete = () => {
        db.close();
      };
    });
  } catch {
    return [];
  }
}

export async function saveLocalDocuments(documents: DocumentItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(documents, DOCUMENTS_KEY);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to save documents to IndexedDB.'));

      tx.oncomplete = () => {
        db.close();
      };
    });
  } catch (err) {
    console.warn('Unable to persist documents in browser storage:', err);
  }
}

export async function clearAllLocalDocuments(): Promise<void> {
  try {
    window.localStorage.removeItem(SELECTED_ID_STORAGE_KEY);
  } catch {
    // Ignore storage access restrictions
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(DOCUMENTS_KEY);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to clear documents from IndexedDB.'));

      tx.oncomplete = () => {
        db.close();
      };
    });
  } catch (err) {
    console.warn('Unable to clear documents from browser storage:', err);
  }
}

export function loadSelectedDocId(): string {
  try {
    return window.localStorage.getItem(SELECTED_ID_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSelectedDocId(docId: string): void {
  try {
    if (docId) {
      window.localStorage.setItem(SELECTED_ID_STORAGE_KEY, docId);
    } else {
      window.localStorage.removeItem(SELECTED_ID_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access restrictions
  }
}
