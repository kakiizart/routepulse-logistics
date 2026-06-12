// L14 analytics load — stresses the dashboard analytics endpoints, which
// aggregate across shipments, routes, and drivers and are the heaviest read
// queries in the API:
//
//   GET /api/v1/analytics/kpis
//   GET /api/v1/analytics/overview
//
// (driver-leaderboard and route-performance endpoints do not exist yet; add
// them here when they land.)
//
//   pnpm load:analytics
//   k6 run tests/load/k6/analytics-load.test.js

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, jsonBody } from './lib.js';

export const options = {
  scenarios: {
    analytics: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '30s', target: 10 },
        { duration: '1m', target: 10 },
        { duration: '30s', target: 30 },
        { duration: '1m', target: 30 },
        { duration: '30s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<700'],
  },
};

export default function () {
  const kpis = http.get(`${API}/analytics/kpis`, { tags: { name: 'analytics_kpis' } });
  check(kpis, {
    'kpis: status 200': (r) => r.status === 200,
    'kpis: JSON body': (r) => jsonBody(r) !== null,
  });

  const overview = http.get(`${API}/analytics/overview`, { tags: { name: 'analytics_overview' } });
  check(overview, {
    'overview: status 200': (r) => r.status === 200,
    'overview: JSON body': (r) => jsonBody(r) !== null,
  });

  sleep(1);
}
