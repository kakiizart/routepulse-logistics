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
