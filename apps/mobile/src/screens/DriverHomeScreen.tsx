import { StyleSheet, Text, View } from 'react-native';
import { AlertCard } from '../components/AlertCard';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { MobileAppShell } from '../components/MobileAppShell';
import { NextStopCard } from '../components/NextStopCard';
import { RouteSummaryCard } from '../components/RouteSummaryCard';
import { StopListItem } from '../components/StopListItem';
import { DAY, DRIVER_FIRST_NAME, RISK_ALERT, STOP_SEQUENCE, VEHICLE } from '../data';
import { useNavigation } from '../navigation';
import { colors, radius } from '../theme';

export function DriverHomeScreen() {
  const { navigate } = useNavigation();

  return (
    <MobileAppShell header={<DriverHeader />} activeTab="route">
      {/* Greeting — the Stitch mock left this status pill empty; it is labeled here. */}
      <View style={styles.greetingRow}>
        <View style={styles.greetingBlock}>
          <Text style={styles.greetingSoft}>Good morning,</Text>
          <Text style={styles.greetingName}>
            {DRIVER_FIRST_NAME} <Text style={styles.greetingTruck}>• {VEHICLE.label}</Text>
          </Text>
        </View>
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusPillText}>{DAY.status}</Text>
        </View>
      </View>

      <RouteSummaryCard />

      <NextStopCard
        onNavigate={() => navigate('routeMap')}
        onDetails={() => navigate('stopDetails')}
      />

      <AlertCard
        title={RISK_ALERT.title}
        body={RISK_ALERT.body}
        actionLabel="View Risk"
        onAction={() => navigate('routeMap')}
      />

      <View style={styles.sectionHeader}>
        <Icon name="list" size={18} color={colors.text} />
        <Text style={styles.sectionTitle}>Stop Sequence</Text>
      </View>
      <View style={styles.stopList}>
        {STOP_SEQUENCE.map((stop) => (
          <StopListItem
            key={stop.seq}
            stop={stop}
            onPress={stop.state === 'next' ? () => navigate('stopDetails') : undefined}
          />
        ))}
      </View>
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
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
