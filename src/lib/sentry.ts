'use client';

import * as Sentry from '@sentry/browser';

/**
 * Initialize Sentry for client-side error tracking.
 * Only enabled when NEXT_PUBLIC_SENTRY_DSN is set.
 */
export function initSentry() {
  if (typeof window === 'undefined') return;

  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    // Set tracesSampleRate to 1.0 in dev, lower in prod
    tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
    // Environment
    environment: process.env.NEXT_PUBLIC_ENV ?? 'development',
    // Before sending, strip sensitive data
    beforeSend(event) {
      // Remove any potential PII from breadcrumbs
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map((b) => {
          if (b.data && typeof b.data === 'object') {
            const data = b.data as Record<string, unknown>;
            delete data.url;
            return b;
          }
          return b;
        });
      }
      return event;
    },
  });
}

/**
 * Capture an exception with optional tags.
 */
export function captureException(
  exception: unknown,
  tags?: Record<string, string>,
) {
  if (typeof window === 'undefined') return;
  Sentry.captureException(exception, { tags });
}

/**
 * Capture a message with optional level and tags.
 */
export function captureMessage(
  message: string,
  options?: {
    level?: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug';
    tags?: Record<string, string>;
  },
) {
  if (typeof window === 'undefined') return;
  Sentry.captureMessage(message, {
    level: options?.level ?? 'error',
    tags: options?.tags,
  });
}
