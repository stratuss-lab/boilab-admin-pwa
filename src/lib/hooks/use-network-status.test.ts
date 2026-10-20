import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNetworkStatus } from '@/lib/hooks/use-network-status';

describe('useNetworkStatus', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns online status from navigator.onLine', () => {
    vi.stubGlobal('navigator', { onLine: true } as Navigator);
    const { result } = renderHook(() => useNetworkStatus());
    expect(result.current.isOnline).toBe(true);
  });

  it('returns false when offline', () => {
    vi.stubGlobal('navigator', { onLine: false } as Navigator);
    const { result } = renderHook(() => useNetworkStatus());
    expect(result.current.isOnline).toBe(false);
  });

  it('updates status on online/offline events', () => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal('navigator', { onLine: true } as Navigator);
    vi.stubGlobal('window', {
      addEventListener,
      removeEventListener,
    } as unknown as Window);

    const { result, unmount } = renderHook(() => useNetworkStatus());
    expect(result.current.isOnline).toBe(true);

    // Simulate offline event
    const offlineHandler = addEventListener.mock.calls.find(
      (c) => c[0] === 'offline',
    )?.[1];
    act(() => {
      offlineHandler?.();
    });
    expect(result.current.isOnline).toBe(false);

    // Verify cleanup removes listeners
    unmount();
    expect(removeEventListener).toHaveBeenCalledWith(
      'online',
      expect.any(Function),
    );
    expect(removeEventListener).toHaveBeenCalledWith(
      'offline',
      expect.any(Function),
    );
  });
});
