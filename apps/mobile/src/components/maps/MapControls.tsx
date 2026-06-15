/**
 * Floating map controls: recenter on driver, fit the whole route, toggle the
 * route line, switch standard/satellite, call dispatch, and (dev only) send a
 * simulated Test Ping. Pure RN — drives the map through the screen's ref. Reuses
 * the existing MapActionButton so it matches the rest of the app.
 */
import { StyleSheet, View } from 'react-native';
import { MapActionButton } from '../MapActionButton';
import type { MapType } from './types';

export function MapControls({
  routeVisible,
  mapType,
  onRecenter,
  onFitRoute,
  onToggleRoute,
  onToggleMapType,
  onDispatch,
  onTestPing,
}: {
  routeVisible: boolean;
  mapType: MapType;
  onRecenter: () => void;
  onFitRoute: () => void;
  onToggleRoute: () => void;
  onToggleMapType: () => void;
  onDispatch: () => void;
  /** Dev/demo only — omitted in production. */
  onTestPing?: () => void;
}) {
  return (
    <View style={styles.controls}>
      <MapActionButton icon="locate" label="Recenter" onPress={onRecenter} />
      <MapActionButton icon="map" label="Fit route" onPress={onFitRoute} />
      <MapActionButton
        icon="route"
        label={routeVisible ? 'Hide line' : 'Show line'}
        onPress={onToggleRoute}
      />
      <MapActionButton
        icon="layers"
        label={mapType === 'standard' ? 'Satellite' : 'Standard'}
        onPress={onToggleMapType}
      />
      <MapActionButton icon="phone" label="Dispatch" emphasis onPress={onDispatch} />
      {onTestPing ? (
        <MapActionButton icon="navigate" label="Test Ping" onPress={onTestPing} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { position: 'absolute', right: 12, top: 188, gap: 8 },
});
