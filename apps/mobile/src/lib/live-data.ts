/**
 * Maps the API's driver-day payload onto the screen view models in `src/data.ts`.
 *
 * Live identity + progress (driver, truck, route, stops, windows, priorities)
 * come from the API. Day-of presentation extras the API does not model yet
 * (route efficiency score) stay in a code-side map keyed by route code, the
 * same approach as the dispatcher web app (`apps/web/lib/live-data.ts`).
 */
import type {
  DayVm,
  DriverDayVm,
  RiskAlertVm,
  StopDetailVm,
  StopState,
} from '../data';
import { displayPhone } from '../data';
import type { DriverRouteToday, DriverStopDetail } from './api-client';
import {
  DEPOT_COORDINATE,
  getStopCoordinate,
  type RouteMapData,
  type RouteMapStop,
  type StopMarkerState,
} from './coordinates';

const EFFICIENCY_BY_ROUTE: Record<string, number> = {
  'ERP-104': 89,
  'ERP-112': 88,
  'ERP-118': 91,
  'ERP-121': 84,
  'ERP-127': 90,
};

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  optimized: 'Optimized',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const PRIORITY_LABELS: Record<string, string> = {
  standard: 'Standard',
  priority: 'High Priority',
  express: 'Express',
  critical: 'Critical',
};

/**
 * `2026-06-08T11:18:00-04:00` → `11:18 AM`, using the wall time embedded in
 * the string (all demo data is Erie, PA local time) regardless of device TZ.
 */
export function clockTime(iso: string): string {
  const hhmm = iso.split('T')[1]?.slice(0, 5);
  if (!hhmm) return iso;
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

const isDone = (stop: DriverStopDetail) =>
  stop.status === 'delivered' || stop.status === 'failed';

function stopState(stop: DriverStopDetail, nextSeq: number | null): StopState {
  if (isDone(stop)) return 'done';
  if (stop.sequence === nextSeq) return 'next';
  if (stop.atRisk) return 'risk';
  return 'pending';
}

/** Human status for the detail header/badge, distinguishing failed + arrived. */
function detailStatusLabel(stop: DriverStopDetail, state: StopState): string {
  if (stop.status === 'failed') return 'Failed';
  if (stop.status === 'delivered') return 'Delivered';
  if (stop.status === 'arrived') return 'Arrived';
  if (state === 'next') return 'Next stop';
  if (state === 'risk') return 'At risk';
  return 'Pending';
}

/** Full Stop Details view model for one API stop. The coordinate is the stop's
 *  own `customer.location` (server-side), so each stop's marker + Open
 *  Navigation destination stay paired to the customer the screen displays. */
function toStopDetail(stop: DriverStopDetail, nextSeq: number | null): StopDetailVm {
  const state = stopState(stop, nextSeq);
  return {
    shipmentId: stop.shipmentId,
    seq: stop.sequence,
    name: stop.customerName,
    state,
    statusLabel: detailStatusLabel(stop, state),
    address: stop.address,
    contactName: stop.contactName ?? undefined,
    contactPhone: displayPhone(stop.contactPhone),
    window: `${clockTime(stop.windowStartIso)} – ${clockTime(stop.windowEndIso)}`,
    eta: clockTime(stop.etaIso),
    priorityLabel: PRIORITY_LABELS[stop.priority] ?? 'Standard',
    priorityTone: stop.priority === 'standard' ? 'info' : 'danger',
    packageCount: stop.parcels,
    totalWeightLb: stop.weightLb,
    specialInstructions:
      stop.specialInstructions ?? stop.deliveryNotes ?? 'No special instructions.',
    accessNote: stop.deliveryNotes ?? undefined,
    deliveredAt: clockTime(stop.completedAtIso ?? stop.etaIso),
    coordinate: getStopCoordinate(stop) ?? undefined,
  };
}

function toRiskAlert(stops: DriverStopDetail[]): RiskAlertVm | null {
  const atRisk = stops.filter((s) => s.atRisk && !isDone(s));
  const first = atRisk[0];
  if (!first) return null;
  return {
    title: `${atRisk.length} stop${atRisk.length > 1 ? 's' : ''} at risk`,
    body: first.riskReason ?? `${first.customerName} time window may be missed.`,
  };
}

export function toDriverDayVm(today: DriverRouteToday): DriverDayVm {
  const ordered = [...today.stops].sort((a, b) => a.sequence - b.sequence);
  const nextSeq = today.nextStopSequence;
  const atRiskCount = ordered.filter((s) => s.atRisk && !isDone(s)).length;

  const day: DayVm = {
    routeId: today.routeId,
    routeCode: today.routeCode,
    status: STATUS_LABELS[today.routeStatus] ?? today.routeStatus,
    stopsTotal: today.stopsTotal,
    stopsCompleted: today.stopsCompleted,
    stopsRemaining: today.stopsTotal - today.stopsCompleted,
    completePct:
      today.stopsTotal === 0
        ? 0
        : Math.round((today.stopsCompleted / today.stopsTotal) * 100),
    remainingMiles: today.remainingDistanceMi,
    estFinish: clockTime(today.endTimeIso),
    efficiencyPct: EFFICIENCY_BY_ROUTE[today.routeCode] ?? 90,
    stopsAtRisk: atRiskCount,
  };

  const stops = ordered.map((s) => toStopDetail(s, nextSeq));

  return {
    driverId: today.driverId,
    driverFirstName: today.driverName.split(' ')[0] ?? today.driverName,
    vehicleLabel: today.truckNumber ?? 'Truck',
    day,
    stops,
    nextStop: stops.find((s) => s.state === 'next') ?? null,
    riskAlert: toRiskAlert(ordered),
  };
}

// ---------------------------------------------------------------------------
// Map view model — ordered stops with valid coordinates + callout fields.
// ---------------------------------------------------------------------------

function mapStopState(stop: DriverStopDetail, nextSeq: number | null): StopMarkerState {
  if (stop.status === 'failed') return 'failed';
  if (stop.status === 'delivered') return 'done';
  if (stop.sequence === nextSeq) return 'next';
  if (stop.atRisk) return 'risk';
  return 'pending';
}

function mapStatusLabel(stop: DriverStopDetail, state: StopMarkerState): string {
  if (state === 'failed') return 'Failed';
  if (state === 'done') return 'Delivered';
  if (stop.status === 'arrived') return 'Arrived';
  if (state === 'next') return 'Next stop';
  if (state === 'risk') return 'At risk';
  return 'Pending';
}

/** API driver-day → the Driver Route Map model (stops with invalid coords skipped). */
export function toRouteMapData(today: DriverRouteToday): RouteMapData {
  const ordered = [...today.stops].sort((a, b) => a.sequence - b.sequence);
  const nextSeq = today.nextStopSequence;
  const stops: RouteMapStop[] = [];
  for (const stop of ordered) {
    const coordinate = getStopCoordinate(stop);
    if (coordinate === null) continue; // skip a bad coordinate, keep the rest
    const state = mapStopState(stop, nextSeq);
    stops.push({
      sequence: stop.sequence,
      coordinate,
      state,
      customerName: stop.customerName,
      address: stop.address,
      window: `${clockTime(stop.windowStartIso)} – ${clockTime(stop.windowEndIso)}`,
      eta: clockTime(stop.etaIso),
      priorityLabel: PRIORITY_LABELS[stop.priority] ?? 'Standard',
      statusLabel: mapStatusLabel(stop, state),
    });
  }
  return {
    routeCode: today.routeCode,
    driverName: today.driverName,
    truckNumber: today.truckNumber ?? 'Truck',
    depot: DEPOT_COORDINATE,
    stops,
  };
}
