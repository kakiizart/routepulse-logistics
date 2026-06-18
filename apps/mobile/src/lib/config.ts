/**
 * Runtime configuration sourced from environment variables.
 *
 * Expo inlines `EXPO_PUBLIC_*` vars into the JS bundle at build time. The
 * `localhost` default works for the iOS simulator / Android emulator / web
 * preview running on the same machine as the API. **On a physical phone
 * (Expo Go), `localhost` is the phone itself** — set the PC's LAN IP in
 * `.env.local` instead, e.g. `EXPO_PUBLIC_API_BASE_URL=http://192.168.1.70:8000`.
 */

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000'
).replace(/\/$/, '');

/** Per-request timeout. Fail fast so screens fall back to demo data quickly. */
export const API_TIMEOUT_MS = 4_000;

/**
 * The demo driver this app "logs in" as in dev-bypass mode (AUTH_ENABLED=false).
 * The driver id is resolved by name at startup so it works against both fixture
 * slugs (`drv-marcus-johnson`) and seeded Postgres UUIDs.
 */
export const DEMO_DRIVER_NAME = 'Marcus Johnson';

/** Supabase project URL — must match the web app and backend. */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';

/** Supabase anon/public key — safe to bundle in the app. */
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * Set `EXPO_PUBLIC_AUTH_ENABLED=false` to bypass Supabase auth entirely.
 * Mirrors the backend `AUTH_ENABLED=false` pattern for local dev / seed data.
 * In this mode the login screen is skipped and demo data is used directly.
 */
export const AUTH_ENABLED = process.env.EXPO_PUBLIC_AUTH_ENABLED !== 'false';

// Production guard: warn loudly (dev) or throw (prod) if Supabase vars are
// absent when auth is required. Catches misconfigured EAS builds early.
if (AUTH_ENABLED) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    const msg =
      '[RoutePulse] EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are not set. ' +
      'Driver sign-in will fail. Set EXPO_PUBLIC_AUTH_ENABLED=false to bypass in local dev.';
    if (__DEV__) {
      console.warn(msg);
    } else {
      throw new Error(msg);
    }
  }
}
