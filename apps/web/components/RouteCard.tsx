import { Button } from './Button';
import { Icon } from './icons';
import { StatusBadge, type BadgeTone } from './StatusBadge';

/** Optimized-route result card for the Route Optimization rail. */
export function RouteCard({
  code,
  driver,
  vehicle,
  stops,
  miles,
  efficiencyPct,
  status,
  statusTone,
}: {
  code: string;
  driver: string;
  vehicle: string;
  stops: number;
  miles: number;
  efficiencyPct: number;
  status: string;
  statusTone: BadgeTone;
}) {
  const efficiencyColor =
    efficiencyPct >= 90 ? 'text-emerald-600' : efficiencyPct >= 85 ? 'text-amber-600' : 'text-red-600';

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <h3 className="tnum text-sm font-bold text-slate-900">{code}</h3>
        <StatusBadge tone={statusTone}>{status}</StatusBadge>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">
        {driver} • {vehicle}
      </p>
      <div className="tnum mt-3 flex items-center gap-4 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Icon name="mapPin" className="h-3.5 w-3.5 text-slate-400" />
          {stops} stops
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="route" className="h-3.5 w-3.5 text-slate-400" />
          {miles.toFixed(1)} mi
        </span>
      </div>
      <p className={`tnum mt-2 inline-flex items-center gap-1 text-xs font-semibold ${efficiencyColor}`}>
        <Icon name="zap" className="h-3.5 w-3.5" />
        {efficiencyPct}% efficiency
      </p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" className="flex-1">
          Details
        </Button>
        <Button size="sm" variant="primary" className="flex-1">
          Assign
        </Button>
      </div>
    </article>
  );
}
