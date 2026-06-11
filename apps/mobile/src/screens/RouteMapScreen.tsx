import { Alert, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { ActionButton } from '../components/ActionButton';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { MapActionButton } from '../components/MapActionButton';
import { MobileAppShell } from '../components/MobileAppShell';
import { ProgressSheet } from '../components/ProgressSheet';
import { useDriverData } from '../lib/driver-data';
import { useNavigation } from '../navigation';
import { colors, radius, shadowOverlay } from '../theme';

/**
 * Static street-map placeholder: optimized route line through the stops,
 * driver location, completed/next/at-risk pin states. Real React Native Maps /
 * Mapbox integration replaces this in a later phase; the destination label
 * already follows the live next stop.
 */
function DriverRouteMap({ nextStopName }: { nextStopName: string }) {
  // Stop pin geometry (viewBox 360×560)
  const pins = {
    s6: { x: 90, y: 165 },
    s7: { x: 200, y: 255 },
    s8: { x: 150, y: 360 },
    s9: { x: 250, y: 430 },
    s10: { x: 300, y: 520 },
  };
  const driver = { x: 132, y: 200 };

  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 560" preserveAspectRatio="xMidYMid slice">
      <Rect width="360" height="560" fill="#eef2f7" />

      {/* street grid */}
      {[60, 140, 220, 300, 380, 460].map((y) => (
        <Line key={`h${y}`} x1="0" y1={y} x2="360" y2={y} stroke="#e2e8f0" strokeWidth="5" />
      ))}
      {[60, 130, 200, 270, 330].map((x) => (
        <Line key={`v${x}`} x1={x} y1="0" x2={x} y2="560" stroke="#e2e8f0" strokeWidth="5" />
      ))}
      <Line x1="0" y1="300" x2="360" y2="300" stroke="#ffffff" strokeWidth="9" />
      <Line x1="200" y1="0" x2="200" y2="560" stroke="#ffffff" strokeWidth="9" />
      {/* park blocks */}
      <Rect x="20" y="330" width="90" height="80" rx="6" fill="#e3efe3" />
      <Rect x="240" y="80" width="100" height="70" rx="6" fill="#e3efe3" />

      {/* completed path into stop 6 (dashed) */}
      <Path
        d={`M30 80 L60 130 L${pins.s6.x} ${pins.s6.y}`}
        stroke="#94a3b8"
        strokeWidth="4"
        strokeDasharray="2 9"
        fill="none"
        strokeLinecap="round"
      />
      {/* optimized remaining route */}
      <Path
        d={`M${pins.s6.x} ${pins.s6.y} L${driver.x} ${driver.y} L${pins.s7.x} ${pins.s7.y} L${pins.s8.x} ${pins.s8.y} L${pins.s9.x} ${pins.s9.y} L${pins.s10.x} ${pins.s10.y}`}
        stroke="#5b6da8"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* stop 6 — completed */}
      <G>
        <Circle cx={pins.s6.x} cy={pins.s6.y} r="14" fill="#10b981" stroke="#ffffff" strokeWidth="3" />
        <Path
          d={`M${pins.s6.x - 5.5} ${pins.s6.y} l4 4.5 l7.5 -9`}
          stroke="#ffffff"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>

      {/* driver location */}
      <Circle cx={driver.x} cy={driver.y} r="13" fill="#3b82f6" opacity="0.25" />
      <Circle cx={driver.x} cy={driver.y} r="7.5" fill="#3b82f6" stroke="#ffffff" strokeWidth="2.5" />

      {/* stop 7 — next (highlighted) */}
      <G>
        <Rect x={pins.s7.x - 16} y={pins.s7.y - 16} width="32" height="32" rx="9" fill="#131b2e" stroke="#ffffff" strokeWidth="3" />
        <SvgText x={pins.s7.x} y={pins.s7.y + 5.5} textAnchor="middle" fontSize="15" fontWeight="bold" fill="#ffffff">
          7
        </SvgText>
        {/* destination label, offset so it never collides with the pin */}
        <Rect x={pins.s7.x - 78} y={pins.s7.y + 24} width="156" height="22" rx="5" fill="#ffffff" stroke="#e2e8f0" />
        <SvgText x={pins.s7.x} y={pins.s7.y + 39} textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
          {nextStopName}
        </SvgText>
      </G>

      {/* stop 8 — pending */}
      <G>
        <Rect x={pins.s8.x - 14} y={pins.s8.y - 14} width="28" height="28" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
        <SvgText x={pins.s8.x} y={pins.s8.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#334155">
          8
        </SvgText>
      </G>

      {/* stop 9 — at risk */}
      <G>
        <Rect x={pins.s9.x - 15} y={pins.s9.y - 15} width="30" height="30" rx="8" fill="#f59e0b" stroke="#ffffff" strokeWidth="3" />
        <SvgText x={pins.s9.x} y={pins.s9.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#ffffff">
          9
        </SvgText>
      </G>

      {/* stop 10 — pending */}
      <G>
        <Rect x={pins.s10.x - 14} y={pins.s10.y - 14} width="28" height="28" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
        <SvgText x={pins.s10.x} y={pins.s10.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#334155">
          10
        </SvgText>
      </G>
    </Svg>
  );
}

export function RouteMapScreen() {
  const { navigate } = useNavigation();
  const { vm, sendTestPing } = useDriverData();
  const stop = vm.nextStop;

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
        <DriverRouteMap nextStopName={stop?.name ?? 'Route complete'} />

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
              onPress={() => navigate('stopDetails')}
              accessibilityHint="Opens stop details"
            />
          </View>
        ) : null}

        {/* Floating map controls */}
        <View style={styles.controls}>
          <MapActionButton icon="locate" label="Recenter" />
          <MapActionButton icon="layers" label="Layers" />
          <MapActionButton icon="traffic" label="Traffic" />
          <MapActionButton icon="phone" label="Dispatch" emphasis />
          {__DEV__ ? (
            // Dev/demo only: posts one simulated GPS ping to the backend so the
            // dispatcher live map reacts. Real device GPS lands in a later phase.
            <MapActionButton
              icon="navigate"
              label="Test Ping"
              onPress={() => {
                void sendTestPing().then((message) => Alert.alert('GPS ping', message));
              }}
            />
          ) : null}
        </View>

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
  controls: { position: 'absolute', right: 12, top: 210, gap: 8 },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
