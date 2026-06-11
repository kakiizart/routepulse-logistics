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

export interface DriverStop {
  seq: number;
  customer: Customer;
  state: 'done' | 'next' | 'pending' | 'risk';
  eta?: string;
}

export const NEXT_STOP = {
  seq: 7,
  customer: customerByName('Bayfront Medical Supply'),
  window: '11:00 AM – 12:00 PM',
  eta: '11:18 AM',
  priorityLabel: 'High Priority',
  packageCount: 4,
  totalWeightLb: 86,
  specialInstructions: 'Use rear loading dock. Ask for the receiving department.',
  accessNote: 'Loading dock entrance is behind the building.',
  deliveredAt: '11:22 AM', // proof-of-delivery confirmation state
} as const;

export const STOP_SEQUENCE: DriverStop[] = [
  { seq: 6, customer: customerByName('Erie Dental Group'), state: 'done' },
  { seq: 7, customer: NEXT_STOP.customer, state: 'next', eta: NEXT_STOP.eta },
  { seq: 8, customer: customerByName('Presque Isle Pharmacy'), state: 'pending' },
  { seq: 9, customer: customerByName('Lakeview Clinic'), state: 'risk' },
  { seq: 10, customer: customerByName('Harbor Logistics'), state: 'pending' },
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
  state: DriverStop['state'];
  eta?: string;
}

export interface NextStopVm {
  shipmentId?: string;
  seq: number;
  name: string;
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
  nextStop: NextStopVm | null;
  stopSequence: StopVm[];
  riskAlert: RiskAlertVm | null;
}

/** The locked demo day, as a view model — fallback when the API is unreachable. */
export const MOCK_DRIVER_DAY: DriverDayVm = {
  driverId: DRIVER.id,
  driverFirstName: DRIVER_FIRST_NAME,
  vehicleLabel: VEHICLE.label,
  day: { ...DAY, routeId: undefined },
  nextStop: {
    seq: NEXT_STOP.seq,
    name: NEXT_STOP.customer.name,
    address: shortAddress(NEXT_STOP.customer),
    contactName: NEXT_STOP.customer.contactName,
    contactPhone: displayPhone(NEXT_STOP.customer.contactPhone),
    window: NEXT_STOP.window,
    eta: NEXT_STOP.eta,
    priorityLabel: NEXT_STOP.priorityLabel,
    priorityTone: 'danger',
    packageCount: NEXT_STOP.packageCount,
    totalWeightLb: NEXT_STOP.totalWeightLb,
    specialInstructions: NEXT_STOP.specialInstructions,
    accessNote: NEXT_STOP.accessNote,
    deliveredAt: NEXT_STOP.deliveredAt,
  },
  stopSequence: STOP_SEQUENCE.map((s) => ({
    seq: s.seq,
    name: s.customer.name,
    state: s.state,
    eta: s.eta,
  })),
  riskAlert: RISK_ALERT,
};
