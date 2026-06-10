/** Route-group loading skeleton shown while server components fetch from the API. */
export default function DispatcherLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page data">
      <div className="h-7 w-72 animate-pulse rounded bg-slate-200" />
      <div className="mt-2 h-4 w-96 animate-pulse rounded bg-slate-100" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white p-4">
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-16 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="h-[380px] animate-pulse rounded-lg border border-slate-200 bg-white" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
