import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCard } from '../components/AlertCard';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { MobileAppShell } from '../components/MobileAppShell';
import { NextStopCard } from '../components/NextStopCard';
import { RouteSummaryCard } from '../components/RouteSummaryCard';
import { StopListItem } from '../components/StopListItem';
import { useDriverData } from '../lib/driver-data';
import { useNavigation } from '../navigation';
import { colors, radius } from '../theme';

export function DriverHomeScreen() {
  const { navigate } = useNavigation();
  const { vm, loading, error, refresh, selectStop } = useDriverData();

  if (loading) {
    return (
      <MobileAppShell header={<DriverHeader />} activeTab="route">
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.navy900} />
          <Text style={styles.loadingText}>Loading today’s route…</Text>
        </View>
      </MobileAppShell>
    );
  }

  const nextStop = vm.nextStop;
  // Select the tapped stop, then open Stop Details for it.
  const openStop = (seq: number) => {
    selectStop(seq);
    navigate('stopDetails');
  };

  return (
    <MobileAppShell header={<DriverHeader />} activeTab="route">
      {error ? (
        <View style={styles.offlineBanner}>
          <Icon name="info" size={15} color={colors.textMuted} />
          <Text style={styles.offlineText}>Offline demo mode — showing sample route.</Text>
          <Pressable accessibilityRole="button" onPress={refresh} hitSlop={8}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Greeting — the Stitch mock left this status pill empty; it is labeled here. */}
      <View style={styles.greetingRow}>
        <View style={styles.greetingBlock}>
          <Text style={styles.greetingSoft}>Good morning,</Text>
          <Text style={styles.greetingName}>
            {vm.driverFirstName} <Text style={styles.greetingTruck}>• {vm.vehicleLabel}</Text>
          </Text>
        </View>
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusPillText}>{vm.day.status}</Text>
        </View>
      </View>

      <RouteSummaryCard day={vm.day} />

      {nextStop ? (
        <NextStopCard
          stop={nextStop}
          onNavigate={() => navigate('routeMap')}
          onDetails={() => openStop(nextStop.seq)}
        />
      ) : null}

      {vm.riskAlert ? (
        <AlertCard
          title={vm.riskAlert.title}
          body={vm.riskAlert.body}
          actionLabel="View Risk"
          onAction={() => navigate('routeMap')}
        />
      ) : null}

      <View style={styles.sectionHeader}>
        <Icon name="list" size={18} color={colors.text} />
        <Text style={styles.sectionTitle}>Stop Sequence</Text>
      </View>
      <View style={styles.stopList}>
        {vm.stops.map((stop) => (
          <StopListItem key={stop.seq} stop={stop} onPress={() => openStop(stop.seq)} />
        ))}
      </View>
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { alignItems: 'center', gap: 12, paddingTop: 96 },
  loadingText: { fontSize: 14, color: colors.textMuted },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.slateTint,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  offlineText: { flex: 1, fontSize: 12.5, color: colors.textBody },
  retryText: { fontSize: 12.5, fontWeight: '800', color: colors.blue },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingBlock: { gap: 1 },
  greetingSoft: { fontSize: 15, color: colors.textMuted },
  greetingName: { fontSize: 21, fontWeight: '800', color: colors.text },
  greetingTruck: { fontWeight: '600', color: colors.textBody },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.navy900,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34d399' },
  statusPillText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  stopList: { gap: 8 },
});
