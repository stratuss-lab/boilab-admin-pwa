import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@sentry/browser', () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

import * as Sentry from '@sentry/browser';
import { initSentry, captureException, captureMessage } from '@/lib/sentry';

describe('initSentry', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does nothing when no DSN is configured', () => {
    const originalDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;

    initSentry();

    expect(vi.mocked(Sentry.init)).not.toHaveBeenCalled();

    process.env.NEXT_PUBLIC_SENTRY_DSN = originalDsn;
  });

  it('initializes Sentry when DSN is configured', () => {
    const originalDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    process.env.NEXT_PUBLIC_SENTRY_DSN = 'https://test@sentry.io/123';

    initSentry();

    expect(vi.mocked(Sentry.init)).toHaveBeenCalledTimes(1);
    const config = vi.mocked(Sentry.init).mock.calls[0][0]!;
    expect(config.dsn).toBe('https://test@sentry.io/123');
    expect(typeof config.environment).toBe('string');

    process.env.NEXT_PUBLIC_SENTRY_DSN = originalDsn;
  });
});

describe('captureException', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('calls Sentry.captureException', () => {
    const error = new Error('test error');
    captureException(error);

    expect(vi.mocked(Sentry.captureException)).toHaveBeenCalledWith(error, {
      tags: undefined,
    });
  });
});

describe('captureMessage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('calls Sentry.captureMessage with default level', () => {
    captureMessage('test message');

    expect(vi.mocked(Sentry.captureMessage)).toHaveBeenCalledWith(
      'test message',
      {
        level: 'error',
        tags: undefined,
      },
    );
  });

  it('calls Sentry.captureMessage with custom level and tags', () => {
    captureMessage('custom message', {
      level: 'warning',
      tags: { feature: 'test' },
    });

    expect(vi.mocked(Sentry.captureMessage)).toHaveBeenCalledWith(
      'custom message',
      { level: 'warning', tags: { feature: 'test' } },
    );
  });
});
