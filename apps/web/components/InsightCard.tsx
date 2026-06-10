import { Icon, type IconName } from './icons';

type InsightTone = 'info' | 'danger' | 'accent' | 'neutral';

const TONES: Record<InsightTone, { card: string; title: string }> = {
  info: { card: 'border-blue-100 bg-blue-50', title: 'text-blue-800' },
  danger: { card: 'border-red-100 bg-red-50', title: 'text-red-800' },
  accent: { card: 'border-indigo-100 bg-indigo-50', title: 'text-indigo-800' },
  neutral: { card: 'border-slate-200 bg-slate-50', title: 'text-slate-700' },
};

/** Tinted analytics callout (best route, common delay reason, …). */
export function InsightCard({
  tone,
  icon,
  title,
  children,
}: {
  tone: InsightTone;
  icon: IconName;
  title: string;
  children: React.ReactNode;
}) {
  const t = TONES[tone];
  return (
    <article className={`rounded-lg border p-4 ${t.card}`}>
      <h3 className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] ${t.title}`}>
        <Icon name={icon} className="h-4 w-4" />
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{children}</p>
    </article>
  );
}
