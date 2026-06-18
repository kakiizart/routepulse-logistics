import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { createServerClient } from '@/lib/supabase/server';

export default async function DispatcherLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerClient();

  // When Supabase is not configured, auth_enabled=false on the backend handles
  // security — allow the page to render so the UI remains fully usable in dev.
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect('/login');
  }

  return <AppShell>{children}</AppShell>;
}
