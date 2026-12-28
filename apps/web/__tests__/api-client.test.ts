/**
 * Tests for api-client.ts — specifically that the JWT token is forwarded
 * correctly in the Authorization header, and that unauthenticated calls omit it.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Isolate the module from actual HTTP + env
// ---------------------------------------------------------------------------

vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://test-api');

// We need to import the module AFTER stubbing env, so use dynamic import.
async function loadApiClient() {
  // Force module re-evaluation on every test block by clearing the module cache.
  vi.resetModules();
  return import('@/lib/api-client');
}

// ---------------------------------------------------------------------------

describe('api-client token forwarding', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  const successResponse = { status: 200, ok: true, json: async () => [] } as unknown as Response;

  beforeEach(() => {
    fetchSpy = vi.fn().mockResolvedValue(successResponse);
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('includes Authorization header when a token is provided', async () => {
    const { getDrivers } = await loadApiClient();
    await getDrivers('test-jwt-token');

    const [, init] = fetchSpy.mock.calls[0]!;
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer test-jwt-token',
    });
  });

  it('omits Authorization header when no token is provided', async () => {
    const { getDrivers } = await loadApiClient();
    await getDrivers();

    const [, init] = fetchSpy.mock.calls[0]!;
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers['Authorization']).toBeUndefined();
  });

  it('forwards token on POST endpoints (createOptimizationJob)', async () => {
    const okResponse = {
      status: 200,
      ok: true,
      json: async () => ({ jobId: '123', status: 'completed', routes: [], solverStatus: {} }),
    } as unknown as Response;
    fetchSpy.mockResolvedValue(okResponse);

    const { createOptimizationJob } = await loadApiClient();
    await createOptimizationJob({}, 'post-token');

    const [, init] = fetchSpy.mock.calls[0]!;
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer post-token',
    });
  });

  it('hits the correct API base URL', async () => {
    const { getVehicles } = await loadApiClient();
    await getVehicles();

    const [url] = fetchSpy.mock.calls[0]!;
    expect(url as string).toContain('http://test-api');
  });
});

describe('dispatchTrackingWsUrl', () => {
  it('passes the dispatcher token as ?token= so the API can authorize the socket', async () => {
    const { dispatchTrackingWsUrl } = await loadApiClient();
    expect(dispatchTrackingWsUrl('abc.def+ghi')).toBe(
      'ws://test-api/api/v1/ws/dispatch/live-tracking?token=abc.def%2Bghi',
    );
  });

  it('omits the query string when there is no token (local demo mode)', async () => {
    const { dispatchTrackingWsUrl } = await loadApiClient();
    expect(dispatchTrackingWsUrl()).toBe('ws://test-api/api/v1/ws/dispatch/live-tracking');
    expect(dispatchTrackingWsUrl(null)).toBe('ws://test-api/api/v1/ws/dispatch/live-tracking');
  });
});
