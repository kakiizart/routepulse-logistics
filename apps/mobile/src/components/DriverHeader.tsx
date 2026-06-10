import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, TOUCH_TARGET } from '../theme';
import { Icon } from './Icon';
import { StatusBadge, type BadgeTone } from './StatusBadge';

/**
 * Light app header (the Stitch stop-details mock used a one-off black bar —
 * standardized to the light header per docs/ui-reference.md).
 * Brand variant: truck mark + "RoutePulse Driver" (+ optional subtitle row).
 * Back variant: back arrow + screen title + subtitle + status badge.
 */
export function DriverHeader(props: {
  title?: string;
  subtitle?: string;
  badge?: { tone: BadgeTone; label: string; dot?: boolean };
  onBack?: () => void;
}) {
  const { title, subtitle, badge, onBack } = props;

  if (onBack) {
    return (
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.backButton}
        >
          <Icon name="chevronLeft" size={22} color={colors.text} strokeWidth={2.2} />
        </Pressable>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {badge ? <StatusBadge tone={badge.tone} label={badge.label} dot={badge.dot} /> : null}
      </View>
    );
  }

  return (
    <View style={styles.bar}>
      <View style={styles.brandMark}>
        <Icon name="truck" size={18} color="#ffffff" />
      </View>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>RoutePulse Driver</Text>
        {subtitle ? (
          <View style={styles.subtitleRow}>
            <Text style={styles.subtitleMono}>{subtitle}</Text>
            {badge ? <StatusBadge tone={badge.tone} label={badge.label} dot={badge.dot} /> : null}
          </View>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notifications"
        style={styles.bellButton}
      >
        <Icon name="bell" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1, gap: 2 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textMuted },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subtitleMono: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  bellButton: {
    width: TOUCH_TARGET - 8,
    height: TOUCH_TARGET - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
