import type { BadgeTone } from './StatusBadge';

const FILLS: Record<BadgeTone, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-blue-500',
  neutral: 'bg-slate-400',
};

export function ProgressBar({
  value,
  tone = 'success',
  className = '',
}: {
  /** 0–100 */
  value: number;
  tone?: BadgeTone;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}
    >
      <div className={`h-full rounded-full ${FILLS[tone]}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}
