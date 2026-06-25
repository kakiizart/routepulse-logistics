import type { Metadata } from 'next';
import { loadFleetData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';
import { DashboardView } from './DashboardView';

export const metadata: Metadata = { title: 'Overview — RoutePulse' };

export default async function DashboardPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { liveRoutes, scheduledRoutes, kpis, overview, live } = await loadFleetData(session?.access_token);

  return (
    <DashboardView
      liveRoutes={liveRoutes}
      scheduledRoutes={scheduledRoutes}
      kpis={kpis}
      overview={overview}
      live={live}
    />
  );
}
