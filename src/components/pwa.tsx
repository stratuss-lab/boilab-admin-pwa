'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useOfflineQueue } from '@/lib/offline-queue';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Registers the service worker in production (mounted globally in the layout). */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' ||
      !('serviceWorker' in navigator)
    ) {
      return undefined;
    }

    navigator.serviceWorker.register('/sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            // UpdateNotification picks this up via its own registration check.
          }
        });
      });
    });

    return undefined;
  }, []);

  return null;
}

/** Shows an "Install app" button when the browser offers installation. */
export function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!deferred) return null;

  const install = async () => {
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  return (
    <Button variant="outline" size="sm" onClick={install}>
      Install app
    </Button>
  );
}

/** Shows an update prompt when a new service worker is available. */
export function UpdateNotification() {
  const { pendingCount } = useOfflineQueue();
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;

    const check = async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        setUpdateAvailable(true);
      }
      reg?.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            setUpdateAvailable(true);
          }
        });
      });
    };
    check();

    return undefined;
  }, []);

  const applyUpdate = useCallback(() => {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      window.location.reload();
    });
    navigator.serviceWorker.ready.then((reg) => {
      reg.waiting?.postMessage({ type: 'skip-waiting' });
    });
  }, []);

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between gap-2 px-4 py-3 rounded-lg border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 text-sm text-neutral-700">
        <span>New version available</span>
        {pendingCount > 0 && (
          <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
            {pendingCount} pending change{pendingCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>
      <Button size="sm" onClick={applyUpdate}>
        Update
      </Button>
    </div>
  );
}
