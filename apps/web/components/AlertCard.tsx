import { Button } from './Button';
import { StatusBadge, type BadgeTone } from './StatusBadge';

export type AlertSeverity = 'critical' | 'warning' | 'low';

const BORDERS: Record<AlertSeverity, string> = {
  critical: 'border-l-red-500',
  warning: 'border-l-amber-500',
  low: 'border-l-slate-300',
};

const BADGE_TONE: Record<AlertSeverity, BadgeTone> = {
  critical: 'danger',
  warning: 'warning',
  low: 'neutral',
};

export function AlertCard({
  severity,
  title,
  badge,
  body,
  meta,
  actions,
  onAction,
}: {
  severity: AlertSeverity;
  title: string;
  badge: string;
  body: React.ReactNode;
  /** Optional label/value pairs (e.g. ETA / Driver). */
  meta?: { label: string; value: string }[] | undefined;
  actions?: { label: string; primary?: boolean }[] | undefined;
  onAction?: ((label: string) => void) | undefined;
}) {
  return (
    <article
      className={`rounded-lg border border-slate-200 border-l-4 bg-white p-4 shadow-card ${BORDERS[severity]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <StatusBadge tone={BADGE_TONE[severity]}>{badge}</StatusBadge>
      </div>
      <p
        className={`mt-1.5 text-sm ${severity === 'critical' ? 'text-red-700' : severity === 'warning' ? 'text-amber-700' : 'text-slate-600'}`}
      >
        {body}
      </p>
      {meta?.length ? (
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {meta.map((m) => (
            <div key={m.label} className="rounded bg-slate-50 px-2.5 py-1.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {m.label}
              </dt>
              <dd className="tnum text-xs font-semibold text-slate-800">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {actions?.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((a) => (
            <Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'ghost'} onClick={() => onAction?.(a.label)}>
              {a.label}
            </Button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
