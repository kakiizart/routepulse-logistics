import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StopVm } from '../data';
import { colors, radius, TOUCH_TARGET } from '../theme';
import { Icon } from './Icon';

const STATE_META = {
  done: { trailing: 'Done', trailingColor: colors.textMuted },
  next: { trailing: '', trailingColor: colors.text },
  pending: { trailing: 'Pending', trailingColor: colors.textMuted },
  risk: { trailing: 'At Risk', trailingColor: colors.amber },
} as const;

/**
 * One row of the stop sequence. Consistent number-in-circle treatment for all
 * rows (the Stitch mock mixed "6." / bare "8" styles).
 */
export function StopListItem({ stop, onPress }: { stop: StopVm; onPress?: () => void }) {
  const meta = STATE_META[stop.state];
  const isNext = stop.state === 'next';
  const isDone = stop.state === 'done';
  const isRisk = stop.state === 'risk';

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Stop ${stop.seq}: ${stop.name}, ${
        isNext ? `next stop, ETA ${stop.eta}` : meta.trailing
      }`}
      accessibilityHint={onPress ? 'Opens stop details' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.row,
        isNext && styles.rowNext,
        isRisk && styles.rowRisk,
      ]}
    >
      <View
        style={[
          styles.seqCircle,
          isDone && styles.seqDone,
          isNext && styles.seqNext,
          isRisk && styles.seqRisk,
        ]}
      >
        {isDone ? (
          <Icon name="check" size={14} color="#ffffff" strokeWidth={2.6} />
        ) : isNext ? (
          <Icon name="truck" size={14} color="#ffffff" />
        ) : (
          <Text style={[styles.seqText, isRisk && { color: colors.amber }]}>{stop.seq}</Text>
        )}
      </View>

      <Text
        style={[
          styles.name,
          isDone && styles.nameDone,
          isNext && styles.nameNext,
        ]}
        numberOfLines={1}
      >
        {stop.name}
      </Text>

      <Text
        style={[
          styles.trailing,
          { color: meta.trailingColor },
          isNext && styles.trailingNext,
        ]}
      >
        {isNext ? stop.eta : meta.trailing}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: TOUCH_TARGET + 8,
  },
  rowNext: {
    borderColor: colors.navy900,
    borderLeftWidth: 4,
    backgroundColor: colors.blueTint,
  },
  rowRisk: { backgroundColor: colors.amberTint, borderColor: '#fde68a' },
  seqCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  seqDone: { backgroundColor: colors.emeraldBright, borderColor: colors.emeraldBright },
  seqNext: { backgroundColor: colors.navy900, borderColor: colors.navy900 },
  seqRisk: { backgroundColor: colors.card, borderColor: colors.amberBright },
  seqText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textBody,
    fontVariant: ['tabular-nums'],
  },
  name: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  nameDone: { color: colors.textMuted, textDecorationLine: 'line-through', fontWeight: '500' },
  nameNext: { fontWeight: '800' },
  trailing: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  trailingNext: { fontWeight: '800', color: colors.text },
});
