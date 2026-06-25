/**
 * Typed client for the RoutePulse FastAPI backend (driver-app slice).
 *
 * Payloads are camelCase and mirror `services/api/app/schemas/driver_route.py`
 * and `tracking.py`. Mirrors the web app's `apps/web/lib/api-client.ts` style,
 * with one React Native difference: Hermes has no `AbortSignal.timeout`, so
 * timeouts use a manual AbortController.
 *
 * Every endpoint accepts an optional `token` parameter. When provided it is
 * forwarded as `Authorization: Bearer <token>` so the FastAPI backend can
 * verify the caller's identity and apply org-scoped RLS.
 *
 * ApiError with status 401 means the token has expired or been revoked;
 * callers (driver-data) should sign the user out when they see it.
 */
import type { DeliveryPriority, Driver, RouteStatus, Shipment, Vehicle } from '@routepulse/shared';
import { API_BASE_URL, API_TIMEOUT_MS } from './config';

// ---------------------------------------------------------------------------
// Response shapes (mirror services/api/app/schemas/driver_route.py)
// ---------------------------------------------------------------------------

export type DriverStopStatus = 'pending' | 'arrived' | 'delivered' | 'failed';

export interface DriverStopDetail {
  shipmentId: string;
  sequence: number;
  status: DriverStopStatus;
  etaIso: string;
  arrivedAtIso: string | null;
  completedAtIso: string | null;
  distanceFromPreviousMi: number;
  atRisk: boolean;
  riskReason: string | null;
  customerName: string;
  address: string;
  location: { latitude: number; longitude: number };
  contactName: string | null;
  contactPhone: string;
  windowStartIso: string;
  windowEndIso: string;
  priority: DeliveryPriority;
  parcels: number;
  weightLb: number;
  specialInstructions: string | null;
  deliveryNotes: string | null;
}

export interface DriverRouteToday {
  driverId: string;
  driverName: string;
  truckNumber: string | null;
  routeId: string;
  routeCode: string;
  routeStatus: RouteStatus;
  date: string;
  totalDistanceMi: number;
  remainingDistanceMi: number;
  estimatedDurationMinutes: number;
  startTimeIso: string;
  endTimeIso: string;
  stopsTotal: number;
  stopsCompleted: number;
  nextStopSequence: number | null;
  stops: DriverStopDetail[];
}

export interface StopActionResult {
  shipmentId: string;
  routeId: string;
  sequence: number;
  status: DriverStopStatus;
  arrivedAtIso: string | null;
  completedAtIso: string | null;
  atRisk: boolean;
  riskReason: string | null;
}

export interface ProofOfDeliveryRequest {
  photoUrl?: string;
  signatureName?: string;
  checklist?: string[];
  notes?: string;
}

export interface LocationUpdateRequest {
  routeId?: string;
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  recordedAt?: string;
}

export interface DriverLocationResponse {
  driverId: string;
  routeId: string | null;
  location: { latitude: number; longitude: number };
  headingDeg: number;
  speedMph: number;
  recordedAt: string;
}

// ---------------------------------------------------------------------------
// Fetch helpers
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

async function request<T>(
  path: string,
  init: { method?: string; body?: unknown; token?: string } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: init.method ?? 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    });
  } catch (cause) {
    throw new ApiError(`API unreachable at ${API_BASE_URL}${path}: ${String(cause)}`);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = `${init.method ?? 'GET'} ${path} failed with ${response.status}`;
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

export const getDrivers = (token?: string) =>
  request<Driver[]>('/api/v1/drivers', { token });

export const getDriverRouteToday = (driverId: string, token?: string) =>
  request<DriverRouteToday>(`/api/v1/routes/driver/${driverId}/today`, { token });

/** `stopId` is the stop's shipment id (see docs/api.md). */
export const markStopArrived = (stopId: string, token?: string) =>
  request<StopActionResult>(`/api/v1/stops/${stopId}/arrived`, { method: 'PATCH', token });

export const markStopDelivered = (stopId: string, token?: string) =>
  request<StopActionResult>(`/api/v1/stops/${stopId}/delivered`, { method: 'PATCH', token });

export const markStopFailed = (stopId: string, token?: string) =>
  request<StopActionResult>(`/api/v1/stops/${stopId}/failed`, { method: 'PATCH', token });

export const reportStopDelay = (
  stopId: string,
  reason?: string,
  delayMinutes?: number,
  token?: string,
) =>
  request<StopActionResult>(`/api/v1/stops/${stopId}/delay`, {
    method: 'PATCH',
    body: { reason, delayMinutes: delayMinutes ?? 0 },
    token,
  });

export const submitProofOfDelivery = (
  stopId: string,
  proof: ProofOfDeliveryRequest,
  token?: string,
) =>
  request<StopActionResult>(`/api/v1/stops/${stopId}/proof-of-delivery`, {
    method: 'POST',
    body: proof,
    token,
  });

export const postDriverLocation = (
  driverId: string,
  update: LocationUpdateRequest,
  token?: string,
) =>
  request<DriverLocationResponse>(`/api/v1/drivers/${driverId}/location`, {
    method: 'POST',
    body: update,
    token,
  });

/**
 * Latest known location for a driver (Redis-cached hot path). Throws `ApiError`
 * with status 404 when the driver has not pinged yet — callers fall back to a
 * demo coordinate.
 */
export const getDriverLocation = (driverId: string, token?: string) =>
  request<DriverLocationResponse>(`/api/v1/tracking/drivers/${driverId}`, { token });

export const getShipments = (token?: string) =>
  request<Shipment[]>('/api/v1/shipments', { token });

export const getVehicles = (token?: string) =>
  request<Vehicle[]>('/api/v1/vehicles', { token });
