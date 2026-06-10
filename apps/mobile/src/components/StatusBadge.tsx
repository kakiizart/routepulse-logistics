import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONES: Record<BadgeTone, { bg: string; fg: string }> = {
  success: { bg: colors.emeraldTint, fg: colors.emerald },
  warning: { bg: colors.amberTint, fg: colors.amber },
  danger: { bg: colors.redTint, fg: colors.red },
  info: { bg: colors.blueTint, fg: colors.blue },
  neutral: { bg: colors.slateTint, fg: colors.textMuted },
};

/** Soft-square tinted status badge (4px radius per Kinetic Precision). */
export function StatusBadge({
  tone,
  label,
  dot = false,
}: {
  tone: BadgeTone;
  label: string;
  dot?: boolean;
}) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: t.fg }]} /> : null}
      <Text style={[styles.label, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
