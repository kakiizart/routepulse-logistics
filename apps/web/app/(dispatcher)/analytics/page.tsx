import type { Metadata } from 'next';
import { ActionBar } from '@/components/ActionBar';
import { Button } from '@/components/Button';
import { BarChartPlaceholder, ChartCard, LineChartPlaceholder } from '@/components/ChartCard';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { InsightCard } from '@/components/InsightCard';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { driverById, kpi } from '@/lib/demo-data';

export const metadata: Metadata = { title: 'KPI Analytics — RoutePulse' };

/** 30-day aggregates (the single-day snapshot lives on the dashboard). */
const LEADERBOARD: {
  driverId: string;
  routes: number;
  onTimePct: number;
  milesSaved: number;
  score: number;
  status: string;
  scoreTone: BadgeTone;
  statusDot: string;
}[] = [
  { driverId: 'drv-sarah-chen', routes: 42, onTimePct: 96, milesSaved: 284, score: 94, status: 'Excellent', scoreTone: 'info', statusDot: 'bg-emerald-500' },
  { driverId: 'drv-marcus-johnson', routes: 39, onTimePct: 94, milesSaved: 251, score: 91, status: 'Strong', scoreTone: 'info', statusDot: 'bg-emerald-500' },
  { driverId: 'drv-david-kim', routes: 35, onTimePct: 91, milesSaved: 198, score: 88, status: 'On Track', scoreTone: 'neutral', statusDot: 'bg-blue-500' },
  { driverId: 'drv-elena-rodriguez', routes: 37, onTimePct: 89, milesSaved: 176, score: 84, status: 'Watch', scoreTone: 'warning', statusDot: 'bg-amber-500' },
  { driverId: 'drv-james-carter', routes: 31, onTimePct: 87, milesSaved: 142, score: 81, status: 'Needs Review', scoreTone: 'danger', statusDot: 'bg-red-500' },
];

/** Dates follow the demo operating day (2026-06-08), not the Oct-2023 Stitch dates. */
const ROUTE_PERFORMANCE = [
  { code: 'ERP-104', date: 'Jun 8', driverId: 'drv-marcus-johnson', planned: 46.4, actual: 40.2, stops: 18, late: 0, efficiencyPct: 94 },
  { code: 'ERP-112', date: 'Jun 8', driverId: 'drv-sarah-chen', planned: 68.5, actual: 56.1, stops: 24, late: 1, efficiencyPct: 88 },
  { code: 'ERP-118', date: 'Jun 7', driverId: 'drv-david-kim', planned: 26.9, actual: 22.8, stops: 12, late: 0, efficiencyPct: 91 },
  { code: 'ERP-121', date: 'Jun 7', driverId: 'drv-elena-rodriguez', planned: 58.4, actual: 51.7, stops: 22, late: 2, efficiencyPct: 84 },
];

const LATE_COLOR = (n: number) => (n === 0 ? 'text-emerald-600' : n === 1 ? 'text-amber-600' : 'text-red-600');

export default function AnalyticsPage() {
  const leaderboardRows = LEADERBOARD.map((d, i) => ({
    rank: <span className="font-bold text-slate-900">#{i + 1}</span>,
    driver: <span className="font-semibold text-slate-900">{driverById(d.driverId).fullName}</span>,
    score: <StatusBadge tone={d.scoreTone}>{d.score}</StatusBadge>,
    routes: d.routes,
    onTime: `${d.onTimePct}%`,
    miles: `${d.milesSaved} mi`,
    status: (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-700">
        <span className={`h-1.5 w-1.5 rounded-full ${d.statusDot}`} />
        {d.status}
      </span>
    ),
  }));

  const performanceRows = ROUTE_PERFORMANCE.map((r) => ({
    code: <span className="font-bold text-slate-900">{r.code}</span>,
    date: r.date,
    driver: driverById(r.driverId).fullName,
    miles: (
      <span>
        <s className="text-slate-400">{r.planned.toFixed(1)}</s>{' '}
        <span className="font-semibold text-emerald-600">{r.actual.toFixed(1)}</span>
      </span>
    ),
    stops: r.stops,
    late: <span className={`font-semibold ${LATE_COLOR(r.late)}`}>{r.late}</span>,
    efficiency: `${r.efficiencyPct}%`,
  }));

  return (
    <>
      <PageHeader
        title="Fleet Performance Analytics"
        description="Measure route efficiency, fuel savings, delivery reliability, and driver performance across fleet operations."
        actions={
          <Button>
            <Icon name="calendar" className="h-4 w-4" />
            Last 30 Days
            <Icon name="chevronRight" className="h-3.5 w-3.5 rotate-90" />
          </Button>
        }
      />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Total Deliveries" value="2,486" icon="truck" delta="+5.2%" deltaTone="positive" sub="vs last week" />
        <MetricCard label="On-Time Rate" value="93.2%" icon="clock" delta="+1.4%" deltaTone="positive" sub="vs last week" />
        <MetricCard label="Avg Route Efficiency" value="87%" icon="route" delta="+3.8%" deltaTone="positive" sub="vs last month" />
        <MetricCard label="Miles Saved" value="1,284" unit="mi" icon="trendUp" delta="+12.1%" deltaTone="positive" sub="vs last month" />
        <MetricCard label="Fuel Cost Saved" value="$2,186" icon="fuel" delta="+9.6%" deltaTone="positive" sub="vs last month" />
        <MetricCard
          variant="warning"
          label="Late Risk Reduced"
          value={`${kpi.lateRiskReductionPct}%`}
          icon="trendDown"
          delta="−8.4%"
          deltaTone="positive"
          sub="late-risk alerts"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <ChartCard
          title="On-Time Delivery Rate"
          headerRight={
            <div className="flex rounded-md border border-slate-200 p-0.5" role="group" aria-label="Chart granularity">
              {['Daily', 'Weekly', 'Monthly'].map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={g === 'Daily'}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    g === 'Daily' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          }
        >
          <p className="mb-3">
            <span className="block text-xs text-slate-500">Current Avg</span>
            <span className="tnum text-xl font-bold text-slate-900">93.2%</span>
          </p>
          <LineChartPlaceholder
            label="On-time delivery rate over the last 30 days, averaging 93.2 percent"
            points={[91.2, 92.4, 93.1, 94.0, 92.1, 95.6, 96.4, 93.8, 92.9, 94.6]}
            yLabels={['100%', '95%', '90%', '85%']}
            xLabels={['May 11', 'May 18', 'May 25', 'Jun 1', 'Jun 8']}
          />
        </ChartCard>

        <ChartCard title="Miles Saved by Week">
          <div className="mb-3 flex items-baseline justify-between">
            <p>
              <span className="block text-xs text-slate-500">Total Saved</span>
              <span className="tnum text-xl font-bold text-slate-900">1,284 mi</span>
            </p>
            <p className="text-right">
              <span className="block text-xs text-slate-500">Fuel Savings</span>
              <span className="tnum text-xl font-bold text-emerald-600">$2,186</span>
            </p>
          </div>
          <BarChartPlaceholder
            label="Miles saved per week over the last four weeks"
            bars={[
              { label: 'Week 1', value: 268 },
              { label: 'Week 2', value: 312 },
              { label: 'Week 3', value: 420, highlight: true },
              { label: 'Week 4', value: 284 },
            ]}
          />
        </ChartCard>
      </div>

      {/* Tables */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel
          title="Driver Efficiency Leaderboard"
          headerRight={
            <button type="button" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
              View All
            </button>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Driver efficiency leaderboard for the last 30 days"
            columns={[
              { key: 'rank', header: 'Rank' },
              { key: 'driver', header: 'Driver' },
              { key: 'score', header: 'Score' },
              { key: 'routes', header: 'Routes', align: 'right' },
              { key: 'onTime', header: 'On-Time', align: 'right' },
              { key: 'miles', header: 'Miles Saved', align: 'right' },
              { key: 'status', header: 'Status' },
            ]}
            rows={leaderboardRows}
          />
        </Panel>

        <Panel
          title="Route Performance"
          headerRight={
            <Button size="sm">
              <Icon name="filter" className="h-3.5 w-3.5" />
              Filter
            </Button>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Planned versus actual performance for recent routes"
            columns={[
              { key: 'code', header: 'Route ID' },
              { key: 'date', header: 'Date' },
              { key: 'driver', header: 'Driver' },
              { key: 'miles', header: 'Planned / Actual (mi)', align: 'right' },
              { key: 'stops', header: 'Stops', align: 'right' },
              { key: 'late', header: 'Late Stops', align: 'right' },
              { key: 'efficiency', header: 'Efficiency', align: 'right' },
            ]}
            rows={performanceRows}
          />
        </Panel>
      </div>

      {/* Insights */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InsightCard tone="info" icon="star" title="Best Performing Route">
          <strong>ERP-104</strong> saved 6.2 miles and completed all stops on time.
        </InsightCard>
        <InsightCard tone="danger" icon="alertTriangle" title="Most Common Delay Reason">
          <strong>Traffic congestion</strong> caused 41% of late-risk alerts this month.
        </InsightCard>
        <InsightCard tone="accent" icon="fuel" title="Highest Fuel Savings Day">
          <strong>May 28</strong> saved an estimated $312 in fuel costs.
        </InsightCard>
        <InsightCard tone="neutral" icon="lightbulb" title="Suggested Optimization">
          Rebalance downtown routes between <strong>Truck 12</strong> and <strong>Truck 21</strong>{' '}
          to reduce time-window risk.
        </InsightCard>
      </div>

      <ActionBar>
        <Button>
          <Icon name="download" className="h-4 w-4" />
          Export CSV
        </Button>
        <Button>
          <Icon name="file" className="h-4 w-4" />
          Generate Monthly Report
        </Button>
        <Button variant="primary">
          <Icon name="share" className="h-4 w-4" />
          Share with Operations Team
        </Button>
      </ActionBar>
    </>
  );
}
