/**
 * Latest backend-tracked location for a driver (no device GPS, no permissions).
 *
 * Fetches once when `driverId` becomes available and, when `poll` is set, every
 * `intervalMs` while mounted; polling stops on unmount. A 404 (driver has not
 * pinged yet) or any network error resolves to `null`, so callers fall back to a
 * demo coordinate instead of crashing. `refresh()` re-fetches on demand — e.g.
 * right after a simulated Test Ping.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { getDriverLocation, type DriverLocationResponse } from './api-client';

export interface UseDriverLocation {
  location: DriverLocationResponse | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useDriverLocation(
  driverId: string | undefined,
  opts: { poll?: boolean; intervalMs?: number } = {},
): UseDriverLocation {
  const { poll = false, intervalMs = 8000 } = opts;
  const [location, setLocation] = useState<DriverLocationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const fetchOnce = useCallback(async () => {
    if (!driverId) return;
    try {
      const next = await getDriverLocation(driverId);
      if (mounted.current) setLocation(next);
    } catch {
      if (mounted.current) setLocation(null);
    }
  }, [driverId]);

  const refresh = useCallback(() => fetchOnce(), [fetchOnce]);

  useEffect(() => {
    mounted.current = true;
    if (!driverId) {
      setLocation(null);
      return () => {
        mounted.current = false;
      };
    }
    setLoading(true);
    void fetchOnce().finally(() => {
      if (mounted.current) setLoading(false);
    });
    if (!poll) {
      return () => {
        mounted.current = false;
      };
    }
    const timer = setInterval(() => void fetchOnce(), intervalMs);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, [driverId, poll, intervalMs, fetchOnce]);

  return { location, loading, refresh };
}
