/**
 * Compact, non-interactive native map preview for the Stop Details screen:
 * the destination (customer) marker, the latest driver marker when known, and a
 * straight line between them, in a rounded RoutePulse container with an
 * "Open Navigation" pill. Customer coordinate comes from API data.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { calculateMapRegion, type LatLng } from '../../lib/coordinates';
import { colors, radius, shadowOverlay } from '../../theme';
import { Icon } from '../Icon';
import type { StopMapPreviewProps } from './types';

export function StopMapPreview({ destination, driver, onOpenNavigation }: StopMapPreviewProps) {
  const points = [destination, driver].filter((p): p is LatLng => p !== null);

  return (
    <View style={styles.frame}>
      {destination ? (
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={calculateMapRegion(points, 2.4)}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          showsUserLocation={false}
          toolbarEnabled={false}
          pointerEvents="none"
        >
          {driver ? (
            <Polyline
              coordinates={[driver, destination]}
              strokeColor={colors.navy700}
              strokeWidth={3}
            />
          ) : null}
          <Marker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={styles.destPin}>
              <Icon name="mapPin" size={14} color="#ffffff" />
            </View>
          </Marker>
          {driver ? (
            <Marker coordinate={driver} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
              <View style={styles.driverDot} />
            </Marker>
          ) : null}
        </MapView>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Location unavailable</Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Navigation"
        onPress={onOpenNavigation}
        style={styles.pill}
      >
        <Icon name="navigate" size={16} color="#ffffff" />
        <Text style={styles.pillText}>Open Navigation</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 140,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.slateTint,
  },
  destPin: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.navy900,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.blueBright,
    borderWidth: 2.5,
    borderColor: '#ffffff',
  },
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.navy900,
    borderRadius: radius.full,
    paddingHorizontal: 18,
    paddingVertical: 12,
    ...shadowOverlay,
  },
  pillText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
