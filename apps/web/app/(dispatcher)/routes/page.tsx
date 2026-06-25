import type { Metadata } from 'next';
import { SAMPLE_DRIVERS, SAMPLE_ROUTES } from '@routepulse/shared';
import type { RouteStatus } from '@routepulse/shared';
import { ButtonLink } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { getDrivers, getRoutes } from '@/lib/api-client';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Routes — RoutePulse' };

const STATUS_LABEL: Record<RouteStatus, string> = {
  draft: 'Draft',
  optimized: 'Optimized',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_TONE: Record<RouteStatus, BadgeTone> = {
  draft: 'neutral',
  optimized: 'info',
  assigned: 'warning',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'neutral',
};

export default async function RoutesPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const token = session?.access_token;

  let routes = SAMPLE_ROUTES;
  let drivers = SAMPLE_DRIVERS;
  let live = false;

  try {
    [routes, drivers] = await Promise.all([getRoutes(token), getDrivers(token)]);
    live = true;
  } catch {
    // fall back to bundled demo data
  }

  const driverMap = new Map(drivers.map((d) => [d.id, d.fullName]));

  const active = routes.filter((r) => r.status === 'in_progress').length;
  const completed = routes.filter((r) => r.status === 'completed').length;
  const pending = routes.filter((r) =>
    (r.status as string) === 'assigned' ||
    (r.status as string) === 'draft' ||
    (r.status as string) === 'optimized',
  ).length;
  const totalMiles = routes.reduce((s, r) => s + r.totalDistanceMi, 0);

  const tableRows = routes.map((route) => {
    const driverName = driverMap.get(route.driverId);
    return {
      code: <span className="font-mono font-semibold text-slate-900">{route.code}</span>,
      driver: driverName ? (
        <span className="text-slate-700">{driverName}</span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
      status: (
        <StatusBadge tone={STATUS_TONE[route.status]}>
          {STATUS_LABEL[route.status]}
        </StatusBadge>
      ),
      stops: <span className="font-semibold text-slate-900">{route.stops.length}</span>,
      distance: (
        <span className="font-semibold text-slate-900">
          {route.totalDistanceMi.toFixed(1)} mi
        </span>
      ),
    };
  });

  return (
    <>
      <PageHeader
        title="Routes"
        description="View and manage today's dispatch routes. Use the optimizer to generate efficient delivery plans."
        actions={
          <ButtonLink href="/routes/optimization" variant="primary">
            <Icon name="zap" className="h-4 w-4" />
            Optimize Routes
          </ButtonLink>
        }
      />

      <DataSourceNotice live={live} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Routes" value={String(routes.length)} icon="route" />
        <MetricCard label="Active" value={String(active)} icon="truck" />
        <MetricCard label="Completed" value={String(completed)} icon="checkCircle" />
        <MetricCard
          label="Pending"
          value={String(pending)}
          icon="clock"
          delta={`${totalMiles.toFixed(0)} mi total`}
          deltaTone="neutral"
        />
      </div>

      <Panel
        title="All Routes"
        icon={<Icon name="route" className="h-5 w-5 text-slate-400" />}
        bodyClassName=""
      >
        {routes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Icon name="route" className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-500">No routes yet</p>
            <p className="text-xs text-slate-400">
              Run the optimizer to generate delivery routes.
            </p>
          </div>
        ) : (
          <DataTable
            caption="All dispatch routes with driver assignment, status, and distance"
            columns={[
              { key: 'code', header: 'Route ID' },
              { key: 'driver', header: 'Driver' },
              { key: 'status', header: 'Status' },
              { key: 'stops', header: 'Stops', align: 'right' },
              { key: 'distance', header: 'Est. Distance', align: 'right' },
            ]}
            rows={tableRows}
          />
        )}
      </Panel>
    </>
  );
}
