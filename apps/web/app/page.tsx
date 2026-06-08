import { APP_NAME, FLEET_HQ } from '@routepulse/shared';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 p-8">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-[0.3em] text-accent">Phase 0 — Foundation</p>
        <h1 className="text-4xl font-semibold">{APP_NAME}</h1>
        <p className="text-base text-foreground/70">
          Last-mile logistics intelligence for {FLEET_HQ.city}, {FLEET_HQ.state}. Dispatcher web,
          driver mobile, FastAPI backend, OR-Tools route optimization, live fleet tracking.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card title="Dispatcher dashboard" status="planned" detail="Phase 3" />
        <Card title="Shipment import" status="planned" detail="Phase 3" />
        <Card title="Route optimization" status="planned" detail="Phase 5 — OR-Tools" />
        <Card title="Live fleet tracking" status="planned" detail="Phase 6 — WebSockets + Redis" />
      </section>

      <footer className="text-xs text-foreground/40">
        Backend health: <code className="text-foreground/70">GET http://localhost:8000/health</code>
      </footer>
    </main>
  );
}

function Card({
  title,
  status,
  detail,
}: {
  title: string;
  status: 'planned' | 'in-progress' | 'done';
  detail: string;
}) {
  const badge = {
    planned: 'bg-foreground/10 text-foreground/60',
    'in-progress': 'bg-amber-500/20 text-amber-300',
    done: 'bg-emerald-500/20 text-emerald-300',
  }[status];

  return (
    <div className="rounded-lg border border-foreground/10 bg-foreground/[0.02] p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">{title}</h2>
        <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${badge}`}>{status}</span>
      </div>
      <p className="mt-2 text-xs text-foreground/50">{detail}</p>
    </div>
  );
}
