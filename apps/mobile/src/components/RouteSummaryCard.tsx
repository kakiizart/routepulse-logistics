import { StyleSheet, Text, View } from 'react-native';
import type { DayVm } from '../data';
import { colors, radius } from '../theme';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** Today's route at a glance: stop counts, progress, finish estimate, efficiency. */
export function RouteSummaryCard({ day }: { day: DayVm }) {
  return (
    <Card>
      <View style={styles.headerRow}>
        <Text style={styles.routeId}>Route ID: {day.routeCode}</Text>
        <StatusBadge tone="info" label={day.status} dot />
      </View>

      <View style={styles.divider} />

      <View style={styles.statsRow}>
        <Stat value={String(day.stopsTotal)} label="Total Stops" />
        <Stat value={String(day.stopsCompleted)} label="Completed" />
        <Stat value={String(day.stopsRemaining)} label="Remaining" />
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.progressText}>{day.completePct}% Complete</Text>
        <Text style={styles.progressText}>{day.remainingMiles} mi remaining</Text>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: day.completePct }}
      >
        <View style={[styles.fill, { width: `${day.completePct}%` }]} />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerItem}>
          Est. finish <Text style={styles.footerStrong}>{day.estFinish}</Text>
        </Text>
        <Text style={styles.footerItem}>
          Route efficiency{' '}
          <Text style={[styles.footerStrong, { color: colors.blue }]}>{day.efficiencyPct}%</Text>
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  routeId: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  divider: { height: 1, backgroundColor: colors.borderLight, marginVertical: 14 },
  statsRow: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  statLabel: { fontSize: 12, color: colors.textMuted },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 6,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textBody,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.slateTint,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.navy900 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  footerItem: { fontSize: 13, color: colors.textMuted },
  footerStrong: {
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
});
