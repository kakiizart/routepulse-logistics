import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { Icon } from './Icon';

/** Amber at-risk banner with an inline action link. */
export function AlertCard({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Icon name="alertTriangle" size={18} color={colors.amber} strokeWidth={2} />
        <Text style={styles.title}>{title}</Text>
        {actionLabel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            style={styles.action}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.amberTint,
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: radius.lg,
    padding: 14,
    gap: 6,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.amber,
  },
  action: { minHeight: 32, justifyContent: 'center' },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    textDecorationLine: 'underline',
  },
  body: { fontSize: 14, lineHeight: 20, color: colors.textBody, paddingLeft: 26 },
});
