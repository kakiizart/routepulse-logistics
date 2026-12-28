/**
 * View models for the static dispatcher UI.
 *
 * Identity (route codes, drivers, vehicles, customers, addresses) comes from
 * `@routepulse/shared`. These are the fallback numbers shown when the API is
 * unreachable, so they mirror what the API serves in fixture mode: the 22
 * sample shipments on 5 routes, and the optimizer's own output for them.
 * Cross-screen consistency rule: every number shown on one screen must agree
 * with the others, so all of it is centralized here.
 */
import {
  SAMPLE_DRIVERS,
  SAMPLE_KPI_SNAPSHOT,
  SAMPLE_ROUTES,
  SAMPLE_VEHICLES,
  type Driver,
  type Route,
  type Vehicle,
} from '@routepulse/shared';
import type { BadgeTone } from '@/components/StatusBadge';

export const kpi = SAMPLE_KPI_SNAPSHOT.values;
export const onTimeRange = SAMPLE_KPI_SNAPSHOT.ranges?.onTimeDeliveryPct ?? '91–94%';

export function driverById(id: string): Driver {
  const d = SAMPLE_DRIVERS.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown driver: ${id}`);
  return d;
}

export function vehicleById(id: string): Vehicle {
  const v = SAMPLE_VEHICLES.find((x) => x.id === id);
  if (!v) throw new Error(`Unknown vehicle: ${id}`);
  return v;
}

export function routeByCode(code: string): Route {
  const r = SAMPLE_ROUTES.find((x) => x.code === code);
  if (!r) throw new Error(`Unknown route: ${code}`);
  return r;
}

export type LiveStatus = 'On Time' | 'At Risk' | 'Delayed' | 'Scheduled';

export const STATUS_TONE: Record<LiveStatus, BadgeTone> = {
  'On Time': 'success',
  'At Risk': 'warning',
  Delayed: 'danger',
  Scheduled: 'neutral',
};

export interface LiveRoute {
  code: string;
  driver: Driver;
  vehicle: Vehicle;
  zone: string;
  stopsDone: number;
  stopsTotal: number;
  /** Optimized route mileage for the day. */
  miles: number;
  efficiencyPct: number;
  status: LiveStatus;
}

function live(
  code: string,
  zone: string,
  stopsDone: number,
  stopsTotal: number,
  miles: number,
  efficiencyPct: number,
  status: LiveStatus,
): LiveRoute {
  const route = routeByCode(code);
  return {
    code,
    driver: driverById(route.driverId),
    vehicle: vehicleById(route.vehicleId),
    zone,
    stopsDone,
    stopsTotal,
    miles,
    efficiencyPct,
    status,
  };
}

/** The four in-progress routes shown across dashboard / tracking / optimization. */
export const LIVE_ROUTES: LiveRoute[] = [
  live('ERP-104', 'Erie North', 2, 5, 8.1, 94, 'On Time'),
  live('ERP-112', 'Downtown', 1, 4, 17.0, 88, 'At Risk'),
  live('ERP-118', 'West Suburbs', 2, 5, 19.0, 91, 'On Time'),
  live('ERP-121', 'South Industrial', 1, 4, 23.8, 84, 'Delayed'),
];

export const SCHEDULED_ROUTE: LiveRoute = live('ERP-127', 'East Lakefront', 0, 4, 13.7, 0, 'Scheduled');

export const progressPct = (r: LiveRoute) => Math.round((r.stopsDone / r.stopsTotal) * 100);

/** Fleet-wide operating day (includes routes beyond the four featured ones). */
export const FLEET_DAY = {
  totalStops: kpi.deliveriesToday, // 22
  stopsCompleted: 6,
  stopsCompletedPct: 27,
  activeDrivers: SAMPLE_DRIVERS.length,
  driversOnRoute: LIVE_ROUTES.length,
  avgDelayMin: 12,
  routesOnTime: LIVE_ROUTES.filter((r) => r.status === 'On Time').length,
  routesAtRisk: LIVE_ROUTES.filter((r) => r.status === 'At Risk').length,
  gpsUpdatePct: 98,
};

/** This morning's optimizer run for the 22 sample shipments (52.7 = 92.0 − 39.3). */
export const OPTIMIZATION = {
  baselineMiles: 92.0,
  optimizedMiles: 39.3,
  milesSaved: kpi.milesSaved, // 52.7
  reductionPct: Math.round(((92.0 - 39.3) / 92.0) * 1000) / 10, // 57.3
  fuelSavedUsd: kpi.fuelCostSavedUsd, // 84.32
  timeSaved: '1h 53m',
  lateRiskReductionPct: kpi.lateRiskReductionPct, // 35 (estimate)
  vehicles: SAMPLE_VEHICLES.length,
  stops: kpi.deliveriesToday,
};
