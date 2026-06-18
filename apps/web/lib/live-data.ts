/**
 * Server-side page loaders: fetch from the FastAPI backend and assemble the
 * view models the dispatcher screens render. Every loader falls back to the
 * bundled demo data (`lib/demo-data.ts`) when the API is unavailable, so the
 * UI always renders; `live: false` signals the fallback to the page.
 *
 * Live identity + progress (drivers, vehicles, routes, stop counts, KPIs) come
 * from the API. Day-of presentation extras the API does not expose yet (zones,
 * risk statuses, efficiency scores, load factors) stay in code-side maps keyed
 * by route code / truck label so screens keep the locked visual reference.
 */
import {
  SAMPLE_CUSTOMERS,
  SAMPLE_DRIVERS,
  SAMPLE_KPI_SNAPSHOT,
  SAMPLE_SHIPMENTS,
  SAMPLE_VEHICLES,
  type Driver,
  type KpiSnapshot,
  type Route,
  type Shipment,
  type Vehicle,
} from '@routepulse/shared';
import {
  getDrivers,
  getKpis,
  getOverview,
  getRoutes,
  getShipmentCustomer,
  getShipments,
  getVehicles,
  type AnalyticsOverview,
} from '@/lib/api-client';
import { LIVE_ROUTES, SCHEDULED_ROUTE, type LiveRoute, type LiveStatus } from '@/lib/demo-data';

// ---------------------------------------------------------------------------
// Presentation extras not exposed by the API yet (keyed by route code)
// ---------------------------------------------------------------------------

const ROUTE_PRESENTATION: Record<string, { zone: string; efficiencyPct: number; status: LiveStatus }> = {
  'ERP-104': { zone: 'Erie North', efficiencyPct: 94, status: 'On Time' },
  'ERP-112': { zone: 'Downtown', efficiencyPct: 88, status: 'At Risk' },
  'ERP-118': { zone: 'West Suburbs', efficiencyPct: 91, status: 'On Time' },
  'ERP-121': { zone: 'South Industrial', efficiencyPct: 84, status: 'Delayed' },
  'ERP-127': { zone: 'East Lakefront', efficiencyPct: 0, status: 'Scheduled' },
};

const SCHEDULED_STATUSES: ReadonlySet<Route['status']> = new Set(['draft', 'optimized', 'assigned']);

function toLiveRoute(
  route: Route,
  driversById: ReadonlyMap<string, Driver>,
  vehiclesById: ReadonlyMap<string, Vehicle>,
): LiveRoute | null {
  const driver = driversById.get(route.driverId);
  const vehicle = vehiclesById.get(route.vehicleId);
  if (!driver || !vehicle) return null;

  const scheduled = SCHEDULED_STATUSES.has(route.status);
  const presentation = ROUTE_PRESENTATION[route.code];
  return {
    code: route.code,
    driver,
    vehicle,
    zone: presentation?.zone ?? 'Erie',
    stopsDone: route.stops.filter((s) => s.completedAtIso != null).length,
    stopsTotal: route.stops.length,
    miles: route.totalDistanceMi,
    efficiencyPct: scheduled ? 0 : (presentation?.efficiencyPct ?? 90),
    status: scheduled ? 'Scheduled' : (presentation?.status ?? 'On Time'),
  };
}

// ---------------------------------------------------------------------------
// Fleet data — dashboard, live tracking, analytics, optimization
// ---------------------------------------------------------------------------

export interface FleetData {
  /** Routes currently in progress. */
  liveRoutes: LiveRoute[];
  /** Routes assigned/optimized but not started. */
  scheduledRoutes: LiveRoute[];
  drivers: Driver[];
  vehicles: Vehicle[];
  kpis: KpiSnapshot;
  /** Null when serving fallback data (the demo equivalents live in FLEET_DAY). */
  overview: AnalyticsOverview | null;
  /** True when served by the API, false when bundled demo data is shown. */
  live: boolean;
}

export async function loadFleetData(token?: string): Promise<FleetData> {
  try {
    const [drivers, vehicles, routes, kpis, overview] = await Promise.all([
      getDrivers(token),
      getVehicles(token),
      getRoutes(token),
      getKpis(token),
      getOverview(token),
    ]);
    const driversById = new Map(drivers.map((d) => [d.id, d]));
    const vehiclesById = new Map(vehicles.map((v) => [v.id, v]));
    const fleet = routes
      .map((r) => toLiveRoute(r, driversById, vehiclesById))
      .filter((r): r is LiveRoute => r !== null);
    return {
      liveRoutes: fleet.filter((r) => r.status !== 'Scheduled'),
      scheduledRoutes: fleet.filter((r) => r.status === 'Scheduled'),
      drivers,
      vehicles,
      kpis,
      overview,
      live: true,
    };
  } catch {
    return {
      liveRoutes: LIVE_ROUTES,
      scheduledRoutes: [SCHEDULED_ROUTE],
      drivers: SAMPLE_DRIVERS,
      vehicles: SAMPLE_VEHICLES,
      kpis: SAMPLE_KPI_SNAPSHOT,
      overview: null,
      live: false,
    };
  }
}

// ---------------------------------------------------------------------------
// Shipment import preview
// ---------------------------------------------------------------------------

export interface ImportPreviewRow {
  shipment: Shipment;
  customerName: string;
  address: string;
}

export interface ImportData {
  rows: ImportPreviewRow[];
  totalStops: number;
  live: boolean;
}

/** Fallback preview rows (stable picks from the bundled sample data). */
const FALLBACK_PREVIEW_IDS = [
  'shp-2026-0001', // Bayfront Medical Supply
  'shp-2026-0006', // Erie Dental Group
  'shp-2026-0011', // Lakeview Clinic
  'shp-2026-0002', // Harbor Logistics
  'shp-2026-0019', // Northcoast Restaurant Supply
];

const PREVIEW_COUNT = 5;

export async function loadImportData(token?: string): Promise<ImportData> {
  try {
    const shipments = await getShipments(token);
    const preview = shipments.slice(0, PREVIEW_COUNT);
    const customers = await Promise.all(preview.map((s) => getShipmentCustomer(s.id, token)));
    return {
      rows: preview.map((shipment, i) => {
        const c = customers[i]!;
        return {
          shipment,
          customerName: c.name,
          address: `${c.address.line1}, ${c.address.city}, ${c.address.state} ${c.address.postalCode}`,
        };
      }),
      totalStops: shipments.length,
      live: true,
    };
  } catch {
    const rows = FALLBACK_PREVIEW_IDS.flatMap((id) => {
      const shipment = SAMPLE_SHIPMENTS.find((s) => s.id === id);
      const customer = shipment && SAMPLE_CUSTOMERS.find((c) => c.id === shipment.customerId);
      if (!shipment || !customer) return [];
      return [
        {
          shipment,
          customerName: customer.name,
          address: `${customer.address.line1}, ${customer.address.city}, ${customer.address.state} ${customer.address.postalCode}`,
        },
      ];
    });
    return { rows, totalStops: 124, live: false };
  }
}
