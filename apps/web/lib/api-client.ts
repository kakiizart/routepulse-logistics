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

async function fetchJson<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      // Operational data — always render from a fresh read, never the build cache.
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } catch (cause) {
    throw new ApiError(`API unreachable at ${API_BASE_URL}${path}: ${String(cause)}`);
  }
  if (!response.ok) {
    throw new ApiError(`GET ${path} failed with ${response.status}`, response.status);
  }
  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export const getHealth = () => fetchJson<HealthResponse>('/health');
export const getDrivers = () => fetchJson<Driver[]>('/api/v1/drivers');
export const getVehicles = () => fetchJson<Vehicle[]>('/api/v1/vehicles');
export const getShipments = () => fetchJson<Shipment[]>('/api/v1/shipments');
export const getRoutes = () => fetchJson<Route[]>('/api/v1/routes');
export const getRoute = (routeId: string) => fetchJson<Route>(`/api/v1/routes/${routeId}`);
export const getRouteStops = (routeId: string) =>
  fetchJson<RouteStop[]>(`/api/v1/routes/${routeId}/stops`);
export const getShipmentCustomer = (shipmentId: string) =>
  fetchJson<Customer>(`/api/v1/shipments/${shipmentId}/customer`);
export const getKpis = () => fetchJson<KpiSnapshot>('/api/v1/analytics/kpis');
export const getOverview = () => fetchJson<AnalyticsOverview>('/api/v1/analytics/overview');

/** Upload a CSV manifest for validation. Runs in the browser; uploads get a longer timeout. */
export async function uploadShipmentManifest(
  file: File,
  options?: { persist?: boolean },
): Promise<ShipmentImportResult> {
  const form = new FormData();
  form.append('file', file);
  const query = options?.persist ? '?persist=true' : '';
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/shipments/import${query}`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(15_000),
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
