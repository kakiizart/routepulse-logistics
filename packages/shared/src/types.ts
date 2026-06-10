/**
 * RoutePulse domain types — single source of truth for web + mobile.
 * Mirrored 1:1 by the Postgres schema in `supabase/migrations/` (Phase 1).
 */

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/** Stable identifier. Production uses Postgres `uuid`; demo data uses readable slugs. */
export type UUID = string;

/** ISO-8601 timestamp with timezone offset, e.g. `2026-06-08T09:15:00-04:00`. */
export type ISODateString = string;

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

// ---------------------------------------------------------------------------
// Enums (declared as const-tuples so they can be iterated at runtime)
// ---------------------------------------------------------------------------

export const USER_ROLES = ['admin', 'dispatcher', 'driver'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const DRIVER_STATUSES = ['off_duty', 'available', 'on_route', 'on_break'] as const;
export type DriverStatus = (typeof DRIVER_STATUSES)[number];

export const VEHICLE_TYPES = ['cargo_van', 'box_truck', 'sprinter_van', 'pickup'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const ROUTE_STATUSES = [
  'draft',
  'optimized',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
] as const;
export type RouteStatus = (typeof ROUTE_STATUSES)[number];

export const SHIPMENT_STATUSES = [
  'pending',
  'assigned',
  'in_transit',
  'delivered',
  'failed',
  'cancelled',
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const DELIVERY_PRIORITIES = ['standard', 'priority', 'express', 'critical'] as const;
export type DeliveryPriority = (typeof DELIVERY_PRIORITIES)[number];

export const DELIVERY_RISK_LEVELS = ['low', 'moderate', 'elevated', 'high'] as const;
export type DeliveryRiskLevel = (typeof DELIVERY_RISK_LEVELS)[number];

export const OPTIMIZATION_JOB_STATUSES = ['queued', 'running', 'succeeded', 'failed'] as const;
export type OptimizationJobStatus = (typeof OPTIMIZATION_JOB_STATUSES)[number];

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

export interface User {
  id: UUID;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface Driver {
  id: UUID;
  fullName: string;
  email: string;
  phone: string;
  status: DriverStatus;
  /** Vehicle currently assigned for the active shift, if any. */
  vehicleId?: UUID;
  hiredOn: ISODateString;
  /** Rolling 30-day on-time delivery rate (0–100). */
  onTimeRatePct: number;
  /** Rolling 30-day average stops completed per active hour. */
  avgStopsPerHour: number;
}

export interface Vehicle {
  id: UUID;
  /** Human label shown in the UI, e.g. "Truck 04". */
  label: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  capacityParcels: number;
  capacityWeightLb: number;
  fuelEconomyMpg: number;
  active: boolean;
}

export interface Customer {
  id: UUID;
  name: string;
  address: Address;
  location: LatLng;
  /** Receiving contact shown to drivers, e.g. "Sarah Mitchell". */
  contactName?: string;
  contactPhone: string;
  contactEmail?: string;
  /** Optional dock/back-door instructions surfaced on the driver app. */
  deliveryInstructions?: string;
}

export interface Shipment {
  id: UUID;
  /** Customer-facing tracking number, e.g. "RPL-2026-0001". */
  trackingNumber: string;
  customerId: UUID;
  status: ShipmentStatus;
  priority: DeliveryPriority;
  riskLevel: DeliveryRiskLevel;
  parcels: number;
  weightLb: number;
  /** Estimated service (unload + signoff) time at the stop. */
  serviceTimeMinutes: number;
  /** Earliest acceptable arrival at the customer. */
  windowStart: ISODateString;
  /** Latest acceptable arrival at the customer. */
  windowEnd: ISODateString;
  /** Optional dispatcher notes shown to driver. */
  deliveryNotes?: string;
}

export interface RouteStop {
  shipmentId: UUID;
  /** 1-based sequence within the parent route. */
  sequence: number;
  etaIso: ISODateString;
  /** Recorded when the driver arrives. */
  arrivedAtIso?: ISODateString;
  /** Recorded when proof-of-delivery is captured. */
  completedAtIso?: ISODateString;
  distanceFromPreviousMi: number;
}

export interface Route {
  id: UUID;
  /** Dispatcher-visible code, e.g. "ERP-104". */
  code: string;
  date: ISODateString;
  driverId: UUID;
  vehicleId: UUID;
  status: RouteStatus;
  stops: RouteStop[];
  totalDistanceMi: number;
  estimatedDurationMinutes: number;
  /** Planned shift start (driver leaves the depot). */
  startTimeIso: ISODateString;
  /** Planned shift end (driver back at depot). */
  endTimeIso: ISODateString;
}

/** A single GPS sample from a driver's phone. Hot path lives in Redis; cold in `gps_pings`. */
export interface DriverLocation {
  driverId: UUID;
  location: LatLng;
  /** Compass heading 0–359°. */
  headingDeg: number;
  speedMph: number;
  recordedAt: ISODateString;
  batteryPct?: number;
}

export interface OptimizationJobResult {
  routeIds: UUID[];
  totalMilesSaved: number;
  fuelCostSavedUsd: number;
  runtimeMs: number;
}

export interface OptimizationJob {
  id: UUID;
  status: OptimizationJobStatus;
  requestedBy: UUID;
  requestedAt: ISODateString;
  startedAt?: ISODateString;
  completedAt?: ISODateString;
  shipmentIds: UUID[];
  vehicleIds: UUID[];
  /** Populated when `status === 'succeeded'`. */
  result?: OptimizationJobResult;
  /** Populated when `status === 'failed'`. */
  errorMessage?: string;
}
