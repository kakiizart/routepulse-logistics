import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, TOUCH_TARGET } from '../theme';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'ghost' | 'subtle' | 'danger-ghost';

const VARIANTS: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.navy900, fg: '#ffffff' },
  ghost: { bg: colors.card, fg: colors.textBody, border: colors.border },
  subtle: { bg: colors.slateTint, fg: colors.textBody },
  'danger-ghost': { bg: colors.card, fg: colors.red, border: colors.border },
};

/** Large-touch-target button (≥48px) for gloved/driving-adjacent use. */
export function ActionButton({
  label,
  icon,
  variant = 'ghost',
  onPress,
  disabled = false,
  compact = false,
  accessibilityHint,
}: {
  label: string;
  icon?: IconName;
  variant?: Variant;
  onPress?: () => void;
  disabled?: boolean;
  /** Slightly shorter — for inline pairs like Call / Message. */
  compact?: boolean;
  accessibilityHint?: string;
}) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: v.bg,
          borderColor: v.border ?? v.bg,
          minHeight: compact ? 44 : TOUCH_TARGET,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={v.fg} /> : null}
      <Text style={[styles.label, { color: v.fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexGrow: 1,
    flexBasis: 0,
  },
  label: { fontSize: 15, fontWeight: '700' },
});
