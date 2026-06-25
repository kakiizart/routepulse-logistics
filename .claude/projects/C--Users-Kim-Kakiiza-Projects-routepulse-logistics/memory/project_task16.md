---
name: project-task16-auth
description: Task 16 multi-part auth implementation — 16A (FastAPI JWT) done, 16B (Next.js dispatcher auth) done, 16C (Expo driver auth + hardening) pending
metadata:
  type: project
---

Task 16B (Next.js dispatcher auth) is complete and uncommitted in the working tree.

**Files created:**
- `apps/web/lib/supabase/server.ts` — server-side Supabase client (cookie-based)
- `apps/web/lib/supabase/client.ts` — browser-side Supabase client (singleton)
- `apps/web/middleware.ts` — Next.js Edge middleware: session refresh, redirect unauthenticated → /login, redirect authenticated away from /login
- `apps/web/lib/auth-context.tsx` — AuthProvider (client component), useAuth() hook — provides session, user, token, signOut
- `apps/web/app/login/LoginForm.tsx` — client component: calls supabase.auth.signInWithPassword, shows error state
- `apps/web/__tests__/middleware.test.ts` — unit tests for route-guard matching logic
- `apps/web/__tests__/api-client.test.ts` — unit tests for JWT token forwarding in fetch calls
- `apps/web/vitest.config.ts` — Vitest config

**Files modified:**
- `apps/web/lib/config.ts` — added SUPABASE_URL, SUPABASE_ANON_KEY exports
- `apps/web/.env.example` — added NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
- `apps/web/lib/api-client.ts` — all fetch functions accept optional `token?: string`, forwarded as Authorization: Bearer header
- `apps/web/lib/live-data.ts` — loadFleetData(token?), loadImportData(token?) pass token through
- `apps/web/app/layout.tsx` — wraps with AuthProvider (initialSession from server)
- `apps/web/app/(dispatcher)/layout.tsx` — server-side getUser() check, redirect to /login if none
- `apps/web/app/login/page.tsx` — now server component wrapper with LoginForm child
- `apps/web/app/(dispatcher)/*/page.tsx` — all 4 pages get session token and pass to loaders
- `apps/web/components/TopBar.tsx` — 'use client', shows real user name/email, sign-out button (logOut icon)
- `apps/web/components/icons.tsx` — added logOut icon
- `apps/web/components/ImportWorkbench.tsx` — useAuth() token passed to uploadShipmentManifest
- `apps/web/components/OptimizationWorkbench.tsx` — useAuth() token passed to createOptimizationJob/saveOptimizationJob
- `apps/web/components/LiveTrackingBoard.tsx` — useAuth() token via tokenRef passed to getFleetTracking REST call
- `apps/web/package.json` — added @supabase/supabase-js, @supabase/ssr, vitest, test script

**Why:** Do not commit — task says not to. 16C (Expo driver auth + security hardening) is the next task.

**How to apply:** WebSocket auth (dispatchTrackingWsUrl) is NOT yet secured — it's for 16C/hardening.
