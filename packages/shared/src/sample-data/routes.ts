import type { Route } from '../types';
import { SEED_DRIVER_IDS, SEED_OPERATING_DATE, SEED_ROUTE_IDS, SEED_VEHICLE_IDS } from './ids';

const D = SEED_OPERATING_DATE;
const tz = '-04:00';
const at = (hhmm: string): string => `${D}T${hhmm}:00${tz}`;

/**
 * 5 demo routes covering the major Erie service zones — downtown/east, south Peach corridor,
 * peninsula/west, south extended, east lakefront. Stop sequences reference shipments in
 * `shipments.ts` by `shp-2026-NNNN` id.
 */
export const SAMPLE_ROUTES: Route[] = [
  {
    id: SEED_ROUTE_IDS.erp104,
    code: 'ERP-104',
    date: D,
    driverId: SEED_DRIVER_IDS.marcus,
    vehicleId: SEED_VEHICLE_IDS.truck04,
    status: 'in_progress',
    totalDistanceMi: 28.4,
    estimatedDurationMinutes: 290,
    startTimeIso: at('07:45'),
    endTimeIso: at('12:35'),
    stops: [
      { shipmentId: 'shp-2026-0001', sequence: 1, etaIso: at('08:42'), arrivedAtIso: at('08:39'), completedAtIso: at('08:48'), distanceFromPreviousMi: 4.1 },
      { shipmentId: 'shp-2026-0002', sequence: 2, etaIso: at('09:08'), arrivedAtIso: at('09:11'), completedAtIso: at('09:17'), distanceFromPreviousMi: 1.6 },
      { shipmentId: 'shp-2026-0005', sequence: 3, etaIso: at('11:14'), distanceFromPreviousMi: 0.8 },
      { shipmentId: 'shp-2026-0003', sequence: 4, etaIso: at('11:38'), distanceFromPreviousMi: 2.2 },
      { shipmentId: 'shp-2026-0004', sequence: 5, etaIso: at('12:09'), distanceFromPreviousMi: 5.4 },
    ],
  },
  {
    id: SEED_ROUTE_IDS.erp112,
    code: 'ERP-112',
    date: D,
    driverId: SEED_DRIVER_IDS.sarah,
    vehicleId: SEED_VEHICLE_IDS.truck12,
    status: 'in_progress',
    totalDistanceMi: 22.1,
    estimatedDurationMinutes: 245,
    startTimeIso: at('07:30'),
    endTimeIso: at('11:35'),
    stops: [
      { shipmentId: 'shp-2026-0006', sequence: 1, etaIso: at('08:48'), arrivedAtIso: at('08:46'), completedAtIso: at('08:53'), distanceFromPreviousMi: 5.7 },
      { shipmentId: 'shp-2026-0007', sequence: 2, etaIso: at('09:22'), distanceFromPreviousMi: 3.4 },
      { shipmentId: 'shp-2026-0008', sequence: 3, etaIso: at('11:11'), distanceFromPreviousMi: 3.1 },
      { shipmentId: 'shp-2026-0009', sequence: 4, etaIso: at('12:48'), distanceFromPreviousMi: 3.4 },
    ],
  },
  {
    id: SEED_ROUTE_IDS.erp118,
    code: 'ERP-118',
    date: D,
    driverId: SEED_DRIVER_IDS.david,
    vehicleId: SEED_VEHICLE_IDS.truck18,
    status: 'in_progress',
    totalDistanceMi: 34.2,
    estimatedDurationMinutes: 320,
    startTimeIso: at('07:15'),
    endTimeIso: at('12:35'),
    stops: [
      { shipmentId: 'shp-2026-0010', sequence: 1, etaIso: at('08:18'), arrivedAtIso: at('08:14'), completedAtIso: at('08:21'), distanceFromPreviousMi: 6.2 },
      { shipmentId: 'shp-2026-0011', sequence: 2, etaIso: at('09:43'), arrivedAtIso: at('09:48'), completedAtIso: at('09:56'), distanceFromPreviousMi: 3.7 },
      { shipmentId: 'shp-2026-0012', sequence: 3, etaIso: at('11:02'), distanceFromPreviousMi: 5.2 },
      { shipmentId: 'shp-2026-0013', sequence: 4, etaIso: at('12:21'), distanceFromPreviousMi: 5.8 },
      { shipmentId: 'shp-2026-0014', sequence: 5, etaIso: at('13:36'), distanceFromPreviousMi: 4.4 },
    ],
  },
  {
    id: SEED_ROUTE_IDS.erp121,
    code: 'ERP-121',
    date: D,
    driverId: SEED_DRIVER_IDS.elena,
    vehicleId: SEED_VEHICLE_IDS.truck21,
    status: 'in_progress',
    totalDistanceMi: 31.7,
    estimatedDurationMinutes: 305,
    startTimeIso: at('07:30'),
    endTimeIso: at('12:35'),
    stops: [
      { shipmentId: 'shp-2026-0015', sequence: 1, etaIso: at('09:11'), arrivedAtIso: at('09:08'), completedAtIso: at('09:23'), distanceFromPreviousMi: 5.9 },
      { shipmentId: 'shp-2026-0016', sequence: 2, etaIso: at('10:19'), distanceFromPreviousMi: 2.8 },
      { shipmentId: 'shp-2026-0017', sequence: 3, etaIso: at('11:54'), distanceFromPreviousMi: 6.7 },
      { shipmentId: 'shp-2026-0018', sequence: 4, etaIso: at('13:48'), distanceFromPreviousMi: 8.5 },
    ],
  },
  {
    id: SEED_ROUTE_IDS.erp127,
    code: 'ERP-127',
    date: D,
    driverId: SEED_DRIVER_IDS.james,
    vehicleId: SEED_VEHICLE_IDS.truck27,
    status: 'assigned',
    totalDistanceMi: 24.0,
    estimatedDurationMinutes: 270,
    startTimeIso: at('08:15'),
    endTimeIso: at('12:45'),
    stops: [
      { shipmentId: 'shp-2026-0019', sequence: 1, etaIso: at('09:21'), distanceFromPreviousMi: 6.4 },
      { shipmentId: 'shp-2026-0020', sequence: 2, etaIso: at('10:42'), distanceFromPreviousMi: 3.9 },
      { shipmentId: 'shp-2026-0021', sequence: 3, etaIso: at('11:53'), distanceFromPreviousMi: 4.1 },
      { shipmentId: 'shp-2026-0022', sequence: 4, etaIso: at('13:12'), distanceFromPreviousMi: 5.2 },
    ],
  },
];
