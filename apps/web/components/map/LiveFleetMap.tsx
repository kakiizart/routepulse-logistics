'use client';

/**
 * Live Mapbox GL fleet map for the dispatcher Live Tracking page.
 *
 * SSR safety: mapbox-gl touches `window`, so the library is loaded with a
 * dynamic import inside an effect — the module is never evaluated on the
 * server. The map instance is created once; WebSocket-driven fleet updates
 * only move markers and refresh popup/route-line data.
 *
 * Failure handling: if Mapbox GL fails to load or the token is rejected
 * before the style finishes loading, the component swaps to the static
 * RoutePulse demo map (MapFallback) instead of crashing the page.
 */

import 'mapbox-gl/dist/mapbox-gl.css';

import { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MapboxMap, Marker, Popup } from 'mapbox-gl';
import { FLEET_HQ } from '@routepulse/shared';
import { Icon, type IconName } from '@/components/icons';
import { MapFallback } from '@/components/map/MapFallback';
import { MapLegend } from '@/components/map/MapLegend';
import {
  createDepotMarkerElement,
  createTruckMarkerElement,
  markerColor,
  truckPopupHtml,
  updateTruckMarkerElement,
} from '@/components/map/markers';
import type { FleetDriverStatus } from '@/lib/api-client';
import { MAPBOX_TOKEN } from '@/lib/config';

type MapboxModule = typeof import('mapbox-gl').default;

const ERIE_CENTER: [number, number] = [FLEET_HQ.longitude, FLEET_HQ.latitude];
const ERIE_ZOOM = 11.3;
const ROUTE_LINES_SOURCE = 'routepulse-route-lines';
const ROUTE_LINES_LAYER = 'routepulse-route-lines-layer';

interface TruckHandle {
  marker: Marker;
  popup: Popup;
  element: HTMLDivElement;
}

export function LiveFleetMap({
  fleet,
  className = 'h-[430px]',
}: {
  fleet: FleetDriverStatus[];
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxRef = useRef<MapboxModule | null>(null);
  const trucksRef = useRef<globalThis.Map<string, TruckHandle>>(new globalThis.Map());
  const fleetRef = useRef<FleetDriverStatus[]>(fleet);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showRoutes, setShowRoutes] = useState(true);

  fleetRef.current = fleet;

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: MapboxMap | null = null;
    const trucks = trucksRef.current;

    (async () => {
      let mapboxgl: MapboxModule;
      try {
        mapboxgl = (await import('mapbox-gl')).default;
      } catch {
        if (!cancelled) setFailed(true);
        return;
      }
      if (cancelled || !containerRef.current) return;
      mapboxRef.current = mapboxgl;
      mapboxgl.accessToken = MAPBOX_TOKEN;

      try {
        map = new mapboxgl.Map({
          container: containerRef.current,
          style: 'mapbox://styles/mapbox/light-v11',
          center: ERIE_CENTER,
          zoom: ERIE_ZOOM,
        });
      } catch {
        if (!cancelled) setFailed(true);
        return;
      }
      mapRef.current = map;

      let loaded = false;
      map.on('error', () => {
        // Auth/style failures before first load are fatal (bad token, offline);
        // tile errors after load are not worth tearing the map down for.
        if (!loaded && !cancelled) setFailed(true);
      });
      map.on('load', () => {
        if (cancelled || map === null) return;
        loaded = true;

        new mapboxgl.Marker({ element: createDepotMarkerElement(FLEET_HQ.name), anchor: 'center' })
          .setLngLat(ERIE_CENTER)
          .setPopup(
            new mapboxgl.Popup({ offset: 14, closeButton: false }).setHTML(
              `<p class="p-1 text-xs font-semibold text-slate-900">${FLEET_HQ.name}</p>`,
            ),
          )
          .addTo(map);

        map.addSource(ROUTE_LINES_SOURCE, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: ROUTE_LINES_LAYER,
          type: 'line',
          source: ROUTE_LINES_SOURCE,
          layout: { 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': 2.5,
            'line-dasharray': [0.5, 1.5],
            'line-opacity': 0.85,
          },
        });
        setReady(true);
      });
    })();

    return () => {
      cancelled = true;
      trucks.clear();
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  // Sync markers + route lines whenever fleet data changes (never recreates the map).
  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxRef.current;
    if (!ready || map === null || mapboxgl === null) return;

    const seen = new Set<string>();
    for (const row of fleet) {
      seen.add(row.driverId);
      const existing = trucksRef.current.get(row.driverId);
      if (existing) {
        existing.marker.setLngLat([row.lng, row.lat]);
        existing.popup.setHTML(truckPopupHtml(row));
        updateTruckMarkerElement(existing.element, row);
      } else {
        const element = createTruckMarkerElement(row);
        const popup = new mapboxgl.Popup({ offset: 14, closeButton: false }).setHTML(
          truckPopupHtml(row),
        );
        const marker = new mapboxgl.Marker({ element, anchor: 'center' })
          .setLngLat([row.lng, row.lat])
          .setPopup(popup)
          .addTo(map);
        trucksRef.current.set(row.driverId, { marker, popup, element });
      }
    }
    for (const [driverId, handle] of trucksRef.current) {
      if (!seen.has(driverId)) {
        handle.marker.remove();
        trucksRef.current.delete(driverId);
      }
    }

    const source = map.getSource(ROUTE_LINES_SOURCE) as GeoJSONSource | undefined;
    source?.setData({
      type: 'FeatureCollection',
      features: fleet.map((row) => ({
        type: 'Feature' as const,
        properties: { color: markerColor(row) },
        geometry: {
          type: 'LineString' as const,
          coordinates: [ERIE_CENTER, [row.lng, row.lat]],
        },
      })),
    });
  }, [fleet, ready]);

  // Route-line visibility toggle.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || map === null || !map.getLayer(ROUTE_LINES_LAYER)) return;
    map.setLayoutProperty(ROUTE_LINES_LAYER, 'visibility', showRoutes ? 'visible' : 'none');
  }, [showRoutes, ready]);

  if (failed) {
    return (
      <MapFallback notice="Mapbox failed to load — showing RoutePulse demo map." className={className} />
    );
  }

  const fitTrucks = () => {
    const map = mapRef.current;
    const mapboxgl = mapboxRef.current;
    if (map === null || mapboxgl === null) return;
    const bounds = new mapboxgl.LngLatBounds(ERIE_CENTER, ERIE_CENTER);
    for (const row of fleetRef.current) bounds.extend([row.lng, row.lat]);
    map.fitBounds(bounds, { padding: 70, maxZoom: 13.5, duration: 600 });
  };

  return (
    <div className={`relative w-full overflow-hidden rounded-lg ${className}`}>
      <div ref={containerRef} className="absolute inset-0" aria-label="Live map of delivery routes around Erie, Pennsylvania" />

      {/* Controls — styled like the RoutePulse placeholder controls */}
      <div className="absolute right-3 top-3 flex flex-col gap-1">
        <MapButton label="Zoom in" icon="plus" onClick={() => mapRef.current?.zoomIn()} />
        <MapButton label="Zoom out" icon="minus" onClick={() => mapRef.current?.zoomOut()} />
        <MapButton
          label="Recenter on Erie"
          icon="locate"
          onClick={() => mapRef.current?.flyTo({ center: ERIE_CENTER, zoom: ERIE_ZOOM, duration: 600 })}
        />
        <MapButton label="Fit all trucks" icon="truck" onClick={fitTrucks} />
        <MapButton
          label={showRoutes ? 'Hide route lines' : 'Show route lines'}
          icon="route"
          active={showRoutes}
          onClick={() => setShowRoutes((value) => !value)}
        />
      </div>

      <MapLegend />

      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Loading Erie map…
          </span>
        </div>
      ) : null}
    </div>
  );
}

function MapButton({
  label,
  icon,
  onClick,
  active = false,
}: {
  label: string;
  icon: IconName;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`rounded-md border border-slate-200 p-1.5 shadow-card hover:bg-slate-50 ${
        active ? 'bg-white text-emerald-600' : 'bg-white text-slate-600'
      }`}
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}
