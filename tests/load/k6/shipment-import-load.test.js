// L14 shipment CSV import load — exercises POST /api/v1/shipments/import with
// the three manifests from docs/sample-data/:
//
//   valid_csv    10 clean rows         -> all rows valid, no errors
//   invalid_csv  rows with bad fields  -> 200 validation response, never a crash
//   demo_124     124-stop demo day     -> the heavy realistic manifest
//
// Validation-only by default: rows are parsed and checked but NOT written to
// the database. Set -e PERSIST=true to exercise the ?persist=true path (this
// writes customers + shipments — only do it against a disposable database).
//
//   pnpm load:shipments
//   k6 run tests/load/k6/shipment-import-load.test.js

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, jsonBody } from './lib.js';

const PERSIST = __ENV.PERSIST === 'true';
const IMPORT_URL = `${API}/shipments/import${PERSIST ? '?persist=true' : ''}`;

// open() resolves relative to this script at init time, once per VU.
const VALID_CSV = open('../../../docs/sample-data/routepulse-valid-shipments.csv');
const INVALID_CSV = open('../../../docs/sample-data/routepulse-invalid-shipments.csv');
const DEMO_124_CSV = open('../../../docs/sample-data/routepulse-124-stop-demo.csv');

export const options = {
  scenarios: {
    valid_csv: {
      executor: 'constant-vus',
      exec: 'importValid',
      vus: 5,
      duration: '1m',
    },
    invalid_csv: {
      executor: 'constant-vus',
      exec: 'importInvalid',
      vus: 2,
      duration: '1m',
    },
    demo_124: {
      executor: 'constant-vus',
      exec: 'importDemo124',
      vus: 3,
      duration: '1m',
    },
  },
  thresholds: {
    // Clean manifests must validate without server errors.
    'http_req_failed{scenario:valid_csv}': ['rate<0.01'],
    // The 124-stop demo manifest is the heavy path: p95 under 2 s.
    'http_req_duration{scenario:demo_124}': ['p(95)<2000'],
    // Invalid rows must come back as a structured validation response (the
    // checks assert 200 + reviewRows > 0), never as a 5xx crash.
    'checks{scenario:invalid_csv}': ['rate>0.99'],
    checks: ['rate>0.99'],
  },
};

function upload(content, filename, name) {
  return http.post(
    IMPORT_URL,
    { file: http.file(content, filename, 'text/csv') },
    { tags: { name } },
  );
}

export function importValid() {
  const res = upload(VALID_CSV, 'routepulse-valid-shipments.csv', 'import_valid');
  check(res, {
    'valid: status 200': (r) => r.status === 200,
    'valid: all rows clean': (r) => {
      const body = jsonBody(r);
      return (
        body !== null && body.summary.validRows === body.summary.totalRows && body.rows.length > 0
      );
    },
  });
  sleep(1);
}

export function importInvalid() {
  const res = upload(INVALID_CSV, 'routepulse-invalid-shipments.csv', 'import_invalid');
  check(res, {
    'invalid: status 200 (validation response, not a crash)': (r) => r.status === 200,
    'invalid: rows flagged for review': (r) => {
      const body = jsonBody(r);
      return body !== null && body.summary.reviewRows > 0;
    },
    'invalid: row errors reported': (r) => {
      const body = jsonBody(r);
      return body !== null && body.rows.some((row) => row.errors.length > 0);
    },
  });
  sleep(1);
}

export function importDemo124() {
  const res = upload(DEMO_124_CSV, 'routepulse-124-stop-demo.csv', 'import_demo_124');
  check(res, {
    'demo 124: status 200': (r) => r.status === 200,
    'demo 124: all 124 rows parsed': (r) => {
      const body = jsonBody(r);
      return body !== null && body.summary.totalRows === 124;
    },
  });
  sleep(2);
}
