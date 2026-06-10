/**
 * DOM factories for Mapbox markers + popup content.
 *
 * Mapbox GL markers are plain DOM elements, so these helpers build RoutePulse-
 * styled chips imperatively; `LiveFleetMap` moves them with `setLngLat` on
 * each WebSocket event instead of re-rendering React trees.
 */
import type { FleetDriverStatus, TrackingRiskLevel } from '@/lib/api-client';

/** Marker/route colors by risk level (matches the RoutePulse status palette). */
export const RISK_COLORS: Record<TrackingRiskLevel, string> = {
  on_time: '#10b981', // emerald-500
  at_risk: '#f59e0b', // amber-500
  delayed: '#ef4444', // red-500
};

export const UNAVAILABLE_COLOR = '#94a3b8'; // slate-400
export const DEPOT_COLOR = '#0f172a'; // slate-900 / navy

export function markerColor(row: FleetDriverStatus): string {
  if (row.status !== 'on_route') return UNAVAILABLE_COLOR;
  return RISK_COLORS[row.riskLevel] ?? UNAVAILABLE_COLOR;
}

/** White pill with a status dot + truck number, like the locked map mock. */
export function createTruckMarkerElement(row: FleetDriverStatus): HTMLDivElement {
  const el = document.createElement('div');
  el.className =
    'flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-900 shadow-card';
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `${row.truckNumber ?? row.driverName} on map`);
  updateTruckMarkerElement(el, row);
  return el;
}

export function updateTruckMarkerElement(el: HTMLDivElement, row: FleetDriverStatus): void {
  const label = row.truckNumber ?? row.driverName;
  el.innerHTML =
    `<span style="background:${markerColor(row)}" class="h-2.5 w-2.5 rounded-full"></span>` +
    `<span class="tnum whitespace-nowrap">${escapeHtml(label)}</span>`;
}

export function createDepotMarkerElement(name: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className =
    'flex items-center gap-1.5 rounded-full bg-navy-900 px-2.5 py-1 text-[11px] font-bold text-white shadow-card';
  el.setAttribute('aria-label', name);
  el.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="h-3 w-3">' +
    '<path d="M3 21V8l9-5 9 5v13" /><path d="M9 21v-7h6v7" /></svg>' +
    '<span class="whitespace-nowrap">Depot</span>';
  return el;
}

const RISK_DISPLAY: Record<TrackingRiskLevel, string> = {
  on_time: 'On Time',
  at_risk: 'At Risk',
  delayed: 'Delayed',
};

/** Popup body shown when a truck marker is clicked. */
export function truckPopupHtml(row: FleetDriverStatus): string {
  const risk = row.status === 'on_route' ? (RISK_DISPLAY[row.riskLevel] ?? 'On Time') : 'Unavailable';
  const updated = formatTime(row.lastUpdated);
  const dataRows: Array<[string, string]> = [
    ['Route', row.routeCode ?? '—'],
    ['Speed', `${Math.round(row.speed)} mph`],
    ['Heading', `${row.heading}°`],
    ['Stops', `${row.completedStops} / ${row.totalStops}`],
    ['Updated', updated],
  ];
  return (
    '<div class="min-w-[180px] p-1 font-sans">' +
    '<div class="flex items-center justify-between gap-3">' +
    `<span class="text-sm font-bold text-slate-900">${escapeHtml(row.driverName)}</span>` +
    `<span style="background:${markerColor(row)}1a;color:${markerColor(row)}" class="rounded-full px-2 py-0.5 text-[10px] font-semibold">${risk}</span>` +
    '</div>' +
    `<p class="mt-0.5 text-xs text-slate-500">${escapeHtml(row.truckNumber ?? '—')}</p>` +
    '<dl class="tnum mt-2 space-y-1 text-xs">' +
    dataRows
      .map(
        ([k, v]) =>
          `<div class="flex justify-between gap-4"><dt class="text-slate-500">${k}</dt><dd class="font-semibold text-slate-900">${escapeHtml(v)}</dd></div>`,
      )
      .join('') +
    '</dl></div>'
  );
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
