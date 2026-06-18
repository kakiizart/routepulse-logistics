/** Runtime configuration sourced from environment variables. */

/**
 * FastAPI base URL. NEXT_PUBLIC_ so the same value works in server components
 * today and in client components later (live tracking, Phase 6).
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000'
).replace(/\/$/, '');

/** Per-request timeout. Fail fast so pages fall back to demo data quickly. */
export const API_TIMEOUT_MS = 3_000;

/**
 * Mapbox public access token (pk.…). Empty string means "no token": map
 * components render the static RoutePulse demo map instead of Mapbox GL.
 */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

/** Supabase project URL — required for auth. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';

/** Supabase anon/public key — safe to expose in the browser. */
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
