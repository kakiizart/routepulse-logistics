import type { Metadata } from 'next';
import { SAMPLE_DRIVERS, SAMPLE_ROUTES } from '@routepulse/shared';
import type { DriverStatus } from '@routepulse/shared';
import { Button } from '@/components/Button';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { getDrivers, getRoutes } from '@/lib/api-client';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Drivers — RoutePulse' };

const STATUS_LABEL: Record<DriverStatus, string> = {
  on_route: 'On Route',
  available: 'Available',
  on_break: 'On Break',
  off_duty: 'Off Duty',
};

const STATUS_TONE: Record<DriverStatus, BadgeTone> = {
  on_route: 'info',
  available: 'success',
  on_break: 'warning',
  off_duty: 'neutral',
};

const ON_TIME_COLOR = (pct: number) =>
  pct >= 93 ? 'text-emerald-600' : pct >= 88 ? 'text-amber-600' : 'text-red-600';

export default async function DriversPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const token = session?.access_token;

  let drivers = SAMPLE_DRIVERS;
  let routes = SAMPLE_ROUTES;
  let live = false;

  try {
    [drivers, routes] = await Promise.all([getDrivers(token), getRoutes(token)]);
    live = true;
  } catch {
    // fall back to bundled demo data
  }

  // Map driverId → in-progress route code for the "Active Route" column
  const activeRouteByDriver = new Map<string, string>();
  for (const route of routes) {
    if (route.status === 'in_progress' && !activeRouteByDriver.has(route.driverId)) {
      activeRouteByDriver.set(route.driverId, route.code);
    }
  }

  const onRoute = drivers.filter((d) => d.status === 'on_route').length;
  const available = drivers.filter((d) => d.status === 'available').length;
  const offDuty = drivers.filter((d) => d.status === 'off_duty' || d.status === 'on_break').length;
  const fleetPct =
    drivers.length > 0 ? Math.round((onRoute / drivers.length) * 100) : 0;

  const tableRows = drivers.map((driver) => {
    const routeCode = activeRouteByDriver.get(driver.id);
    return {
      name: <span className="font-semibold text-slate-900">{driver.fullName}</span>,
      email: <span className="text-slate-500">{driver.email}</span>,
      status: (
        <StatusBadge tone={STATUS_TONE[driver.status]}>
          {STATUS_LABEL[driver.status]}
        </StatusBadge>
      ),
      route: routeCode ? (
        <span className="font-mono font-semibold text-slate-900">{routeCode}</span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
      onTime: (
        <span className={`font-semibold ${ON_TIME_COLOR(driver.onTimeRatePct)}`}>
          {driver.onTimeRatePct.toFixed(1)}%
        </span>
      ),
      stopsHr: (
        <span className="font-semibold text-slate-900">
          {driver.avgStopsPerHour.toFixed(1)}
        </span>
      ),
    };
  });

  return (
    <>
      <PageHeader
        title="Drivers"
        description="Monitor driver status, assigned routes, and 30-day performance metrics across the fleet."
        actions={
          <Button variant="primary">
            <Icon name="plus" className="h-4 w-4" />
            Add Driver
          </Button>
        }
      />

      <DataSourceNotice live={live} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Drivers" value={String(drivers.length)} icon="users" />
        <MetricCard
          label="On Route"
          value={String(onRoute)}
          icon="truck"
          delta={`${fleetPct}% of fleet`}
          deltaTone="neutral"
        />
        <MetricCard label="Available" value={String(available)} icon="checkCircle" />
        <MetricCard label="Off Duty / Break" value={String(offDuty)} icon="clock" />
      </div>

      <Panel
        title="All Drivers"
        icon={<Icon name="users" className="h-5 w-5 text-slate-400" />}
        headerRight={
          <Button size="sm">
            <Icon name="filter" className="h-3.5 w-3.5" />
            Filter
          </Button>
        }
        bodyClassName=""
      >
        {drivers.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Icon name="users" className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-500">No drivers yet</p>
            <p className="text-xs text-slate-400">
              Add your first driver to start assigning routes.
            </p>
          </div>
        ) : (
          <DataTable
            caption="All drivers in the organization with status and performance metrics"
            columns={[
              { key: 'name', header: 'Name' },
              { key: 'email', header: 'Email' },
              { key: 'status', header: 'Status' },
              { key: 'route', header: 'Active Route' },
              { key: 'onTime', header: 'On-Time Rate', align: 'right' },
              { key: 'stopsHr', header: 'Stops / hr', align: 'right' },
            ]}
            rows={tableRows}
          />
        )}
      </Panel>
    </>
  );
}
