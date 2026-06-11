import { StyleSheet, Text, View } from 'react-native';
import type { DayVm } from '../data';
import { colors, radius, shadowOverlay } from '../theme';
import { Icon } from './Icon';

function Stat({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

/** Floating bottom sheet on the route map: progress bar + day stats + risk chip. */
export function ProgressSheet({ day, riskTitle }: { day: DayVm; riskTitle?: string | null }) {
  return (
    <View style={styles.sheet}>
      <View style={styles.headerRow}>
        <Text style={styles.headline}>
          {day.stopsCompleted} of {day.stopsTotal} stops completed
        </Text>
        {riskTitle ? (
          <View style={styles.riskChip}>
            <Icon name="alertTriangle" size={14} color={colors.amber} strokeWidth={2.2} />
            <Text style={styles.riskText}>{riskTitle}</Text>
          </View>
        ) : null}
      </View>

      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: day.completePct }}
      >
        <View style={[styles.fillDone, { width: `${day.completePct}%` }]} />
        {riskTitle ? <View style={styles.fillRisk} /> : null}
      </View>

      <View style={styles.statsRow}>
        <Stat label="Remaining" value={`${day.remainingMiles} mi`} />
        <Stat label="Est. Finish" value={day.estFinish} />
        <Stat label="Efficiency" value={`${day.efficiencyPct}%`} valueColor={colors.blue} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 12,
    ...shadowOverlay,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headline: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  riskChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.amberTint,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  riskText: { fontSize: 12, fontWeight: '700', color: colors.amber },
  track: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.slateTint,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  fillDone: { height: '100%', backgroundColor: colors.navy900 },
  fillRisk: { height: '100%', width: 14, backgroundColor: colors.amberBright },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 12,
  },
  stat: { flex: 1, gap: 2 },
  statLabel: { fontSize: 12, color: colors.textMuted },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
});
