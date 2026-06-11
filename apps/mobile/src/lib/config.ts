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
 * The demo driver this app "logs in" as (auth lands in a later phase). The
 * driver id is resolved by name at startup so it works against both fixture
 * slugs (`drv-marcus-johnson`) and seeded Postgres UUIDs.
 */
export const DEMO_DRIVER_NAME = 'Marcus Johnson';
