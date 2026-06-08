/**
 * Placeholder domain types. The real schema lands in Phase 1 alongside the Postgres migrations
 * and is regenerated from there. Keep these intentionally minimal.
 */

export type ISODateString = string;
export type UUID = string;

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

export type DriverStatus = 'off_duty' | 'available' | 'on_route' | 'on_break';

export interface Driver {
  id: UUID;
  name: string;
  status: DriverStatus;
  vehicleId?: UUID;
}

export interface Vehicle {
  id: UUID;
  label: string;
  capacityParcels: number;
}

export type ShipmentStatus =
  | 'pending'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'failed';

export interface Shipment {
  id: UUID;
  status: ShipmentStatus;
  address: Address;
  location: LatLng;
  windowStart?: ISODateString;
  windowEnd?: ISODateString;
}

export interface RouteStop {
  shipmentId: UUID;
  sequence: number;
  etaIso?: ISODateString;
}

export interface Route {
  id: UUID;
  driverId: UUID;
  vehicleId: UUID;
  date: ISODateString;
  stops: RouteStop[];
}
