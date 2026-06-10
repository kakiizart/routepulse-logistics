import { MapPlaceholder, MapZoomControls } from '@/components/MapPlaceholder';
import { Icon } from '@/components/icons';

/**
 * Static RoutePulse demo map shown when Mapbox cannot run: no
 * NEXT_PUBLIC_MAPBOX_TOKEN configured, or Mapbox GL failed to load/authorize.
 * Live tracking cards and the event stream keep working either way.
 */
export function MapFallback({
  notice,
  className = 'h-[430px]',
}: {
  notice: string;
  className?: string;
}) {
  return (
    <div className="relative">
      <MapPlaceholder className={className}>
        <MapZoomControls />
      </MapPlaceholder>
      <p className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-card">
        <Icon name="map" className="h-3.5 w-3.5 text-slate-400" />
        {notice}
      </p>
    </div>
  );
}
