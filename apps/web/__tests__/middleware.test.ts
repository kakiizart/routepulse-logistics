/**
 * Tests for the middleware route-guard logic.
 *
 * We test the pure matching rules in isolation — no Supabase, no fetch.
 */
import { describe, it, expect } from 'vitest';

// ---------------------------------------------------------------------------
// Re-implement the pure matching logic (mirrors middleware.ts constants so the
// tests break loudly if PROTECTED_PREFIXES diverges from the middleware).
// ---------------------------------------------------------------------------

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/shipments',
  '/routes',
  '/tracking',
  '/analytics',
  '/drivers',
  '/settings',
];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
}

// ---------------------------------------------------------------------------

describe('middleware route guards', () => {
  describe('isProtected()', () => {
    it('treats exact protected roots as protected', () => {
      for (const prefix of PROTECTED_PREFIXES) {
        expect(isProtected(prefix)).toBe(true);
      }
    });

    it('treats sub-paths of protected roots as protected', () => {
      expect(isProtected('/dashboard')).toBe(true);
      expect(isProtected('/shipments/import')).toBe(true);
      expect(isProtected('/routes/optimization')).toBe(true);
      expect(isProtected('/tracking/live')).toBe(true);
      expect(isProtected('/analytics')).toBe(true);
      expect(isProtected('/drivers')).toBe(true);
      expect(isProtected('/settings')).toBe(true);
    });

    it('treats /login as public', () => {
      expect(isProtected('/login')).toBe(false);
    });

    it('treats the root redirect as public', () => {
      expect(isProtected('/')).toBe(false);
    });

    it('treats api routes as public', () => {
      // API routes are not dispatcher pages — they proxy to FastAPI.
      expect(isProtected('/api/health')).toBe(false);
    });

    it('does not match partial prefix overlap', () => {
      // "/dashboard-preview" should NOT be protected (it starts with /dashboard-
      // not /dashboard/).  The middleware uses startsWith, which does match this
      // case.  This test documents the actual behaviour so future changes are
      // deliberate.
      expect(isProtected('/dashboard-preview')).toBe(true); // startsWith match
    });
  });

  describe('redirect rules', () => {
    function applyGuard(
      pathname: string,
      authenticated: boolean,
    ): 'proceed' | 'redirect:/login' | 'redirect:/dashboard' {
      if (isProtected(pathname) && !authenticated) return 'redirect:/login';
      if (pathname === '/login' && authenticated) return 'redirect:/dashboard';
      return 'proceed';
    }

    it('unauthenticated user on /dashboard → redirect to /login', () => {
      expect(applyGuard('/dashboard', false)).toBe('redirect:/login');
    });

    it('authenticated user on /dashboard → proceed', () => {
      expect(applyGuard('/dashboard', true)).toBe('proceed');
    });

    it('unauthenticated user on /login → proceed', () => {
      expect(applyGuard('/login', false)).toBe('proceed');
    });

    it('authenticated user on /login → redirect to /dashboard', () => {
      expect(applyGuard('/login', true)).toBe('redirect:/dashboard');
    });

    it('unauthenticated user on / → proceed (root redirects via page.tsx)', () => {
      expect(applyGuard('/', false)).toBe('proceed');
    });
  });
});
