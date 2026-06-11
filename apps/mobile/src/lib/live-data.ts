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
  NextStopVm,
  RiskAlertVm,
  StopVm,
} from '../data';
import { displayPhone } from '../data';
import type { DriverRouteToday, DriverStopDetail } from './api-client';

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

function stopState(stop: DriverStopDetail, nextSeq: number | null): StopVm['state'] {
  if (isDone(stop)) return 'done';
  if (stop.sequence === nextSeq) return 'next';
  if (stop.atRisk) return 'risk';
  return 'pending';
}

function toNextStop(stop: DriverStopDetail): NextStopVm {
  return {
    shipmentId: stop.shipmentId,
    seq: stop.sequence,
    name: stop.customerName,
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
  const stops = [...today.stops].sort((a, b) => a.sequence - b.sequence);
  const nextSeq = today.nextStopSequence;
  const next = stops.find((s) => s.sequence === nextSeq) ?? null;
  const atRiskCount = stops.filter((s) => s.atRisk && !isDone(s)).length;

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

  return {
    driverId: today.driverId,
    driverFirstName: today.driverName.split(' ')[0] ?? today.driverName,
    vehicleLabel: today.truckNumber ?? 'Truck',
    day,
    nextStop: next ? toNextStop(next) : null,
    stopSequence: stops.map((s) => ({
      seq: s.sequence,
      shipmentId: s.shipmentId,
      name: s.customerName,
      state: stopState(s, nextSeq),
      eta: clockTime(s.etaIso),
    })),
    riskAlert: toRiskAlert(stops),
  };
}
