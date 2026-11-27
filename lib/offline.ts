// Offline sync utilities for Matri-Setu PWA

export interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  table: string;
  recordId: string;
  data: any;
  timestamp: string;
  retries: number;
}

const DB_NAME = 'MatriSetuOfflineDB';
const DB_VERSION = 1;
const SYNC_QUEUE_STORE = 'syncQueue';
const CACHE_STORE = 'cachedData';

let dbInstance: IDBDatabase | null = null;

export async function openDB(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;
  
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
        db.createObjectStore(SYNC_QUEUE_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        const store = db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
        store.createIndex('table', 'table', { unique: false });
      }
    };
    
    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(request.result);
    };
    
    request.onerror = () => reject(request.error);
  });
}

export async function addToSyncQueue(item: Omit<SyncQueueItem, 'id' | 'retries'>): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(SYNC_QUEUE_STORE);
    store.add({ ...item, id: crypto.randomUUID(), retries: 0 });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SYNC_QUEUE_STORE, 'readonly');
    const request = tx.objectStore(SYNC_QUEUE_STORE).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function removeSyncItem(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
    tx.objectStore(SYNC_QUEUE_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function cacheData(key: string, table: string, data: any): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, 'readwrite');
    tx.objectStore(CACHE_STORE).put({ key, table, data, cachedAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCachedData(key: string): Promise<any> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, 'readonly');
    const request = tx.objectStore(CACHE_STORE).get(key);
    request.onsuccess = () => resolve(request.result?.data || null);
    request.onerror = () => reject(request.error);
  });
}

export async function clearUserData(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([SYNC_QUEUE_STORE, CACHE_STORE], 'readwrite');
    tx.objectStore(SYNC_QUEUE_STORE).clear();
    tx.objectStore(CACHE_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Online/offline detection
export function useOnlineStatus() {
  if (typeof window === 'undefined') return { isOnline: true };
  
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return { isOnline };
}

// Sync pending queue to server
export async function syncToServer(apiPush: Function): Promise<{ synced: number; failed: number }> {
  const queue = await getSyncQueue();
  if (queue.length === 0) return { synced: 0, failed: 0 };
  
  const clientId = localStorage.getItem('matrisetu_client_id') || crypto.randomUUID();
  localStorage.setItem('matrisetu_client_id', clientId);
  
  const items = queue.map(item => ({
    client_id: clientId,
    operation: item.operation,
    table_name: item.table,
    record_id: item.recordId,
    data: item.data,
    client_timestamp: item.timestamp,
  }));
  
  try {
    const result = await apiPush({ items });
    
    // Remove successfully synced items
    for (const item of queue) {
      await removeSyncItem(item.id);
    }
    
    localStorage.setItem('matrisetu_last_sync', new Date().toISOString());
    return { synced: result.processed || queue.length, failed: 0 };
  } catch (error) {
    return { synced: 0, failed: queue.length };
  }
}
