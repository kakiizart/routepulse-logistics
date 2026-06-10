/** Sticky bottom action bar: status/summary on the left, actions on the right. */
export function ActionBar({
  left,
  children,
}: {
  left?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-6 mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white px-6 py-3 shadow-[0_-1px_3px_rgba(15,23,42,0.06)]">
      {left ? <div className="flex min-w-0 items-center gap-3 text-sm text-slate-600">{left}</div> : null}
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
