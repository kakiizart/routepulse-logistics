import type { Metadata } from 'next';
import { ActivityFeed } from '@/components/ActivityFeed';
import { AlertCard } from '@/components/AlertCard';
import { Button } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MapPlaceholder, MapZoomControls, SegmentedControl } from '@/components/MapPlaceholder';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { STATUS_TONE, progressPct } from '@/lib/demo-data';
import { loadFleetData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Overview — RoutePulse' };

const EFFICIENCY_COLOR = (pct: number) =>
  pct >= 90 ? 'text-emerald-600' : pct >= 85 ? 'text-amber-600' : 'text-red-600';

export default async function DashboardPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { liveRoutes, scheduledRoutes, kpis, overview, live } = await loadFleetData(session?.access_token);
  const kpi = kpis.values;
  const onTimeRange = kpis.ranges?.onTimeDeliveryPct ?? '91–94%';
  const stopsAtRisk = overview?.shipments.atRisk ?? 2;

  const fleetRows = [...liveRoutes, ...scheduledRoutes].map((r) => ({
    code: <span className="font-bold text-slate-900">{r.code}</span>,
    driver: r.driver.fullName,
    truck: r.vehicle.label,
    progress: (
      <span className="flex items-center gap-3">
        <span className="tnum w-12 shrink-0">
          {r.stopsDone}/{r.stopsTotal}
        </span>
        <ProgressBar
          value={progressPct(r)}
          tone={STATUS_TONE[r.status]}
          className="w-24"
        />
      </span>
    ),
    efficiency:
      r.status === 'Scheduled' ? (
        <span className="text-slate-400">—</span>
      ) : (
        <span className={`font-semibold ${EFFICIENCY_COLOR(r.efficiencyPct)}`}>{r.efficiencyPct}%</span>
      ),
    status: <StatusBadge tone={STATUS_TONE[r.status]}>{r.status}</StatusBadge>,
  }));

  return (
    <>
      <PageHeader
        title="Operations Overview"
        description="Fleet-wide KPIs, live route status, and dispatch risk for today's Erie operating day."
      />

      <DataSourceNotice live={live} />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Active Routes"
          value={String(liveRoutes.length + scheduledRoutes.length)}
          icon="route"
          delta={`${liveRoutes.length} in progress`}
          deltaTone="neutral"
          sparkline={[3, 4, 4, 5, 4, 5, 5]}
        />
        <MetricCard
          label="Deliveries Today"
          value={String(kpi.deliveriesToday)}
          icon="truck"
          delta="+8%"
          deltaTone="positive"
          sub="vs yesterday (115)"
        />
        <MetricCard
          label="On-Time Rate"
          value={`${kpi.onTimeDeliveryPct}%`}
          icon="checkCircle"
          sub={`Holding the ${onTimeRange} band today`}
          sparkline={[91, 92, 91.5, 93, 92.2, 92.8, 92.6]}
        />
        <MetricCard
          label="Miles Saved"
          value={kpi.milesSaved.toFixed(1)}
          unit="mi"
          icon="route"
          delta="vs naive baseline"
          deltaTone="positive"
        />
        <MetricCard
          label="Fuel Saved"
          value={`$${kpi.fuelCostSavedUsd.toFixed(2)}`}
          icon="fuel"
          sub="Daily estimate"
          sparkline={[20, 31, 28, 44, 52, 60, 68]}
        />
        <MetricCard
          variant="warning"
          label="Late-Risk Reduction"
          value={`${kpi.lateRiskReductionPct}%`}
          icon="alertTriangle"
          sub={`${stopsAtRisk} stops currently at risk`}
        />
      </div>

      {/* Map + risk monitor */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel
          title="Live Fleet Map"
          icon={<Icon name="map" className="h-5 w-5 text-slate-400" />}
          subtitle="Erie Distribution Hub"
          headerRight={<SegmentedControl options={['Street', 'Satellite', 'Hybrid']} active="Street" />}
          bodyClassName="p-3"
        >
          <MapPlaceholder className="h-[380px]">
            <MapZoomControls />
          </MapPlaceholder>
        </Panel>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Icon name="alertTriangle" className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-semibold text-slate-900">Risk Monitor</h2>
            <StatusBadge tone="warning" className="ml-auto">
              3 alerts
            </StatusBadge>
          </div>
          <AlertCard
            severity="critical"
            title="Presque Isle Pharmacy"
            badge="High risk"
            body="Traffic delay on I-90 (eastbound)."
            meta={[
              { label: 'ETA', value: '11:45 AM (+22m)' },
              { label: 'Driver', value: 'D. Kim' },
            ]}
            actions={[{ label: 'Reassign Stop', primary: true }, { label: 'Message Driver' }]}
          />
          <AlertCard
            severity="warning"
            title="Lakeview Clinic"
            badge="Medium risk"
            body="Tight time window (closes 1:00 PM)."
            actions={[{ label: 'Contact Driver' }, { label: 'Notify Customer' }]}
          />
          <AlertCard
            severity="low"
            title="Harbor Logistics"
            badge="Low risk"
            body="Minor weather on the bayfront (rain)."
          />
        </div>
      </div>

      {/* Fleet table + event stream */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel
          title="Fleet Status Overview"
          headerRight={
            <>
              <Button size="sm">
                <Icon name="filter" className="h-3.5 w-3.5" />
                Filter
              </Button>
              <Button size="sm">
                <Icon name="download" className="h-3.5 w-3.5" />
                Export
              </Button>
            </>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Status of all routes operating today"
            columns={[
              { key: 'code', header: 'Route ID' },
              { key: 'driver', header: 'Driver' },
              { key: 'truck', header: 'Truck' },
              { key: 'progress', header: 'Progress (stops)' },
              { key: 'efficiency', header: 'Efficiency', align: 'right' },
              { key: 'status', header: 'Status' },
            ]}
            rows={fleetRows}
          />
        </Panel>

        <Panel title="Event Stream">
          <ActivityFeed
            items={[
              {
                icon: 'users',
                tone: 'info',
                title: 'Driver Check-in',
                time: '10:52 AM',
                body: 'James Carter (Truck 27) started route ERP-127.',
              },
              {
                icon: 'zap',
                tone: 'success',
                title: 'Route Optimized',
                time: '10:48 AM',
                body: 'System recalculated ERP-112 around I-90 traffic.',
              },
              {
                icon: 'alertTriangle',
                tone: 'warning',
                title: 'Traffic Alert',
                time: '10:42 AM',
                body: <span className="text-amber-700">Congestion detected on I-90 eastbound.</span>,
              },
              {
                icon: 'checkCircle',
                tone: 'success',
                title: 'Stop Completed',
                time: '10:38 AM',
                body: 'Marcus Johnson delivered to Erie Dental Group (on time).',
              },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
