/**
 * Driver-day data provider: loads the route from the API, falls back to the
 * bundled demo day when the backend is unreachable, and exposes the stop
 * actions (arrive / deliver / fail / delay / proof-of-delivery) plus a
 * simulated GPS ping for demos.
 *
 * Auth integration:
 *  - Reads the Supabase JWT from AuthContext and forwards it to every API call.
 *  - When a resolved `driverId` is available from the auth principal, uses it
 *    directly instead of the demo-name lookup.
 *  - Auto-signs out on HTTP 401 (expired / revoked token).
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
import {
  DEMO_MAP_DATA,
  MOCK_DRIVER_DAY,
  selectStopFromDay,
  type DriverDayVm,
  type StopDetailVm,
} from '../data';
import {
  ApiError,
  getDriverRouteToday,
  getDrivers,
  markStopArrived,
  markStopFailed,
  reportStopDelay,
  submitProofOfDelivery,
  type DriverRouteToday,
  type ProofOfDeliveryRequest,
} from './api-client';
import { useAuth } from './auth';
import { DEMO_DRIVER_NAME } from './config';
import type { RouteMapData } from './coordinates';
import { sendSimulatedPing } from './gps';
import { toDriverDayVm, toRouteMapData } from './live-data';

export interface DriverData {
  vm: DriverDayVm;
  /** Route-map model (depot + ordered stops); demo data in offline mode. */
  mapData: RouteMapData;
  /**
   * The stop Stop Details renders — the explicitly selected stop, or the
   * current next stop when nothing has been selected. Always one of `vm.stops`.
   */
  selectedStop: StopDetailVm | null;
  /** Select a stop by sequence; call before navigating to Stop Details. */
  selectStop: (seq: number) => void;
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
  const { accessToken, driverId: authDriverId, signOut } = useAuth();

  const [vm, setVm] = useState<DriverDayVm>(MOCK_DRIVER_DAY);
  const [today, setToday] = useState<DriverRouteToday | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Sequence of the stop the driver explicitly opened; null = follow next stop.
  const [selectedStopSeq, setSelectedStopSeq] = useState<number | null>(null);
  // The backend driver id (fixture slug, seeded UUID, or auth principal id).
  const driverIdRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    const token = accessToken ?? undefined;
    try {
      if (driverIdRef.current === null) {
        if (authDriverId) {
          // Prefer the driver id resolved from the authenticated principal.
          driverIdRef.current = authDriverId;
        } else {
          // Dev bypass / fixture mode: resolve by demo driver name.
          const drivers = await getDrivers(token);
          const me = drivers.find((d) => d.fullName === DEMO_DRIVER_NAME) ?? drivers[0];
          if (!me) throw new Error('No drivers returned by the API.');
          driverIdRef.current = me.id;
        }
      }
      const route = await getDriverRouteToday(driverIdRef.current, token);
      setVm(toDriverDayVm(route));
      setToday(route);
      setLive(true);
      setError(null);
    } catch (cause) {
      // Expired / revoked token → sign out so the login screen is shown.
      if (cause instanceof ApiError && cause.status === 401) {
        void signOut();
        return;
      }
      driverIdRef.current = null;
      setVm(MOCK_DRIVER_DAY);
      setToday(null);
      setLive(false);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, [accessToken, authDriverId, signOut]);

  // Reset the cached driver id whenever the auth token changes (re-login).
  useEffect(() => {
    driverIdRef.current = null;
  }, [accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  const mapData = useMemo<RouteMapData>(
    () => (today ? toRouteMapData(today) : DEMO_MAP_DATA),
    [today],
  );

  const selectStop = useCallback((seq: number) => setSelectedStopSeq(seq), []);

  const selectedStop = useMemo(
    () => selectStopFromDay(vm, selectedStopSeq),
    [vm, selectedStopSeq],
  );

  const value = useMemo<DriverData>(() => {
    const token = accessToken ?? undefined;

    const action = async (run: () => Promise<unknown>, stopId?: string) => {
      if (!live || !stopId) return true; // offline demo: keep the flow moving
      try {
        await run();
        await load();
        return true;
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 401) {
          void signOut();
        }
        return false;
      }
    };

    return {
      vm,
      mapData,
      selectedStop,
      selectStop,
      live,
      loading,
      error,
      refresh,
      arrive: (stopId) => action(() => markStopArrived(stopId!, token), stopId),
      fail: (stopId) => action(() => markStopFailed(stopId!, token), stopId),
      delay: (stopId, reason, delayMinutes) =>
        action(() => reportStopDelay(stopId!, reason, delayMinutes, token), stopId),
      submitProof: (stopId, proof) =>
        action(() => submitProofOfDelivery(stopId!, proof, token), stopId),
      sendTestPing: async () => {
        if (!live || !vm.driverId) return 'Offline demo mode — ping not sent.';
        try {
          const ping = await sendSimulatedPing(vm.driverId, vm.day.routeId, token);
          return `Ping sent: ${ping.location.latitude.toFixed(4)}, ${ping.location.longitude.toFixed(4)}`;
        } catch (cause) {
          return `Ping failed: ${cause instanceof Error ? cause.message : String(cause)}`;
        }
      },
    };
  }, [vm, mapData, selectedStop, selectStop, live, loading, error, refresh, load, accessToken, signOut]);

  return <DriverDataContext.Provider value={value}>{children}</DriverDataContext.Provider>;
}

export function useDriverData(): DriverData {
  const data = useContext(DriverDataContext);
  if (data === null) {
    throw new Error('useDriverData must be used inside DriverDataProvider.');
  }
  return data;
}
