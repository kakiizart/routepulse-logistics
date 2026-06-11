/**
 * Driver-day data provider: loads the route from the API, falls back to the
 * bundled demo day when the backend is unreachable, and exposes the stop
 * actions (arrive / deliver / fail / delay / proof-of-delivery) plus a
 * simulated GPS ping for demos.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MOCK_DRIVER_DAY, type DriverDayVm } from '../data';
import {
  getDriverRouteToday,
  getDrivers,
  markStopArrived,
  markStopFailed,
  reportStopDelay,
  submitProofOfDelivery,
  type ProofOfDeliveryRequest,
} from './api-client';
import { DEMO_DRIVER_NAME } from './config';
import { sendSimulatedPing } from './gps';
import { toDriverDayVm } from './live-data';

export interface DriverData {
  vm: DriverDayVm;
  /** True when the API served the data; false in offline demo mode. */
  live: boolean;
  /** First load in flight. */
  loading: boolean;
  /** Last load failure — when set, `vm` is the bundled demo day. */
  error: string | null;
  refresh: () => void;
  /**
   * Stop actions resolve `true` on success and refresh the route. In offline
   * demo mode they resolve `true` without calling the API so the demo flow
   * keeps moving.
   */
  arrive: (stopId?: string) => Promise<boolean>;
  fail: (stopId?: string) => Promise<boolean>;
  delay: (stopId?: string, reason?: string, delayMinutes?: number) => Promise<boolean>;
  submitProof: (stopId: string | undefined, proof: ProofOfDeliveryRequest) => Promise<boolean>;
  /** Dev/demo helper: POST one simulated GPS ping. Resolves to a status line. */
  sendTestPing: () => Promise<string>;
}

const DriverDataContext = createContext<DriverData | null>(null);

export function DriverDataProvider({ children }: { children: ReactNode }) {
  const [vm, setVm] = useState<DriverDayVm>(MOCK_DRIVER_DAY);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // The backend driver id (fixture slug or seeded UUID), resolved by name.
  const driverIdRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      if (driverIdRef.current === null) {
        const drivers = await getDrivers();
        const me =
          drivers.find((d) => d.fullName === DEMO_DRIVER_NAME) ?? drivers[0];
        if (!me) throw new Error('No drivers returned by the API.');
        driverIdRef.current = me.id;
      }
      const today = await getDriverRouteToday(driverIdRef.current);
      setVm(toDriverDayVm(today));
      setLive(true);
      setError(null);
    } catch (cause) {
      driverIdRef.current = null;
      setVm(MOCK_DRIVER_DAY);
      setLive(false);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  const value = useMemo<DriverData>(() => {
    const action = async (run: () => Promise<unknown>, stopId?: string) => {
      if (!live || !stopId) return true; // offline demo: keep the flow moving
      try {
        await run();
        await load();
        return true;
      } catch {
        return false;
      }
    };
    return {
      vm,
      live,
      loading,
      error,
      refresh,
      arrive: (stopId) => action(() => markStopArrived(stopId!), stopId),
      fail: (stopId) => action(() => markStopFailed(stopId!), stopId),
      delay: (stopId, reason, delayMinutes) =>
        action(() => reportStopDelay(stopId!, reason, delayMinutes), stopId),
      // The proof-of-delivery endpoint also marks the stop delivered.
      submitProof: (stopId, proof) =>
        action(() => submitProofOfDelivery(stopId!, proof), stopId),
      sendTestPing: async () => {
        if (!live || !vm.driverId) return 'Offline demo mode — ping not sent.';
        try {
          const ping = await sendSimulatedPing(vm.driverId, vm.day.routeId);
          return `Ping sent: ${ping.location.latitude.toFixed(4)}, ${ping.location.longitude.toFixed(4)}`;
        } catch (cause) {
          return `Ping failed: ${cause instanceof Error ? cause.message : String(cause)}`;
        }
      },
    };
  }, [vm, live, loading, error, refresh, load]);

  return <DriverDataContext.Provider value={value}>{children}</DriverDataContext.Provider>;
}

export function useDriverData(): DriverData {
  const data = useContext(DriverDataContext);
  if (data === null) {
    throw new Error('useDriverData must be used inside DriverDataProvider.');
  }
  return data;
}
