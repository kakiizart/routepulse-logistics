'use client';

import { useEffect, useRef, useState } from 'react';
import { LiveFeed } from '@/components/ActivityFeed';
import { AlertCard } from '@/components/AlertCard';
import { Icon } from '@/components/icons';
import { SegmentedControl } from '@/components/MapPlaceholder';
import { LiveFleetMap } from '@/components/map/LiveFleetMap';
import { MapFallback } from '@/components/map/MapFallback';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import {
  dispatchTrackingWsUrl,
  getFleetTracking,
  type FleetDriverStatus,
  type TrackingRiskLevel,
  type TrackingSocketMessage,
} from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { MAPBOX_TOKEN } from '@/lib/config';

// ---------------------------------------------------------------------------
// View model
// ---------------------------------------------------------------------------

/** Server-computed fallback card (bundled demo data, pre-connection state). */
export interface InitialRouteCard {
  code: string;
  driverName: string;
  truckNumber: string;
  zone: string;
  stopsDone: number;
  stopsTotal: number;
  status: 'On Time' | 'At Risk' | 'Delayed' | 'Scheduled';
}

interface FeedItem {
  time: string;
  body: string;
}

interface LiveTrackingBoardProps {
  initialRoutes: InitialRouteCard[];
}

const RISK_DISPLAY: Record<TrackingRiskLevel, InitialRouteCard['status']> = {
  on_time: 'On Time',
  at_risk: 'At Risk',
  delayed: 'Delayed',
};

const STATUS_TONE: Record<InitialRouteCard['status'], BadgeTone> = {
  'On Time': 'success',
  'At Risk': 'warning',
  Delayed: 'danger',
  Scheduled: 'neutral',
};

const BORDER: Record<InitialRouteCard['status'], string> = {
  'On Time': 'border-l-emerald-500',
  'At Risk': 'border-l-amber-500',
  Delayed: 'border-l-red-500',
  Scheduled: 'border-l-slate-300',
};

/** Service zones by route code (presentation extra the API does not model). */
const ZONES: Record<string, string> = {
  'ERP-104': 'Erie North',
  'ERP-112': 'Downtown',
  'ERP-118': 'West Suburbs',
  'ERP-121': 'South Industrial',
  'ERP-127': 'East Lakefront',
};

type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

const CONNECTION_DISPLAY: Record<ConnectionState, { label: string; dot: string }> = {
  connecting: { label: 'Connecting…', dot: 'bg-amber-400 animate-pulse' },
  live: { label: 'Live', dot: 'bg-emerald-500' },
  reconnecting: { label: 'Reconnecting…', dot: 'bg-amber-400 animate-pulse' },
  offline: { label: 'Offline — demo data', dot: 'bg-slate-400' },
};

const MAX_FEED_ITEMS = 14;
const RECONNECT_DELAY_MS = 3_000;
const OFFLINE_RETRY_DELAY_MS = 10_000;
const OFFLINE_AFTER_ATTEMPTS = 4;

function toCard(status: FleetDriverStatus): InitialRouteCard {
  return {
    code: status.routeCode ?? '—',
    driverName: status.driverName,
    truckNumber: status.truckNumber ?? '—',
    zone: ZONES[status.routeCode ?? ''] ?? 'Erie',
    stopsDone: status.completedStops,
    stopsTotal: status.totalStops,
    status: RISK_DISPLAY[status.riskLevel] ?? 'On Time',
  };
}

function clock(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('en-US', { hour12: false });
}

export function LiveTrackingBoard({ initialRoutes }: LiveTrackingBoardProps) {
  const [fleet, setFleet] = useState<Record<string, FleetDriverStatus>>({});
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [events, setEvents] = useState<FeedItem[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const attemptsRef = useRef(0);
  const closedRef = useRef(false);
  const { token } = useAuth();
  // Ref so the stable effect closure always reads the latest token without
  // triggering a WebSocket reconnect on every token refresh.
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  useEffect(() => {
    closedRef.current = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    // Seed the board from REST so it is populated even if the socket fails.
    getFleetTracking(tokenRef.current ?? undefined)
      .then((rows) => {
        if (!closedRef.current) {
          setFleet(Object.fromEntries(rows.map((r) => [r.driverId, r])));
        }
      })
      .catch(() => {
        /* keep the server-rendered demo cards */
      });

    function applyMessage(message: TrackingSocketMessage) {
      if (message.event === 'fleet_snapshot') {
        setFleet(Object.fromEntries(message.fleet.map((r) => [r.driverId, r])));
        return;
      }
      if (message.event !== 'driver_location_updated') return;
      setFleet((current) => {
        const existing = current[message.driverId];
        const next: FleetDriverStatus = {
          driverId: message.driverId,
          driverName: message.driverName,
          truckNumber: message.truckNumber ?? existing?.truckNumber ?? null,
          routeId: message.routeId ?? existing?.routeId ?? null,
          routeCode: message.routeCode ?? existing?.routeCode ?? null,
          lat: message.lat,
          lng: message.lng,
          speed: message.speed,
          heading: message.heading,
          status: existing?.status ?? 'on_route',
          lastUpdated: message.recordedAt,
          completedStops: existing?.completedStops ?? 0,
          totalStops: existing?.totalStops ?? 0,
          riskLevel: message.riskLevel,
        };
        return { ...current, [message.driverId]: next };
      });
      setEvents((current) =>
        [
          {
            time: clock(message.recordedAt),
            body: `${message.truckNumber ?? message.driverName} location ping received (${Math.round(message.speed)} mph, heading ${message.heading}°).`,
          },
          ...current,
        ].slice(0, MAX_FEED_ITEMS),
      );
    }

    function connect() {
      if (closedRef.current) return;
      let socket: WebSocket;
      try {
        socket = new WebSocket(dispatchTrackingWsUrl(tokenRef.current));
      } catch {
        scheduleRetry();
        return;
      }
      socketRef.current = socket;
      socket.onopen = () => {
        attemptsRef.current = 0;
        setConnection('live');
      };
      socket.onmessage = (raw) => {
        try {
          applyMessage(JSON.parse(raw.data as string) as TrackingSocketMessage);
        } catch {
          /* ignore malformed frames */
        }
      };
      socket.onclose = () => {
        socketRef.current = null;
        scheduleRetry();
      };
      socket.onerror = () => socket.close();
    }

    function scheduleRetry() {
      if (closedRef.current) return;
      attemptsRef.current += 1;
      const offline = attemptsRef.current > OFFLINE_AFTER_ATTEMPTS;
      setConnection(offline ? 'offline' : 'reconnecting');
      retryTimer = setTimeout(connect, offline ? OFFLINE_RETRY_DELAY_MS : RECONNECT_DELAY_MS);
    }

    connect();
    return () => {
      closedRef.current = true;
      if (retryTimer) clearTimeout(retryTimer);
      socketRef.current?.close();
    };
  }, []);

  const liveRows = Object.values(fleet).sort((a, b) =>
    (a.routeCode ?? '~').localeCompare(b.routeCode ?? '~'),
  );
  const cards: InitialRouteCard[] = liveRows.length > 0 ? liveRows.map(toCard) : initialRoutes;
  const connectionInfo = CONNECTION_DISPLAY[connection];

  return (
    <>
      {/* Routes + map + alerts */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[300px_1fr_320px]">
        <section aria-label="Active routes" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Active Routes</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <span className={`h-2 w-2 rounded-full ${connectionInfo.dot}`} />
              {connectionInfo.label}
            </span>
          </div>
          {cards.map((card) => {
            const pct =
              card.stopsTotal > 0 ? Math.round((card.stopsDone / card.stopsTotal) * 100) : 0;
            return (
              <article
                key={card.code}
                className={`rounded-lg border border-slate-200 border-l-4 bg-white p-4 shadow-card ${BORDER[card.status]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{card.driverName}</h3>
                  <StatusBadge tone={STATUS_TONE[card.status]}>{card.status}</StatusBadge>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {card.truckNumber} • {card.zone}
                </p>
                <div className="tnum mt-3 flex items-center justify-between text-xs font-medium text-slate-600">
                  <span>
                    {card.stopsDone}/{card.stopsTotal} stops
                  </span>
                  <span>{pct}%</span>
                </div>
                <ProgressBar value={pct} tone={STATUS_TONE[card.status]} className="mt-1.5" />
              </article>
            );
          })}
        </section>

        <Panel
          title="Erie, PA Area"
          icon={<Icon name="map" className="h-5 w-5 text-slate-400" />}
          headerRight={<SegmentedControl options={['All Routes', 'Live Traffic']} active="All Routes" />}
          bodyClassName="p-3"
        >
          {MAPBOX_TOKEN ? (
            <LiveFleetMap fleet={liveRows} className="h-[430px]" />
          ) : (
            <MapFallback
              notice="Mapbox token missing — showing RoutePulse demo map."
              className="h-[430px]"
            />
          )}
        </Panel>

        <section aria-label="Alert center" className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Alert Center</h2>
            <StatusBadge tone="danger" className="ml-auto">
              3 active
            </StatusBadge>
          </div>
          <AlertCard
            severity="critical"
            title="Route Deviation"
            badge="High"
            body="Truck 21 is off the prescribed path by 2.4 miles."
            actions={[{ label: 'Message Driver', primary: true }, { label: 'View Details' }]}
          />
          <AlertCard
            severity="warning"
            title="Time Window Risk"
            badge="Medium"
            body="Sarah Chen is projected to miss the Lakeview Clinic delivery window."
            actions={[{ label: 'Notify Customer' }, { label: 'Reassign Stop' }]}
          />
          <AlertCard
            severity="low"
            title="Driver Stopped"
            badge="Low"
            body="Truck 18 has been stationary for more than 15 minutes."
            actions={[{ label: 'Message Driver' }, { label: 'Mark Exception' }]}
          />
        </section>
      </div>

      {/* Timeline + event stream */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <TruckSequencePanel />
        <Panel title="Live Event Stream">
          {connection === 'connecting' && events.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-5 text-sm text-slate-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              Connecting to live feed…
            </div>
          ) : (
            <LiveFeed items={events} />
          )}
        </Panel>
      </div>
    </>
  );
}

/** Stop sequence for Truck 04 / ERP-104 (locked demo timeline). */
const SEQUENCE = [
  { label: 'Stop 10', time: '10:15 AM', state: 'done' as const },
  { label: 'Stop 11', time: '10:42 AM', state: 'done' as const },
  { label: 'Stop 12', time: 'In progress', state: 'current' as const },
  { label: 'Stop 13', time: 'Est 11:30 AM', state: 'upcoming' as const },
  { label: 'Stop 14', time: 'Est 12:15 PM', state: 'upcoming' as const },
];

function TruckSequencePanel() {
  return (
    <Panel
      title="Truck 04 — Route Sequence"
      headerRight={
        <span className="tnum text-sm font-medium text-slate-500">Est. Completion: 4:35 PM</span>
      }
    >
      <ol className="flex items-start justify-between gap-2">
        {SEQUENCE.map((s, i) => (
          <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
            {i < SEQUENCE.length - 1 ? (
              <span
                aria-hidden
                className={`absolute left-1/2 top-3 h-0.5 w-full ${
                  s.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white ${
                s.state === 'done'
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : s.state === 'current'
                    ? 'border-slate-900'
                    : 'border-slate-300'
              }`}
            >
              {s.state === 'done' ? (
                <Icon name="check" className="h-3 w-3" strokeWidth={3} />
              ) : s.state === 'current' ? (
                <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
              ) : null}
            </span>
            <span className="mt-2 text-xs font-semibold text-slate-700">{s.label}</span>
            <span
              className={`tnum mt-0.5 text-xs ${
                s.state === 'current' ? 'font-semibold text-slate-900' : 'text-slate-400'
              }`}
            >
              {s.time}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
