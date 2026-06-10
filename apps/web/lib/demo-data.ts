/**
 * View models for the static dispatcher UI.
 *
 * Identity (route codes, drivers, vehicles, customers, addresses) comes from
 * `@routepulse/shared`. Day-of operational numbers (stop counts, live progress,
 * mileage) follow the locked Stitch reference screens (`docs/ui-reference.md`),
 * which model a fleet-wide 124-stop operating day — a superset of the 22
 * sample shipments seeded in the shared package (see docs/sample-data.md).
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
  live('ERP-104', 'Erie North', 12, 18, 40.2, 94, 'On Time'),
  live('ERP-112', 'Downtown', 15, 24, 56.1, 88, 'At Risk'),
  live('ERP-118', 'West Suburbs', 8, 12, 22.8, 91, 'On Time'),
  live('ERP-121', 'South Industrial', 19, 22, 51.7, 84, 'Delayed'),
];

export const SCHEDULED_ROUTE: LiveRoute = live('ERP-127', 'East Lakefront', 0, 16, 24.0, 0, 'Scheduled');

export const progressPct = (r: LiveRoute) => Math.round((r.stopsDone / r.stopsTotal) * 100);

/** Fleet-wide operating day (includes routes beyond the four featured ones). */
export const FLEET_DAY = {
  totalStops: kpi.deliveriesToday, // 124
  stopsCompleted: 67,
  stopsCompletedPct: 54,
  activeDrivers: SAMPLE_DRIVERS.length,
  driversOnRoute: LIVE_ROUTES.length,
  avgDelayMin: 12,
  routesOnTime: LIVE_ROUTES.filter((r) => r.status === 'On Time').length,
  routesAtRisk: LIVE_ROUTES.filter((r) => r.status === 'At Risk').length,
  gpsUpdatePct: 98,
};

/** Optimization run summary (42.8 = 238.4 − 195.6; reduction ≈ 18.0%). */
export const OPTIMIZATION = {
  baselineMiles: 238.4,
  optimizedMiles: 195.6,
  milesSaved: kpi.milesSaved, // 42.8
  reductionPct: Math.round(((238.4 - 195.6) / 238.4) * 1000) / 10, // 17.9
  fuelSavedUsd: kpi.fuelCostSavedUsd, // 68.40
  timeSaved: '1h 34m',
  lateRiskReductionPct: kpi.lateRiskReductionPct, // 22
  estimatedDailySavingsUsd: 482.5, // fuel + driver time, fleet-wide
  vehicles: SAMPLE_VEHICLES.length,
  stops: kpi.deliveriesToday,
};
