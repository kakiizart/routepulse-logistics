import type { Metadata } from 'next';
import { ButtonLink } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { getFleetTracking, type FleetDriverStatus, type TrackingRiskLevel } from '@/lib/api-client';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Tracking — RoutePulse' };

// Inline fixture — Erie, PA coordinates, mirrors SAMPLE_DRIVERS / SAMPLE_ROUTES
const SAMPLE_FLEET: FleetDriverStatus[] = [
  {
    driverId: 'drv-marcus-johnson',
    driverName: 'Marcus Johnson',
    truckNumber: 'Truck 04',
    routeId: 'rt-erp-104',
    routeCode: 'ERP-104',
    lat: 42.1314,
    lng: -80.0812,
    speed: 22,
    heading: 45,
    status: 'on_route',
    lastUpdated: '2026-06-08T10:12:00-04:00',
    completedStops: 2,
    totalStops: 5,
    riskLevel: 'on_time',
  },
  {
    driverId: 'drv-sarah-chen',
    driverName: 'Sarah Chen',
    truckNumber: 'Truck 12',
    routeId: 'rt-erp-112',
    routeCode: 'ERP-112',
    lat: 42.0811,
    lng: -80.1047,
    speed: 18,
    heading: 180,
    status: 'on_route',
    lastUpdated: '2026-06-08T10:11:30-04:00',
    completedStops: 1,
    totalStops: 4,
    riskLevel: 'on_time',
  },
  {
    driverId: 'drv-david-kim',
    driverName: 'David Kim',
    truckNumber: 'Truck 18',
    routeId: 'rt-erp-118',
    routeCode: 'ERP-118',
    lat: 42.1429,
    lng: -80.1182,
    speed: 24,
    heading: 270,
    status: 'on_route',
    lastUpdated: '2026-06-08T10:11:45-04:00',
    completedStops: 2,
    totalStops: 5,
    riskLevel: 'at_risk',
  },
  {
    driverId: 'drv-elena-rodriguez',
    driverName: 'Elena Rodriguez',
    truckNumber: 'Truck 21',
    routeId: 'rt-erp-121',
    routeCode: 'ERP-121',
    lat: 42.0731,
    lng: -80.0982,
    speed: 15,
    heading: 90,
    status: 'on_route',
    lastUpdated: '2026-06-08T10:10:55-04:00',
    completedStops: 1,
    totalStops: 4,
    riskLevel: 'on_time',
  },
  {
    driverId: 'drv-james-carter',
    driverName: 'James Carter',
    truckNumber: 'Truck 27',
    routeId: 'rt-erp-127',
    routeCode: 'ERP-127',
    lat: 42.1478,
    lng: -80.0341,
    speed: 0,
    heading: 0,
    status: 'available',
    lastUpdated: '2026-06-08T10:09:00-04:00',
    completedStops: 0,
    totalStops: 4,
    riskLevel: 'on_time',
  },
];

const RISK_TONE: Record<TrackingRiskLevel, BadgeTone> = {
  on_time: 'success',
  at_risk: 'warning',
  delayed: 'danger',
};

const RISK_LABEL: Record<TrackingRiskLevel, string> = {
  on_time: 'On Time',
  at_risk: 'At Risk',
  delayed: 'Delayed',
};

const STATUS_TONE: Record<string, BadgeTone> = {
  on_route: 'info',
  available: 'success',
  on_break: 'warning',
  off_duty: 'neutral',
};

const STATUS_LABEL: Record<string, string> = {
  on_route: 'On Route',
  available: 'Available',
  on_break: 'On Break',
  off_duty: 'Off Duty',
};

export default async function TrackingPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const token = session?.access_token;

  let fleet = SAMPLE_FLEET;
  let live = false;

  try {
    fleet = await getFleetTracking(token);
    live = true;
  } catch {
    // fall back to bundled demo data
  }

  const onRoute = fleet.filter((v) => v.status === 'on_route').length;
  const atRisk = fleet.filter((v) => v.riskLevel !== 'on_time').length;
  const avgSpeed =
    fleet.length > 0
      ? Math.round(fleet.reduce((s, v) => s + v.speed, 0) / fleet.length)
      : 0;
  const totalStops = fleet.reduce((s, v) => s + v.completedStops, 0);

  const tableRows = fleet.map((vehicle) => ({
    truck: (
      <span className="font-semibold text-slate-900">{vehicle.truckNumber ?? vehicle.driverId}</span>
    ),
    driver: <span className="text-slate-700">{vehicle.driverName}</span>,
    route: vehicle.routeCode ? (
      <span className="font-mono text-sm font-semibold text-slate-900">{vehicle.routeCode}</span>
    ) : (
      <span className="text-slate-400">—</span>
    ),
    location: (
      <span className="font-mono text-xs text-slate-600">
        {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}
      </span>
    ),
    speed: (
      <span className="font-semibold text-slate-900">{vehicle.speed} mph</span>
    ),
    status: (
      <StatusBadge tone={STATUS_TONE[vehicle.status] ?? 'neutral'}>
        {STATUS_LABEL[vehicle.status] ?? vehicle.status}
      </StatusBadge>
    ),
    risk: (
      <StatusBadge tone={RISK_TONE[vehicle.riskLevel]}>
        {RISK_LABEL[vehicle.riskLevel]}
      </StatusBadge>
    ),
  }));

  return (
    <>
      <PageHeader
        title="Tracking"
        description="Live fleet positions, speed, and on-time risk across all active vehicles."
        actions={
          <ButtonLink href="/tracking/live" variant="primary">
            <Icon name="locate" className="h-4 w-4" />
            Live Map
          </ButtonLink>
        }
      />

      <DataSourceNotice live={live} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active Vehicles" value={String(fleet.length)} icon="truck" />
        <MetricCard label="On Route" value={String(onRoute)} icon="navigate" />
        <MetricCard
          label="At Risk / Delayed"
          value={String(atRisk)}
          icon="alertTriangle"
          variant={atRisk > 0 ? 'warning' : 'default'}
        />
        <MetricCard
          label="Stops Completed"
          value={String(totalStops)}
          icon="checkCircle"
          delta={`avg ${avgSpeed} mph`}
          deltaTone="neutral"
        />
      </div>

      <Panel
        title="Fleet Status"
        icon={<Icon name="locate" className="h-5 w-5 text-slate-400" />}
        headerRight={
          <ButtonLink href="/tracking/live" size="sm" variant="ghost">
            <Icon name="map" className="h-3.5 w-3.5" />
            Live Map
          </ButtonLink>
        }
        bodyClassName=""
      >
        {fleet.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Icon name="locate" className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-500">No active vehicles</p>
            <p className="text-xs text-slate-400">
              Fleet positions appear here once drivers start their routes.
            </p>
          </div>
        ) : (
          <DataTable
            caption="Live fleet positions with driver, route assignment, speed, and risk level"
            columns={[
              { key: 'truck', header: 'Vehicle' },
              { key: 'driver', header: 'Driver' },
              { key: 'route', header: 'Route' },
              { key: 'location', header: 'Location (lat, lng)' },
              { key: 'speed', header: 'Speed', align: 'right' },
              { key: 'status', header: 'Status' },
              { key: 'risk', header: 'Risk' },
            ]}
            rows={tableRows}
          />
        )}
      </Panel>
    </>
  );
}
