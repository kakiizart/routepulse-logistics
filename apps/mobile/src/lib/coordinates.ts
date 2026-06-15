/**
 * Typed coordinate layer for the driver map.
 *
 * One place to parse/validate coordinates, order route points, compute a fit
 * region, and build a maps deep-link — so screens and map components never hand-
 * roll lat/lng logic. Pure (no react-native-maps import) so it is safe to load
 * on web too. Payloads may arrive as {latitude,longitude}, {lat,lng}, or numeric
 * strings; everything funnels through `readCoordinate`.
 */
import { Platform } from 'react-native';
import { FLEET_HQ, type LatLng } from '@routepulse/shared';

export type { LatLng };

/** react-native-maps `Region` shape, re-declared so this stays import-free. */
export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export type StopMarkerState = 'done' | 'next' | 'pending' | 'risk' | 'failed';

/** One delivery stop as the map needs it: a valid coordinate + callout fields. */
export interface RouteMapStop {
  sequence: number;
  coordinate: LatLng;
  state: StopMarkerState;
  customerName: string;
  address: string;
  window: string;
  eta: string;
  priorityLabel: string;
  statusLabel: string;
}

/** Everything the Driver Route Map renders, from API data or the demo day. */
export interface RouteMapData {
  routeCode: string;
  driverName: string;
  truckNumber: string;
  depot: LatLng;
  stops: RouteMapStop[];
}

/** Depot — RoutePulse Erie Distribution Center (shared `FLEET_HQ`). */
export const DEPOT_COORDINATE: LatLng = {
  latitude: FLEET_HQ.latitude,
  longitude: FLEET_HQ.longitude,
};

/** Downtown-Erie fallback when no live/seeded driver location exists yet. */
export const ERIE_DEMO_COORDINATE: LatLng = { latitude: 42.1292, longitude: -80.0851 };

/** Region centered on Erie, used before any markers resolve. */
export const ERIE_REGION: MapRegion = {
  latitude: 42.1292,
  longitude: -80.0851,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};

interface CoordinateLike {
  latitude?: unknown;
  longitude?: unknown;
  lat?: unknown;
  lng?: unknown;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Normalize any coordinate-shaped value to a `LatLng`, or `null` if it is
 * missing/out of range. `(0, 0)` is treated as missing — all RoutePulse data is
 * in Erie, so a literal null-island point is a dropped value, not a location.
 */
export function readCoordinate(value: unknown): LatLng | null {
  if (value === null || typeof value !== 'object') return null;
  const v = value as CoordinateLike;
  const latitude = toFiniteNumber(v.latitude ?? v.lat);
  const longitude = toFiniteNumber(v.longitude ?? v.lng);
  if (latitude === null || longitude === null) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude };
}

export function isValidCoordinate(value: unknown): value is LatLng {
  return readCoordinate(value) !== null;
}

/** Coordinate of an API stop (its `location`) or any lat/lng-shaped object. */
export function getStopCoordinate(stop: unknown): LatLng | null {
  if (stop !== null && typeof stop === 'object' && 'location' in stop) {
    const fromLocation = readCoordinate((stop as { location: unknown }).location);
    if (fromLocation !== null) return fromLocation;
  }
  return readCoordinate(stop);
}

/** Coordinate of a driver-location payload (`{ location }`) or lat/lng object. */
export function getDriverCoordinate(value: unknown): LatLng | null {
  if (value !== null && typeof value === 'object' && 'location' in value) {
    const fromLocation = readCoordinate((value as { location: unknown }).location);
    if (fromLocation !== null) return fromLocation;
  }
  return readCoordinate(value);
}

/** Depot → ordered stops (→ depot again when `returnToDepot`). */
export function buildOrderedRouteCoordinates(
  depot: LatLng | null,
  orderedStops: readonly { coordinate: LatLng }[],
  opts: { returnToDepot?: boolean } = {},
): LatLng[] {
  const points: LatLng[] = [];
  if (depot) points.push(depot);
  for (const stop of orderedStops) points.push(stop.coordinate);
  if (opts.returnToDepot && depot && points.length > 1) points.push(depot);
  return points;
}

/**
 * Split the route line at the last delivered stop, so the completed leg can be
 * drawn green and the remaining leg navy. The legs share the split point, so
 * there is no visual gap.
 */
export function splitRouteByProgress(
  depot: LatLng | null,
  orderedStops: readonly { coordinate: LatLng; state: StopMarkerState }[],
): { completed: LatLng[]; remaining: LatLng[] } {
  const all = buildOrderedRouteCoordinates(depot, orderedStops);
  let lastDone = -1;
  orderedStops.forEach((stop, index) => {
    if (stop.state === 'done') lastDone = index;
  });
  if (lastDone < 0) return { completed: [], remaining: all };
  const splitIndex = lastDone + (depot ? 1 : 0);
  return { completed: all.slice(0, splitIndex + 1), remaining: all.slice(splitIndex) };
}

/** Bounding region for a set of points, padded so markers are not on the edge. */
export function calculateMapRegion(points: readonly LatLng[], paddingFactor = 1.5): MapRegion {
  const first = points[0];
  if (!first) return ERIE_REGION;
  let minLat = first.latitude;
  let maxLat = first.latitude;
  let minLng = first.longitude;
  let maxLng = first.longitude;
  for (const point of points) {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  }
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * paddingFactor, 0.02),
    longitudeDelta: Math.max((maxLng - minLng) * paddingFactor, 0.02),
  };
}

/**
 * Maps deep-link for driving directions to a destination. iOS → Apple Maps,
 * Android (and anything else) → the universal Google Maps directions URL, which
 * opens the Google Maps app or the browser. No turn-by-turn auto-start.
 *
 * The destination coordinate is authoritative on every platform. The Apple Maps
 * link carries only `daddr=<lat>,<lng>` and intentionally omits a `q=` search
 * term: Apple Maps treats `q` as a place query and can resolve it to a different
 * location than the exact stop (e.g. a "Bayfront Medical Supply" search lands on
 * Presque Isle Bay instead of 235 W Bayfront Pkwy). Google Maps' coordinate
 * `destination=<lat>,<lng>` is likewise not overridable by a name.
 */
export function buildNavigationUrl(dest: LatLng, platform: string = Platform.OS): string {
  const coords = `${dest.latitude},${dest.longitude}`;
  if (platform === 'ios') {
    return `http://maps.apple.com/?daddr=${coords}&dirflg=d`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${coords}&travelmode=driving`;
}
