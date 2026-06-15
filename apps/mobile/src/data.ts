/**
 * View models for the static driver UI.
 *
 * Identity (driver, vehicle, route code, customers, addresses, contacts) comes
 * from `@routepulse/shared`. Day-of operational numbers (18-stop route, live
 * progress, ETAs) follow the locked Stitch reference screens
 * (`docs/ui-reference.md`), which model a fleet-wide 124-stop operating day —
 * a superset of the seeded sample shipments (see docs/sample-data.md). The web
 * dispatcher app uses the same numbers (ERP-104 = 12/18 dispatch view; this app
 * shows the morning state 6/18).
 */
import {
  SAMPLE_CUSTOMERS,
  SAMPLE_DRIVERS,
  SAMPLE_ROUTES,
  SAMPLE_VEHICLES,
  type Customer,
} from '@routepulse/shared';
import { DEPOT_COORDINATE, type LatLng, type RouteMapData } from './lib/coordinates';

function must<T>(value: T | undefined, what: string): T {
  if (!value) throw new Error(`Missing seed data: ${what}`);
  return value;
}

export const ROUTE = must(
  SAMPLE_ROUTES.find((r) => r.code === 'ERP-104'),
  'route ERP-104',
);
export const DRIVER = must(
  SAMPLE_DRIVERS.find((d) => d.id === ROUTE.driverId),
  'driver for ERP-104',
);
export const VEHICLE = must(
  SAMPLE_VEHICLES.find((v) => v.id === ROUTE.vehicleId),
  'vehicle for ERP-104',
);

export function customerByName(name: string): Customer {
  return must(
    SAMPLE_CUSTOMERS.find((c) => c.name === name),
    `customer ${name}`,
  );
}

export const shortAddress = (c: Customer) =>
  `${c.address.line1}, ${c.address.city}, ${c.address.state}`;

/** `+1-814-555-2350` → `(814) 555-2350` for driver-friendly display. */
export const displayPhone = (e164ish: string) => {
  const digits = e164ish.replace(/\D/g, '').slice(-10);
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};

export const DRIVER_FIRST_NAME = DRIVER.fullName.split(' ')[0] ?? DRIVER.fullName;

/** ERP-104 operating-day state at the demo moment (mid-morning). */
export const DAY = {
  routeCode: ROUTE.code,
  status: 'In Progress',
  stopsTotal: 18,
  stopsCompleted: 6,
  stopsRemaining: 12,
  completePct: 33, // 6 / 18
  remainingMiles: 42.3,
  estFinish: '4:35 PM',
  efficiencyPct: 89,
  stopsAtRisk: 1,
} as const;

/** Operational status of a stop in the driver's day. */
export type StopState = 'done' | 'next' | 'pending' | 'risk';

/** Human-readable status label per state (offline demo + Stop Details badge). */
const DEMO_STATUS_LABELS: Record<StopState, string> = {
  done: 'Delivered',
  next: 'Next stop',
  pending: 'Pending',
  risk: 'At risk',
};

/**
 * One stop of the offline demo day. Identity (name, address, coordinate,
 * contact) comes from the shared `Customer`; only the day-of operational fields
 * live here. `DEMO_STOPS` below is the single source of truth for the offline
 * route — both the Stop Details view models and the Route Map markers derive
 * from it, so a stop's customer, address, and coordinate can never drift apart
 * across screens.
 */
interface DemoStop {
  seq: number;
  customer: Customer;
  state: StopState;
  window: string;
  eta: string;
  priorityLabel: string;
  priorityTone: 'danger' | 'info';
  packageCount: number;
  totalWeightLb: number;
  /** Overrides the customer's standing delivery instructions when set. */
  specialInstructions?: string;
  accessNote?: string;
  deliveredAt: string;
}

const DEMO_STOPS: DemoStop[] = [
  {
    seq: 6,
    customer: customerByName('Erie Dental Group'),
    state: 'done',
    window: '9:30 AM – 10:30 AM',
    eta: '9:52 AM',
    priorityLabel: 'Standard',
    priorityTone: 'info',
    packageCount: 2,
    totalWeightLb: 18,
    deliveredAt: '9:58 AM',
  },
  {
    seq: 7,
    customer: customerByName('Bayfront Medical Supply'),
    state: 'next',
    window: '11:00 AM – 12:00 PM',
    eta: '11:18 AM',
    priorityLabel: 'High Priority',
    priorityTone: 'danger',
    packageCount: 4,
    totalWeightLb: 86,
    specialInstructions: 'Use rear loading dock. Ask for the receiving department.',
    accessNote: 'Loading dock entrance is behind the building.',
    deliveredAt: '11:22 AM',
  },
  {
    seq: 8,
    customer: customerByName('Presque Isle Pharmacy'),
    state: 'pending',
    window: '12:15 PM – 1:15 PM',
    eta: '12:40 PM',
    priorityLabel: 'Standard',
    priorityTone: 'info',
    packageCount: 3,
    totalWeightLb: 24,
    deliveredAt: '12:46 PM',
  },
  {
    seq: 9,
    customer: customerByName('Lakeview Clinic'),
    state: 'risk',
    window: '12:45 PM – 1:30 PM',
    eta: '1:38 PM',
    priorityLabel: 'High Priority',
    priorityTone: 'danger',
    packageCount: 5,
    totalWeightLb: 41,
    deliveredAt: '1:38 PM',
  },
  {
    seq: 10,
    customer: customerByName('Harbor Logistics'),
    state: 'pending',
    window: '1:45 PM – 3:00 PM',
    eta: '2:10 PM',
    priorityLabel: 'Standard',
    priorityTone: 'info',
    packageCount: 6,
    totalWeightLb: 120,
    deliveredAt: '2:14 PM',
  },
];

export const RISK_ALERT = {
  title: `${DAY.stopsAtRisk} stop at risk`,
  body: 'Lakeview Clinic time window may be missed by 8 minutes.',
} as const;

// ---------------------------------------------------------------------------
// Screen view models — one shape the screens render, whether the data came
// from the API (`lib/live-data.ts`) or from the bundled demo above.
// ---------------------------------------------------------------------------

export interface DayVm {
  /** Backend route id — absent in offline demo mode. */
  routeId?: string;
  routeCode: string;
  status: string;
  stopsTotal: number;
  stopsCompleted: number;
  stopsRemaining: number;
  completePct: number;
  remainingMiles: number;
  estFinish: string;
  efficiencyPct: number;
  stopsAtRisk: number;
}

export interface StopVm {
  seq: number;
  /** Stop id for driver actions (= shipment id) — absent in offline demo mode. */
  shipmentId?: string;
  name: string;
  state: StopState;
  eta?: string;
}

/**
 * Full detail for a single stop — what Stop Details renders and what
 * Open Navigation drives to. Built for *every* stop (not just the next one), so
 * any selected stop opens with its own customer, coordinate, and status.
 */
export interface StopDetailVm {
  /** Stop id for driver actions (= shipment id) — absent in offline demo mode. */
  shipmentId?: string;
  seq: number;
  name: string;
  /** Visual state for the list row + header badge. */
  state: StopState;
  /** Human status, e.g. `Delivered`, `Next stop`, `Failed`, `At risk`. */
  statusLabel: string;
  address: string;
  contactName?: string;
  /** Already display-formatted, e.g. `(814) 555-2350`. */
  contactPhone: string;
  window: string;
  eta: string;
  priorityLabel: string;
  priorityTone: 'danger' | 'info';
  packageCount: number;
  totalWeightLb: number;
  specialInstructions: string;
  accessNote?: string;
  /** Shown on the proof-of-delivery confirmation grid. */
  deliveredAt: string;
  /** Destination coordinate for the map marker + Open Navigation. */
  coordinate?: LatLng;
}

export interface RiskAlertVm {
  title: string;
  body: string;
}

export interface DriverDayVm {
  driverId?: string;
  driverFirstName: string;
  vehicleLabel: string;
  day: DayVm;
  /** Full detail for every stop, ordered by sequence — the selection source. */
  stops: StopDetailVm[];
  /** The current next stop (state === 'next'), or null when the route is done. */
  nextStop: StopDetailVm | null;
  riskAlert: RiskAlertVm | null;
}

/** Build the full Stop Details view model for one demo stop. */
function toDemoStopDetail(s: DemoStop): StopDetailVm {
  return {
    seq: s.seq,
    name: s.customer.name,
    state: s.state,
    statusLabel: DEMO_STATUS_LABELS[s.state],
    address: shortAddress(s.customer),
    contactName: s.customer.contactName,
    contactPhone: displayPhone(s.customer.contactPhone),
    window: s.window,
    eta: s.eta,
    priorityLabel: s.priorityLabel,
    priorityTone: s.priorityTone,
    packageCount: s.packageCount,
    totalWeightLb: s.totalWeightLb,
    specialInstructions:
      s.specialInstructions ?? s.customer.deliveryInstructions ?? 'No special instructions.',
    accessNote: s.accessNote,
    deliveredAt: s.deliveredAt,
    coordinate: s.customer.location,
  };
}

const DEMO_STOP_DETAILS: StopDetailVm[] = DEMO_STOPS.map(toDemoStopDetail);

/** The locked demo day, as a view model — fallback when the API is unreachable. */
export const MOCK_DRIVER_DAY: DriverDayVm = {
  driverId: DRIVER.id,
  driverFirstName: DRIVER_FIRST_NAME,
  vehicleLabel: VEHICLE.label,
  day: { ...DAY, routeId: undefined },
  stops: DEMO_STOP_DETAILS,
  nextStop: DEMO_STOP_DETAILS.find((s) => s.state === 'next') ?? null,
  riskAlert: RISK_ALERT,
};

/**
 * Resolve the stop Stop Details should show: the explicitly selected stop (by
 * sequence) when one is set and still present, else the current next stop. Pure
 * so screens and tests share one selection rule, and a stale selection can never
 * point at a stop that left the route.
 */
export function selectStopFromDay(vm: DriverDayVm, seq: number | null): StopDetailVm | null {
  if (seq !== null) {
    const selected = vm.stops.find((s) => s.seq === seq);
    if (selected) return selected;
  }
  return vm.nextStop;
}

// ---------------------------------------------------------------------------
// Demo map data — the offline fallback for the Driver Route Map. Real Erie
// customer coordinates from the shared sample set + the depot, so the map stays
// meaningful without the backend.
// ---------------------------------------------------------------------------

export const DEMO_MAP_DATA: RouteMapData = {
  routeCode: ROUTE.code,
  driverName: DRIVER.fullName,
  truckNumber: VEHICLE.label,
  depot: DEPOT_COORDINATE,
  stops: DEMO_STOPS.map((s) => ({
    sequence: s.seq,
    coordinate: s.customer.location,
    state: s.state,
    customerName: s.customer.name,
    address: shortAddress(s.customer),
    window: s.window,
    eta: s.eta,
    priorityLabel: s.priorityLabel,
    statusLabel: DEMO_STATUS_LABELS[s.state],
  })),
};
