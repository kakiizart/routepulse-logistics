/**
 * Typed client for the RoutePulse FastAPI backend.
 *
 * Entity payloads are camelCase and match `@routepulse/shared` types 1:1 (the
 * backend's Pydantic schemas mirror them), so those types are reused directly.
 * Shapes that exist only on the API (analytics overview, health) are defined here.
 */
import type {
  Customer,
  Driver,
  KpiSnapshot,
  Route,
  RouteStop,
  Shipment,
  Vehicle,
} from '@routepulse/shared';
import { API_BASE_URL, API_TIMEOUT_MS } from '@/lib/config';

// ---------------------------------------------------------------------------
// API-only response shapes (mirror services/api/app/schemas)
// ---------------------------------------------------------------------------

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  database: string;
  redis: string;
}

export interface FleetSummary {
  driversTotal: number;
  driversByStatus: Record<string, number>;
  vehiclesTotal: number;
  vehiclesActive: number;
}

export interface ShipmentSummary {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  atRisk: number;
}

export interface RouteSummary {
  total: number;
  byStatus: Record<string, number>;
  totalDistanceMi: number;
  stopsTotal: number;
  stopsCompleted: number;
}

export interface AnalyticsOverview {
  generatedAt: string;
  operatingDate: string;
  fleet: FleetSummary;
  shipments: ShipmentSummary;
  routes: RouteSummary;
  kpis: KpiSnapshot;
}

export interface TimeSeriesResponse {
  metric: 'on_time_rate' | 'miles_saved';
  labels: string[];
  values: number[];
  unit: string;
}

// ---- CSV shipment import (mirrors services/api/app/schemas/imports.py) ----

export type ImportRowStatus = 'valid' | 'review' | 'duplicate';

export interface ImportRow {
  rowNumber: number;
  customerName: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  deliveryWindow: string;
  packageWeight: number | null;
  priority: string;
  specialInstructions: string | null;
  status: ImportRowStatus;
  errors: string[];
  warnings: string[];
}

export interface ImportSummary {
  totalRows: number;
  validRows: number;
  reviewRows: number;
  duplicateRows: number;
  highPriorityRows: number;
}

export interface ImportPersistence {
  customersCreated: number;
  shipmentsCreated: number;
  skippedExisting: number;
  message: string | null;
}

export interface ShipmentImportResult {
  summary: ImportSummary;
  rows: ImportRow[];
  persistence: ImportPersistence | null;
}

// ---- Route optimization (mirrors services/api/app/schemas/optimization.py) ----

export interface OptimizationRunRequest {
  objective?: 'minimize_distance' | 'minimize_duration' | 'balance_workload';
  respectTimeWindows?: boolean;
  balanceWorkload?: boolean;
  avoidOverloadedVehicles?: boolean;
  prioritizeHighPriority?: boolean;
  fuelCostPerMile?: number;
  maxRouteDurationHours?: number;
  shipmentIds?: string[];
  vehicleIds?: string[];
}

export interface OptimizedStop {
  stopOrder: number;
  shipmentId: string;
  customerName: string;
  address: string;
  eta: string;
  deliveryWindow: string;
  priority: string;
  riskLevel: 'on_time' | 'tight' | 'at_risk';
  distanceFromPreviousMi: number;
}

export interface OptimizedRoute {
  routeCode: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  truckNumber: string;
  stops: number;
  totalMiles: number;
  efficiencyScore: number;
  durationMinutes: number;
  startTime: string;
  endTime: string;
  stopSequence: OptimizedStop[];
}

export interface OptimizationSolverStatus {
  distanceMatrix: string;
  timeWindowConstraints: string;
  capacityConstraints: string;
  optimizationStatus: string;
  demoCalibration: string;
}

export interface OptimizationRunResult {
  jobId: string;
  status: 'completed' | 'failed';
  solver: string;
  planningDate: string;
  baselineMiles: number;
  optimizedMiles: number;
  milesSaved: number;
  fuelSaved: number;
  timeSavedMinutes: number;
  lateRiskReducedPercent: number;
  unassignedShipmentIds: string[];
  routes: OptimizedRoute[];
  solverStatus: OptimizationSolverStatus;
  errorMessage: string | null;
}

export interface SaveOptimizationResult {
  jobId: string;
  saved: boolean;
  persistedToDatabase: boolean;
  routesCreated: number;
  shipmentsAssigned: number;
  routeCodes: string[];
  message: string;
}

// ---- Live tracking (mirrors services/api/app/schemas/tracking.py) ----

export type TrackingRiskLevel = 'on_time' | 'at_risk' | 'delayed';

export interface FleetDriverStatus {
  driverId: string;
  driverName: string;
  truckNumber: string | null;
  routeId: string | null;
  routeCode: string | null;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  status: string;
  lastUpdated: string;
  completedStops: number;
  totalStops: number;
  riskLevel: TrackingRiskLevel;
}

export interface DriverLocationEvent {
  event: 'driver_location_updated';
  driverId: string;
  driverName: string;
  routeId: string | null;
  routeCode: string | null;
  truckNumber: string | null;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  riskLevel: TrackingRiskLevel;
  recordedAt: string;
}

export type TrackingSocketMessage =
  | { event: 'fleet_snapshot'; fleet: FleetDriverStatus[] }
  | DriverLocationEvent
  | { event: 'heartbeat'; at: string }
  | { event: 'pong' };

/**
 * Browser WebSocket URL for the dispatcher live-tracking stream.
 *
 * Browsers cannot set an Authorization header on a WebSocket, so the API reads
 * the bearer token from `?token=`. Without it, a signed-in dispatcher is
 * rejected (close code 1008) whenever the API runs with AUTH_ENABLED=true.
 */
export function dispatchTrackingWsUrl(token?: string | null): string {
  const base = `${API_BASE_URL.replace(/^http/, 'ws')}/api/v1/ws/dispatch/live-tracking`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

// ---------------------------------------------------------------------------
// Fetch helper
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function authHeaders(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchJson<T>(path: string, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      // Operational data — always render from a fresh read, never the build cache.
      cache: 'no-store',
      headers: { Accept: 'application/json', ...authHeaders(token) },
    });
  } catch (cause) {
    throw new ApiError(`API unreachable at ${API_BASE_URL}${path}: ${String(cause)}`);
  }
  if (!response.ok) {
    throw new ApiError(`GET ${path} failed with ${response.status}`, response.status);
  }
  return (await response.json()) as T;
}

/** POST helper for mutating endpoints (solver runs can take a few seconds). */
async function postJson<T>(path: string, body?: unknown, timeoutMs = 30_000, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...authHeaders(token),
      },
      body: JSON.stringify(body ?? {}),
    });
  } catch (cause) {
    throw new ApiError(`API unreachable at ${API_BASE_URL}${path}: ${String(cause)}`);
  }
  if (!response.ok) {
    let detail = `POST ${path} failed with ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // keep the generic message
    }
    throw new ApiError(detail, response.status);
  }
  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export const getHealth = (token?: string) => fetchJson<HealthResponse>('/health', token);
export const getDrivers = (token?: string) => fetchJson<Driver[]>('/api/v1/drivers', token);
export const getVehicles = (token?: string) => fetchJson<Vehicle[]>('/api/v1/vehicles', token);
export const getShipments = (token?: string) => fetchJson<Shipment[]>('/api/v1/shipments', token);
export const getRoutes = (token?: string) => fetchJson<Route[]>('/api/v1/routes', token);
export const getRoute = (routeId: string, token?: string) =>
  fetchJson<Route>(`/api/v1/routes/${routeId}`, token);
export const getRouteStops = (routeId: string, token?: string) =>
  fetchJson<RouteStop[]>(`/api/v1/routes/${routeId}/stops`, token);
export const getShipmentCustomer = (shipmentId: string, token?: string) =>
  fetchJson<Customer>(`/api/v1/shipments/${shipmentId}/customer`, token);
export const getKpis = (token?: string) => fetchJson<KpiSnapshot>('/api/v1/analytics/kpis', token);
export const getOverview = (token?: string) =>
  fetchJson<AnalyticsOverview>('/api/v1/analytics/overview', token);
export const getTimeSeries = (
  metric: 'on_time_rate' | 'miles_saved',
  weeks = 8,
  token?: string,
) => fetchJson<TimeSeriesResponse>(`/api/v1/analytics/time-series?metric=${metric}&weeks=${weeks}`, token);

/** Latest known fleet positions + route progress (live tracking). */
export const getFleetTracking = (token?: string) =>
  fetchJson<FleetDriverStatus[]>('/api/v1/tracking/fleet', token);

/** Run the OR-Tools solver over the plannable shipments and active fleet. */
export const createOptimizationJob = (body: OptimizationRunRequest = {}, token?: string) =>
  postJson<OptimizationRunResult>('/api/v1/optimization/jobs', body, 30_000, token);

/** Persist a completed run as routes + route stops (idempotent). */
export const saveOptimizationJob = (jobId: string, token?: string) =>
  postJson<SaveOptimizationResult>(`/api/v1/optimization/jobs/${jobId}/save`, undefined, 30_000, token);

/** Upload a CSV manifest for validation. Runs in the browser; 60-second timeout because large
 *  manifests on slow connections can exceed the default 15-second fetch limit. */
export async function uploadShipmentManifest(
  file: File,
  options?: { persist?: boolean; token?: string },
): Promise<ShipmentImportResult> {
  const form = new FormData();
  form.append('file', file);
  const query = options?.persist ? '?persist=true' : '';
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/shipments/import${query}`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(60_000),
      headers: authHeaders(options?.token),
    });
  } catch (cause) {
    throw new ApiError(`API unreachable at ${API_BASE_URL}: ${String(cause)}`);
  }
  if (!response.ok) {
    let detail = `Upload failed with ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      // keep the generic message
    }
    throw new ApiError(detail, response.status);
  }
  return (await response.json()) as ShipmentImportResult;
}
