import { Icon, type IconName } from './icons';

export interface ActivityItem {
  title: string;
  time: string;
  body: React.ReactNode;
  icon: IconName;
  tone?: 'info' | 'success' | 'warning';
}

const ICON_TONES = {
  info: 'bg-blue-50 text-blue-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
} as const;

/** Vertical timeline of dispatch events (icon tiles + tabular timestamps). */
export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="relative space-y-5">
      {items.map((item, i) => (
        <li key={i} className="relative flex gap-3 pl-0">
          {i < items.length - 1 ? (
            <span aria-hidden className="absolute left-[15px] top-9 h-[calc(100%-16px)] w-px bg-slate-200" />
          ) : null}
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${ICON_TONES[item.tone ?? 'info']}`}
          >
            <Icon name={item.icon} className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              <time className="tnum shrink-0 text-xs text-slate-400">{item.time}</time>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">{item.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Compact mono-timestamp variant for live telemetry feeds. */
export function LiveFeed({ items }: { items: { time: string; body: React.ReactNode }[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm">
          <time className="tnum shrink-0 font-medium text-slate-400">{item.time}</time>
          <span className="text-slate-700">{item.body}</span>
        </li>
      ))}
    </ol>
  );
}
