'use client';

import { useCallback, useEffect, useState } from 'react';

interface QueuedMutation {
  id: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  timestamp: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('boilab-admin-offline', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('mutations')) {
          db.createObjectStore('mutations', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as unknown as T);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Returns the number of pending mutations in the offline queue.
 */
export async function getPendingMutationCount(): Promise<number> {
  const db = await openDb();
  const tx = db.transaction('mutations', 'readonly');
  const store = tx.objectStore('mutations');
  const count = await requestToPromise<number>(store.count());
  await new Promise<void>((resolve) => {
    tx.oncomplete = () => resolve();
  });
  db.close();
  return count;
}

/**
 * Returns all pending mutations.
 */
export async function getPendingMutations(): Promise<QueuedMutation[]> {
  const db = await openDb();
  const tx = db.transaction('mutations', 'readonly');
  const store = tx.objectStore('mutations');
  const mutations = await requestToPromise<unknown[]>(store.getAll());
  await new Promise<void>((resolve) => {
    tx.oncomplete = () => resolve();
  });
  db.close();
  return mutations as QueuedMutation[];
}

/**
 * Clears all pending mutations (e.g. after successful background sync).
 */
export async function clearPendingMutations(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('mutations', 'readwrite');
  const store = tx.objectStore('mutations');
  store.clear();
  await new Promise<void>((resolve) => {
    tx.oncomplete = () => resolve();
  });
  db.close();
}

/**
 * React hook that tracks the number of pending offline mutations.
 * Triggers background sync when the browser comes back online.
 */
export function useOfflineQueue() {
  const [pendingCount, setPendingCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setPendingCount(await getPendingMutationCount());
    } catch {
      setPendingCount(0);
    }
  }, []);

  useEffect(() => {
    // Initial read is deferred to avoid setState synchronously in an effect.
    const timer = setTimeout(refresh, 0);

    const onOnline = () => {
      refresh();
      // Trigger background sync to retry queued mutations.
      if ('serviceWorker' in navigator && 'SyncManager' in window) {
        navigator.serviceWorker.ready.then((reg) => {
          const swReg = reg as ServiceWorkerRegistration & {
            sync?: { register: (tag: string) => Promise<void> };
          };
          swReg.sync?.register?.('sync-mutations').catch(() => undefined);
        });
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'offline-queue-changed') {
        refresh();
      }
    };

    window.addEventListener('online', onOnline);
    navigator.serviceWorker?.addEventListener(
      'message',
      onMessage as EventListener,
    );

    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', onOnline);
      navigator.serviceWorker?.removeEventListener(
        'message',
        onMessage as EventListener,
      );
    };
  }, [refresh]);

  return { pendingCount };
}
