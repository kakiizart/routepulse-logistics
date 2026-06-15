/**
 * Native (react-native-maps) markers for the driver map: delivery stops (status-
 * colored, numbered, with a callout), the live driver, and the depot. Imported
 * only by `DriverRouteMap.native`, so react-native-maps never reaches the web
 * bundle.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Callout, Marker } from 'react-native-maps';
import type { DriverLocationResponse } from '../../lib/api-client';
import type { LatLng, RouteMapStop } from '../../lib/coordinates';
import { clockTime } from '../../lib/live-data';
import { colors, radius, shadowCard } from '../../theme';
import { Icon } from '../Icon';
import { DEPOT_MARKER_COLOR, STOP_MARKER_STYLES } from './marker-style';

/**
 * Render the custom marker view briefly, then freeze it
 * (`tracksViewChanges=false`) so pans/zooms stay smooth. Marker positions still
 * follow the `coordinate` prop after freezing.
 */
function useTracksViewChanges(): boolean {
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(timer);
  }, []);
  return tracks;
}

export function DeliveryStopMarker({ stop }: { stop: RouteMapStop }) {
  const tracksViewChanges = useTracksViewChanges();
  const style = STOP_MARKER_STYLES[stop.state];
  return (
    <Marker
      coordinate={stop.coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      zIndex={5}
    >
      <View style={[styles.pin, { backgroundColor: style.fill, borderColor: style.border }]}>
        <Text style={[styles.pinText, { color: style.text }]}>
          {stop.state === 'done' ? '✓' : stop.sequence}
        </Text>
      </View>
      <Callout tooltip>
        <View style={styles.callout}>
          <Text style={styles.calloutTitle}>
            Stop {stop.sequence} · {stop.customerName}
          </Text>
          <Text style={styles.calloutRow}>{stop.address}</Text>
          <Text style={styles.calloutRow}>
            Window {stop.window} · ETA {stop.eta}
          </Text>
          <Text style={styles.calloutMeta}>
            {stop.priorityLabel} · {stop.statusLabel}
          </Text>
        </View>
      </Callout>
    </Marker>
  );
}

export function DriverMarker({
  coordinate,
  driverName,
  truckNumber,
  routeCode,
  location,
  usingDemoLocation,
}: {
  coordinate: LatLng;
  driverName: string;
  truckNumber: string;
  routeCode: string;
  location: DriverLocationResponse | null;
  usingDemoLocation: boolean;
}) {
  const tracksViewChanges = useTracksViewChanges();
  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      zIndex={20}
    >
      <View style={styles.driverHalo}>
        <View style={styles.driverDot} />
      </View>
      <Callout tooltip>
        <View style={styles.callout}>
          <Text style={styles.calloutTitle}>{driverName}</Text>
          <Text style={styles.calloutRow}>
            {truckNumber} · {routeCode}
          </Text>
          {location ? (
            <Text style={styles.calloutRow}>
              {Math.round(location.speedMph)} mph · {clockTime(location.recordedAt)}
            </Text>
          ) : null}
          {usingDemoLocation ? <Text style={styles.calloutMeta}>Using demo location</Text> : null}
        </View>
      </Callout>
    </Marker>
  );
}

export function DepotMarker({ coordinate }: { coordinate: LatLng }) {
  const tracksViewChanges = useTracksViewChanges();
  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      zIndex={8}
    >
      <View style={styles.depot}>
        <Icon name="building" size={16} color="#ffffff" strokeWidth={2} />
      </View>
      <Callout tooltip>
        <View style={styles.callout}>
          <Text style={styles.calloutTitle}>Erie Distribution Center</Text>
          <Text style={styles.calloutRow}>Route depot</Text>
        </View>
      </Callout>
    </Marker>
  );
}

const styles = StyleSheet.create({
  pin: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowCard,
  },
  pinText: { fontSize: 13, fontWeight: '800' },
  driverHalo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(59,130,246,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.blueBright,
    borderWidth: 2.5,
    borderColor: '#ffffff',
  },
  depot: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: DEPOT_MARKER_COLOR,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowCard,
  },
  callout: {
    width: 224,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 2,
  },
  calloutTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
  calloutRow: { fontSize: 12, color: colors.textBody },
  calloutMeta: { fontSize: 11, fontWeight: '700', color: colors.textMuted, marginTop: 2 },
});
