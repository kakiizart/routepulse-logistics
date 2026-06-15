/**
 * Marker + route-line colors, keyed off the RoutePulse status palette so the
 * map matches the rest of the driver app. Shared by the native markers, the
 * polyline, and the legend.
 */
import type { StopMarkerState } from '../../lib/coordinates';
import { colors } from '../../theme';

export interface MarkerStyle {
  fill: string;
  border: string;
  text: string;
}

export const STOP_MARKER_STYLES: Record<StopMarkerState, MarkerStyle> = {
  done: { fill: colors.emeraldBright, border: '#ffffff', text: '#ffffff' },
  next: { fill: colors.navy900, border: '#ffffff', text: '#ffffff' },
  risk: { fill: colors.amberBright, border: '#ffffff', text: '#ffffff' },
  failed: { fill: colors.redBright, border: '#ffffff', text: '#ffffff' },
  pending: { fill: '#ffffff', border: colors.textMuted, text: colors.textBody },
};

export const DRIVER_MARKER_COLOR = colors.blueBright;
export const DEPOT_MARKER_COLOR = colors.navy900;

/** Route polyline: navy for the remaining leg, green for the completed leg. */
export const ROUTE_LINE_COLOR = colors.navy700;
export const ROUTE_LINE_DONE_COLOR = colors.emerald;

export interface LegendItem {
  label: string;
  color: string;
  border?: string;
}

export const MAP_LEGEND_ITEMS: LegendItem[] = [
  { label: 'Driver', color: DRIVER_MARKER_COLOR },
  { label: 'Next', color: colors.navy900 },
  { label: 'At risk', color: colors.amberBright },
  { label: 'Done', color: colors.emeraldBright },
  { label: 'Pending', color: '#ffffff', border: colors.textMuted },
];
