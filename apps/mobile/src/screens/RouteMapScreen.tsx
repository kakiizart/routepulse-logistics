import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { DriverRouteMap } from '../components/maps/DriverRouteMap';
import { MapControls } from '../components/maps/MapControls';
import type { DriverRouteMapHandle, MapType } from '../components/maps/types';
import { MobileAppShell } from '../components/MobileAppShell';
import { ProgressSheet } from '../components/ProgressSheet';
import { ERIE_DEMO_COORDINATE, getDriverCoordinate } from '../lib/coordinates';
import { useDriverData } from '../lib/driver-data';
import { useDriverLocation } from '../lib/use-driver-location';
import { useNavigation } from '../navigation';
import { colors, radius, shadowOverlay } from '../theme';

export function RouteMapScreen() {
  const { navigate } = useNavigation();
  const { vm, mapData, live, sendTestPing, selectStop } = useDriverData();
  const stop = vm.nextStop;

  const mapRef = useRef<DriverRouteMapHandle>(null);
  const [routeVisible, setRouteVisible] = useState(true);
  const [mapType, setMapType] = useState<MapType>('standard');

  // Poll the backend-tracked location only while this screen is mounted.
  const driverId = live ? vm.driverId : undefined;
  const { location: driverLocation, refresh: refreshLocation } = useDriverLocation(driverId, {
    poll: true,
    intervalMs: 7000,
  });
  const liveCoordinate = getDriverCoordinate(driverLocation);
  const driverCoordinate = liveCoordinate ?? ERIE_DEMO_COORDINATE;
  const usingDemoLocation = liveCoordinate === null;

  const handleTestPing = () => {
    void sendTestPing().then(async (message) => {
      await refreshLocation(); // move the driver marker to the new ping
      Alert.alert('GPS ping', message);
    });
  };

  return (
    <MobileAppShell
      header={
        <DriverHeader
          subtitle={vm.day.routeCode}
          badge={{ tone: 'info', label: vm.day.status, dot: true }}
        />
      }
      activeTab="map"
      scroll={false}
    >
      <View style={styles.mapArea}>
        <DriverRouteMap
          ref={mapRef}
          data={mapData}
          driverCoordinate={driverCoordinate}
          driverLocation={driverLocation}
          usingDemoLocation={usingDemoLocation}
          routeVisible={routeVisible}
          mapType={mapType}
        />

        {/* Floating next-stop card */}
        {stop ? (
          <View style={styles.nextStopCard}>
            <View style={styles.nextStopHeader}>
              <Text style={styles.nextStopLabel}>Next Stop</Text>
              <View style={styles.etaBlock}>
                <Text style={styles.etaValue}>{stop.eta}</Text>
                <Text style={styles.etaLabel}>ETA</Text>
              </View>
            </View>
            <Text style={styles.customerName}>{stop.name}</Text>
            <View style={styles.addressRow}>
              <Icon name="mapPin" size={14} color={colors.textMuted} />
              <Text style={styles.address}>{stop.address}</Text>
            </View>
            <View style={styles.windowRow}>
              <Text style={styles.windowText}>Window: {stop.window}</Text>
              <View style={styles.onTimeChip}>
                <Icon name="clock" size={13} color={colors.emerald} strokeWidth={2.2} />
                <Text style={styles.onTimeText}>On Time</Text>
              </View>
            </View>
            <ActionButton
              label="Navigate"
              icon="navigate"
              variant="primary"
              onPress={() => {
                selectStop(stop.seq);
                navigate('stopDetails');
              }}
              accessibilityHint="Opens stop details"
            />
          </View>
        ) : null}

        {usingDemoLocation ? (
          <View style={styles.demoNotice}>
            <Icon name="info" size={13} color={colors.amber} strokeWidth={2.2} />
            <Text style={styles.demoNoticeText}>Using demo location</Text>
          </View>
        ) : null}

        {/* Floating map controls */}
        <MapControls
          routeVisible={routeVisible}
          mapType={mapType}
          onRecenter={() => mapRef.current?.recenterOnDriver()}
          onFitRoute={() => mapRef.current?.fitRoute()}
          onToggleRoute={() => setRouteVisible((visible) => !visible)}
          onToggleMapType={() =>
            setMapType((type) => (type === 'standard' ? 'satellite' : 'standard'))
          }
          onDispatch={() => Alert.alert('Dispatch', 'Connecting you to dispatch…')}
          onTestPing={__DEV__ ? handleTestPing : undefined}
        />

        <View style={styles.sheetWrap}>
          <ProgressSheet day={vm.day} riskTitle={vm.riskAlert?.title ?? null} />
        </View>
      </View>
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
  mapArea: { flex: 1 },
  nextStopCard: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
    ...shadowOverlay,
  },
  nextStopHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  nextStopLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.blue,
  },
  etaBlock: { alignItems: 'flex-end' },
  etaValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  etaLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.textFaint,
  },
  customerName: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: -6 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  address: { fontSize: 13, color: colors.textMuted },
  windowRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  windowText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textBody,
    fontVariant: ['tabular-nums'],
  },
  onTimeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.emeraldTint,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  onTimeText: { fontSize: 12, fontWeight: '700', color: colors.emerald },
  demoNotice: {
    position: 'absolute',
    bottom: 158,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.amberTint,
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  demoNoticeText: { fontSize: 11, fontWeight: '700', color: colors.amber },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
