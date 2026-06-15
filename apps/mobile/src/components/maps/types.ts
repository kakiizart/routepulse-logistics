/**
 * Shared prop/handle types for the map components. The `.native` and `.web`
 * implementations both conform to these, so screens import the components by a
 * bare specifier and never branch on platform.
 */
import type { DriverLocationResponse } from '../../lib/api-client';
import type { LatLng, RouteMapData } from '../../lib/coordinates';

export type MapType = 'standard' | 'satellite';

export interface DriverRouteMapProps {
  data: RouteMapData;
  /** Resolved driver coordinate (live ping, or the Erie demo fallback). */
  driverCoordinate: LatLng;
  /** Raw latest location for the driver callout (speed, last updated); null offline. */
  driverLocation: DriverLocationResponse | null;
  /** True when `driverCoordinate` is the demo fallback, not a real ping. */
  usingDemoLocation: boolean;
  routeVisible: boolean;
  mapType: MapType;
}

/** Imperative camera controls the screen drives from MapControls. */
export interface DriverRouteMapHandle {
  recenterOnDriver: () => void;
  fitRoute: () => void;
}

export interface StopMapPreviewProps {
  /** Destination (customer) coordinate, or null when unavailable. */
  destination: LatLng | null;
  /** Latest driver coordinate, or null. */
  driver: LatLng | null;
  destinationLabel: string;
  onOpenNavigation: () => void;
}
