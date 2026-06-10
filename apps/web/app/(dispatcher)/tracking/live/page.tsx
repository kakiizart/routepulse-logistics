import type { Metadata } from 'next';
import { LiveFeed } from '@/components/ActivityFeed';
import { AlertCard } from '@/components/AlertCard';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { Icon } from '@/components/icons';
import { MapPlaceholder, MapZoomControls, SegmentedControl } from '@/components/MapPlaceholder';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { FLEET_DAY, STATUS_TONE, progressPct } from '@/lib/demo-data';
import { loadFleetData } from '@/lib/live-data';

export const metadata: Metadata = { title: 'Live Tracking — RoutePulse' };

const BORDER: Record<string, string> = {
  'On Time': 'border-l-emerald-500',
  'At Risk': 'border-l-amber-500',
  Delayed: 'border-l-red-500',
  Scheduled: 'border-l-slate-300',
};

/** Stop sequence for Truck 04 / ERP-104 (completed → in progress → upcoming). */
const SEQUENCE = [
  { label: 'Stop 10', time: '10:15 AM', state: 'done' as const },
  { label: 'Stop 11', time: '10:42 AM', state: 'done' as const },
  { label: 'Stop 12', time: 'In progress', state: 'current' as const },
  { label: 'Stop 13', time: 'Est 11:30 AM', state: 'upcoming' as const },
  { label: 'Stop 14', time: 'Est 12:15 PM', state: 'upcoming' as const },
];

export default async function LiveTrackingPage() {
  const { liveRoutes, drivers, overview, live } = await loadFleetData();

  const activeDrivers = overview?.fleet.driversTotal ?? drivers.length;
  const driversOnRoute = overview?.fleet.driversByStatus['on_route'] ?? FLEET_DAY.driversOnRoute;
  const stopsCompleted = overview?.routes.stopsCompleted ?? FLEET_DAY.stopsCompleted;
  const totalStops = overview?.routes.stopsTotal ?? FLEET_DAY.totalStops;
  const stopsCompletedPct =
    totalStops > 0 ? Math.round((stopsCompleted / totalStops) * 100) : FLEET_DAY.stopsCompletedPct;
  const routesOnTime = liveRoutes.filter((r) => r.status === 'On Time').length;
  const routesAtRisk = liveRoutes.filter((r) => r.status === 'At Risk').length;
  const routesDelayed = liveRoutes.filter((r) => r.status === 'Delayed').length;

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

      {/* Routes + map + alerts */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[300px_1fr_320px]">
        <section aria-label="Active routes" className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Active Routes</h2>
          {liveRoutes.map((r) => (
            <article
              key={r.code}
              className={`rounded-lg border border-slate-200 border-l-4 bg-white p-4 shadow-card ${BORDER[r.status]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{r.driver.fullName}</h3>
                <StatusBadge tone={STATUS_TONE[r.status]}>{r.status}</StatusBadge>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {r.vehicle.label} • {r.zone}
              </p>
              <div className="tnum mt-3 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>
                  {r.stopsDone}/{r.stopsTotal} stops
                </span>
                <span>{progressPct(r)}%</span>
              </div>
              <ProgressBar value={progressPct(r)} tone={STATUS_TONE[r.status]} className="mt-1.5" />
            </article>
          ))}
        </section>

        <Panel
          title="Erie, PA Area"
          icon={<Icon name="map" className="h-5 w-5 text-slate-400" />}
          headerRight={<SegmentedControl options={['All Routes', 'Live Traffic']} active="All Routes" />}
          bodyClassName="p-3"
        >
          <MapPlaceholder className="h-[430px]">
            <MapZoomControls />
          </MapPlaceholder>
        </Panel>

        <section aria-label="Alert center" className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Alert Center</h2>
            <StatusBadge tone="danger" className="ml-auto">
              3 active
            </StatusBadge>
          </div>
          <AlertCard
            severity="critical"
            title="Route Deviation"
            badge="High"
            body="Truck 21 is off the prescribed path by 2.4 miles."
            actions={[{ label: 'Message Driver', primary: true }, { label: 'View Details' }]}
          />
          <AlertCard
            severity="warning"
            title="Time Window Risk"
            badge="Medium"
            body="Sarah Chen is projected to miss the Lakeview Clinic delivery window."
            actions={[{ label: 'Notify Customer' }, { label: 'Reassign Stop' }]}
          />
          <AlertCard
            severity="low"
            title="Driver Stopped"
            badge="Low"
            body="Truck 18 has been stationary for more than 15 minutes."
            actions={[{ label: 'Message Driver' }, { label: 'Mark Exception' }]}
          />
        </section>
      </div>

      {/* Timeline + event stream */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel
          title="Truck 04 — Route Sequence"
          headerRight={
            <span className="tnum text-sm font-medium text-slate-500">Est. Completion: 4:35 PM</span>
          }
        >
          <ol className="flex items-start justify-between gap-2">
            {SEQUENCE.map((s, i) => (
              <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
                {i < SEQUENCE.length - 1 ? (
                  <span
                    aria-hidden
                    className={`absolute left-1/2 top-3 h-0.5 w-full ${
                      s.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                ) : null}
                <span
                  className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white ${
                    s.state === 'done'
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : s.state === 'current'
                        ? 'border-slate-900'
                        : 'border-slate-300'
                  }`}
                >
                  {s.state === 'done' ? (
                    <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                  ) : s.state === 'current' ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
                  ) : null}
                </span>
                <span className="mt-2 text-xs font-semibold text-slate-700">{s.label}</span>
                <span
                  className={`tnum mt-0.5 text-xs ${
                    s.state === 'current' ? 'font-semibold text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {s.time}
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Live Event Stream">
          <LiveFeed
            items={[
              { time: '10:42:15', body: 'Truck 04 completed stop #12 (proof of delivery captured).' },
              { time: '10:40:02', body: 'Truck 18 location ping received.' },
              { time: '10:38:45', body: 'Truck 21 alert created: route deviation.' },
              { time: '10:36:10', body: 'Truck 12 departed Erie Dental Group.' },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
