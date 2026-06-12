// L14 WebSocket live-tracking load — simulates dispatcher dashboards holding
// open WS /api/v1/ws/dispatch/live-tracking connections.
//
// Per the protocol (services/api/app/routers/ws.py): on connect the server
// sends a `fleet_snapshot`; afterwards `driver_location_updated` events arrive
// as drivers ping, a `heartbeat` arrives after 30 s of silence, and a literal
// "ping" text frame is answered with `pong`.
//
// Waves: 10 dispatchers -> 25 -> (optionally) 50, each holding the socket for
// SESSION_SECONDS (default 30 s).
//
//   pnpm load:websocket
//   k6 run tests/load/k6/websocket-live-tracking.test.js
//   k6 run -e INCLUDE_PEAK=true tests/load/k6/websocket-live-tracking.test.js  # adds the 50-dispatcher wave
//
// Event fan-out latency: `ws_snapshot_wait_ms` (connect -> snapshot) is always
// measured. To also observe live `driver_location_updated` events, run
// gps-ingest.test.js (or services/api/scripts/simulate_gps.py --all) in a
// second terminal while this test holds its connections;
// `ws_location_events_received` then counts the fan-out.

import ws from 'k6/ws';
import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { WS_LIVE_TRACKING_URL } from './lib.js';

const SESSION_SECONDS = Number(__ENV.SESSION_SECONDS || 30);
const INCLUDE_PEAK = __ENV.INCLUDE_PEAK === 'true';

const wsConnectSuccess = new Rate('ws_connect_success');
const wsSnapshotReceived = new Rate('ws_snapshot_received');
const wsSnapshotWaitMs = new Trend('ws_snapshot_wait_ms');
const wsLocationEvents = new Counter('ws_location_events_received');
const wsUnexpectedClosures = new Counter('ws_unexpected_closures');

const waveDuration = `${SESSION_SECONDS + 15}s`;

const scenarios = {
  dispatchers_10: {
    executor: 'constant-vus',
    vus: 10,
    duration: waveDuration,
    gracefulStop: '15s',
  },
  dispatchers_25: {
    executor: 'constant-vus',
    vus: 25,
    duration: waveDuration,
    startTime: `${SESSION_SECONDS + 25}s`,
    gracefulStop: '15s',
  },
};
if (INCLUDE_PEAK) {
  scenarios.dispatchers_50 = {
    executor: 'constant-vus',
    vus: 50,
    duration: waveDuration,
    startTime: `${(SESSION_SECONDS + 25) * 2}s`,
    gracefulStop: '15s',
  };
}

export const options = {
  scenarios,
  thresholds: {
    ws_connect_success: ['rate>0.99'],
    ws_snapshot_received: ['rate>0.99'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const startedAt = Date.now();
  let gotSnapshot = false;
  let closedByUs = false;

  const res = ws.connect(WS_LIVE_TRACKING_URL, null, function (socket) {
    socket.on('open', function () {
      // Hold the connection like a dashboard tab, keepalive-pinging the way
      // the web client does, then disconnect deliberately.
      socket.setInterval(function () {
        socket.send('ping');
      }, 10000);
      socket.setTimeout(function () {
        closedByUs = true;
        socket.close();
      }, SESSION_SECONDS * 1000);
    });

    socket.on('message', function (raw) {
      let message;
      try {
        message = JSON.parse(raw);
      } catch (err) {
        return;
      }
      if (message.event === 'fleet_snapshot' && !gotSnapshot) {
        gotSnapshot = true;
        wsSnapshotWaitMs.add(Date.now() - startedAt);
        check(message, {
          'snapshot: fleet is a list': (m) => Array.isArray(m.fleet),
        });
      } else if (message.event === 'driver_location_updated') {
        wsLocationEvents.add(1);
      }
    });

    socket.on('close', function () {
      if (!closedByUs) {
        wsUnexpectedClosures.add(1);
      }
    });

    socket.on('error', function () {
      wsUnexpectedClosures.add(1);
    });
  });

  const connected = res && res.status === 101;
  wsConnectSuccess.add(connected);
  wsSnapshotReceived.add(gotSnapshot);
  check(res, {
    'websocket: handshake 101': () => connected,
    'websocket: fleet snapshot received': () => gotSnapshot,
    'websocket: session ended cleanly': () => closedByUs,
  });
}
