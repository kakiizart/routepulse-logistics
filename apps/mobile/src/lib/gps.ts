/**
 * Simulated GPS updates (MVP).
 *
 * Real device GPS / background location lands in a later phase. This sends a
 * single plausible ping near downtown Erie, PA so the dispatcher's live map
 * reacts to the driver app — safe to tap repeatedly during demos.
 */
import { postDriverLocation, type DriverLocationResponse } from './api-client';

/** Erie, PA — W 12th St corridor, mid-route on ERP-104. */
const BASE = { lat: 42.1258, lng: -80.0831 };

export async function sendSimulatedPing(
  driverId: string,
  routeId?: string,
  token?: string,
): Promise<DriverLocationResponse> {
  // Small jitter (~±300 m) so consecutive pings visibly move on the map.
  const jitter = () => (Math.random() - 0.5) * 0.006;
  return postDriverLocation(
    driverId,
    {
      routeId,
      lat: +(BASE.lat + jitter()).toFixed(6),
      lng: +(BASE.lng + jitter()).toFixed(6),
      speed: Math.round(18 + Math.random() * 14),
      heading: Math.round(Math.random() * 359),
      recordedAt: new Date().toISOString(),
    },
    token,
  );
}
