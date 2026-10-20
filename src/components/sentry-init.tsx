'use client';

import { useEffect } from 'react';
import { onCLS, onLCP, onTTFB } from 'web-vitals';
import { initSentry, captureMessage } from '@/lib/sentry';

/**
 * Initialize Sentry and web vitals reporting on the client.
 * This component should be rendered once in the root layout.
 */
export function SentryInit() {
  // Initialize Sentry (only if DSN is configured) - safe on server too
  initSentry();

  // Report web vitals to Sentry as measurements - only on client
  useEffect(() => {
    const sendToSentry = (metric: {
      name: string;
      value: number;
      id: string;
      delta: number;
    }) => {
      captureMessage(`Web Vital: ${metric.name}`, {
        level: 'info',
        tags: {
          [metric.name]: String(metric.value),
          metric_id: metric.id,
        },
      });
    };

    // Report web vitals
    onCLS(sendToSentry);
    onLCP(sendToSentry);
    onTTFB(sendToSentry);

    return undefined;
  }, []);

  return null;
}
