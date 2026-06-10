/** White Level-1 card with an optional header row — the base surface for tables/lists. */
export function Panel({
  title,
  icon,
  subtitle,
  headerRight,
  children,
  className = '',
  bodyClassName = '',
}: {
  title?: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white shadow-card ${className}`}>
      {title ? (
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            {icon}
            {title}
          </h2>
          {subtitle ? <span className="text-sm text-slate-400">{subtitle}</span> : null}
          {headerRight ? <div className="ml-auto flex items-center gap-2">{headerRight}</div> : null}
        </header>
      ) : null}
      <div className={bodyClassName || 'p-5'}>{children}</div>
    </section>
  );
}
