import type { Metadata } from 'next';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { LiveTrackingBoard, type InitialRouteCard } from '@/components/LiveTrackingBoard';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { FLEET_DAY } from '@/lib/demo-data';
import { loadFleetData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Live Tracking — RoutePulse' };

/** Pre-connection event feed (replaced by live pings once the socket opens). */
const INITIAL_EVENTS = [
  { time: '10:42:15', body: 'Truck 04 completed stop #12 (proof of delivery captured).' },
  { time: '10:40:02', body: 'Truck 18 location ping received.' },
  { time: '10:38:45', body: 'Truck 21 alert created: route deviation.' },
  { time: '10:36:10', body: 'Truck 12 departed Erie Dental Group.' },
];

export default async function LiveTrackingPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { liveRoutes, drivers, overview, live } = await loadFleetData(session?.access_token);

  const activeDrivers = overview?.fleet.driversTotal ?? drivers.length;
  const driversOnRoute = overview?.fleet.driversByStatus['on_route'] ?? FLEET_DAY.driversOnRoute;
  const stopsCompleted = overview?.routes.stopsCompleted ?? FLEET_DAY.stopsCompleted;
  const totalStops = overview?.routes.stopsTotal ?? FLEET_DAY.totalStops;
  const stopsCompletedPct =
    totalStops > 0 ? Math.round((stopsCompleted / totalStops) * 100) : FLEET_DAY.stopsCompletedPct;
  const routesOnTime = liveRoutes.filter((r) => r.status === 'On Time').length;
  const routesAtRisk = liveRoutes.filter((r) => r.status === 'At Risk').length;
  const routesDelayed = liveRoutes.filter((r) => r.status === 'Delayed').length;

  // Fallback cards shown until the tracking API/WebSocket delivers live rows.
  const initialRoutes: InitialRouteCard[] = liveRoutes.map((r) => ({
    code: r.code,
    driverName: r.driver.fullName,
    truckNumber: r.vehicle.label,
    zone: r.zone,
    stopsDone: r.stopsDone,
    stopsTotal: r.stopsTotal,
    status: r.status,
  }));

  return (
    <>
      <PageHeader
        title="Live Fleet Tracking"
        description="Monitor active drivers, delivery progress, route deviations, and real-time ETA risk."
      />

      <DataSourceNotice live={live} />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Active Drivers"
          value={String(activeDrivers)}
          icon="users"
          delta={`${driversOnRoute} on route`}
          deltaTone="positive"
        />
        <MetricCard
          label="Stops Completed"
          value={String(stopsCompleted)}
          unit={`/ ${totalStops}`}
          icon="checkCircle"
          delta={`${stopsCompletedPct}%`}
          deltaTone="neutral"
        />
        <MetricCard
          label="Avg Delay"
          value={String(FLEET_DAY.avgDelayMin)}
          unit="min"
          icon="clock"
          deltaTone="negative"
          variant="warning"
        />
        <MetricCard label="Routes On Time" value={String(routesOnTime)} icon="checkCircle" deltaTone="positive" />
        <MetricCard
          label="At-Risk Routes"
          value={String(routesAtRisk + routesDelayed)}
          icon="alertTriangle"
          sub={`Incl. ${routesDelayed} delayed`}
        />
        <MetricCard
          label="Live GPS Updates"
          value={`${FLEET_DAY.gpsUpdatePct}%`}
          icon="locate"
          sub="Pings received on schedule"
        />
      </div>

      <LiveTrackingBoard initialRoutes={initialRoutes} initialEvents={INITIAL_EVENTS} />
    </>
  );
}
