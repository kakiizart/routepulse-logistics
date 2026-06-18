import type { Metadata } from 'next';
import { BrandMark, Icon, type IconName } from '@/components/icons';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in — RoutePulse' };

const TRUST: { icon: IconName; label: string }[] = [
  { icon: 'shield', label: 'Secure access' },
  { icon: 'map', label: 'Real-time visibility' },
  { icon: 'trendUp', label: 'Optimization intelligence' },
];

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.05fr_1fr]">
        {/* Sign-in card */}
        <section className="rounded-lg border border-slate-200 bg-white p-8 shadow-card">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">RoutePulse</h1>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Last-mile logistics intelligence for dispatchers and drivers.
          </p>

          <LoginForm />
        </section>

        {/* Role info */}
        <div className="flex flex-col gap-5">
          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-navy-900">
                <Icon name="shield" className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Dispatcher / Admin</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage shipments, optimize routes, monitor drivers, and view high-level KPIs.
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Icon name="truck" className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Driver App</h2>
                <p className="mt-1 text-sm text-slate-500">
                  View assigned routes, navigate stops, update delivery status, and submit proof of
                  delivery.
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">Runs in the RoutePulse mobile app (Expo).</p>
          </article>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 px-1">
            {TRUST.map((t) => (
              <li key={t.label} className="flex items-center gap-2 text-sm text-slate-500">
                <Icon name={t.icon} className="h-4 w-4 text-slate-400" />
                {t.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
