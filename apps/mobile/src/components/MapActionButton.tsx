import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, shadowCard, TOUCH_TARGET } from '../theme';
import { Icon, type IconName } from './Icon';

/** Floating square map control (recenter, layers, traffic, call dispatch). */
export function MapActionButton({
  icon,
  label,
  onPress,
  emphasis = false,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  emphasis?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        emphasis && styles.emphasis,
        pressed && { opacity: 0.85 },
      ]}
    >
      <Icon name={icon} size={20} color={emphasis ? '#ffffff' : colors.textBody} />
      <Text style={[styles.label, emphasis && styles.labelEmphasis]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: TOUCH_TARGET + 14,
    minHeight: TOUCH_TARGET + 6,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 7,
    ...shadowCard,
  },
  emphasis: { backgroundColor: colors.navy900, borderColor: colors.navy900 },
  label: { fontSize: 9.5, fontWeight: '700', color: colors.textMuted },
  labelEmphasis: { color: '#ffffff' },
});
