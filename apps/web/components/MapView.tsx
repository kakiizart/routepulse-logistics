'use client';

import 'mapbox-gl/dist/mapbox-gl.css';

import { useEffect, useState } from 'react';
import { Map, Marker, NavigationControl } from 'react-map-gl/mapbox';

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

const ERIE_CENTER = { lat: 42.1292, lng: -80.0851 };

export interface MapMarker {
  lat: number;
  lng: number;
  label?: string;
  color?: string;
}

export function MapView({
  markers = [],
  center = ERIE_CENTER,
  zoom = 11,
  className = '',
}: {
  markers?: MapMarker[];
  center?: { lat: number; lng: number };
  zoom?: number;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!TOKEN) {
    return (
      <div className={`flex items-center justify-center rounded-lg bg-slate-800 ${className}`}>
        <p className="text-sm font-medium text-slate-400">
          Map unavailable — set NEXT_PUBLIC_MAPBOX_TOKEN
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden rounded-lg ${className}`}>
      {mounted ? (
        <Map
          mapboxAccessToken={TOKEN}
          initialViewState={{ longitude: center.lng, latitude: center.lat, zoom }}
          style={{ width: '100%', height: '100%' }}
          mapStyle="mapbox://styles/mapbox/dark-v11"
        >
          <NavigationControl position="top-right" />
          {markers.map((m, i) => (
            <Marker key={i} longitude={m.lng} latitude={m.lat} anchor="center">
              <div
                style={{ background: m.color ?? '#10b981' }}
                className="h-3 w-3 rounded-full border-2 border-white shadow-sm"
                title={m.label}
              />
            </Marker>
          ))}
        </Map>
      ) : (
        <div className="flex h-full items-center justify-center bg-slate-800">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
        </div>
      )}
    </div>
  );
}
