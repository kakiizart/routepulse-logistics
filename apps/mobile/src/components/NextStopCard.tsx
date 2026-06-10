import { StyleSheet, Text, View } from 'react-native';
import { NEXT_STOP, shortAddress } from '../data';
import { colors, radius, shadowCard } from '../theme';
import { ActionButton } from './ActionButton';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';

/**
 * Highlighted next-stop card with the signature offset "Next Stop" corner tag
 * from the Stitch mock.
 */
export function NextStopCard({
  onNavigate,
  onDetails,
}: {
  onNavigate?: () => void;
  onDetails?: () => void;
}) {
  const c = NEXT_STOP.customer;
  return (
    <View style={styles.wrapper}>
      <View style={styles.tag}>
        <Text style={styles.tagText}>Next Stop</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.nameRow}>
          <Icon name="mapPin" size={18} color={colors.navy900} />
          <Text style={styles.name}>{c.name}</Text>
        </View>
        <Text style={styles.address}>{shortAddress(c)}</Text>

        <View style={styles.windowPanel}>
          <View style={styles.windowCol}>
            <Text style={styles.windowLabel}>Window</Text>
            <Text style={styles.windowValue}>{NEXT_STOP.window}</Text>
          </View>
          <View style={[styles.windowCol, styles.windowColRight]}>
            <Text style={styles.windowLabel}>ETA</Text>
            <Text style={[styles.windowValue, styles.etaValue]}>{NEXT_STOP.eta}</Text>
          </View>
        </View>

        <StatusBadge tone="danger" label={NEXT_STOP.priorityLabel} />

        <View style={styles.buttons}>
          <ActionButton
            label="Navigate"
            icon="navigate"
            variant="primary"
            onPress={onNavigate}
            accessibilityHint="Opens the route map"
          />
          {onDetails ? (
            <ActionButton
              label="Stop Details"
              variant="ghost"
              onPress={onDetails}
              accessibilityHint="Opens details for this stop"
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingTop: 12 },
  tag: {
    position: 'absolute',
    top: 0,
    right: 12,
    zIndex: 1,
    backgroundColor: colors.navy900,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.navy900,
    padding: 16,
    gap: 12,
    ...shadowCard,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 88 },
  name: { fontSize: 18, fontWeight: '800', color: colors.text, flexShrink: 1 },
  address: { fontSize: 14, color: colors.textMuted, marginTop: -6 },
  windowPanel: {
    flexDirection: 'row',
    backgroundColor: colors.slateTint,
    borderRadius: radius.md,
    padding: 12,
  },
  windowCol: { flex: 1.4, gap: 2 },
  windowColRight: { flex: 1, alignItems: 'flex-end' },
  windowLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  windowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textBody,
    fontVariant: ['tabular-nums'],
  },
  etaValue: { fontWeight: '800', color: colors.text },
  buttons: { gap: 8 },
});
