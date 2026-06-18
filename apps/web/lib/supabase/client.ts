import { createBrowserClient } from '@supabase/ssr';

/**
 * Returns a Supabase browser client, or null when the env vars are not
 * configured (local dev without a Supabase project). Callers must handle null.
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createBrowserClient(url, key);
}
