import { Pressable, StyleSheet, View } from 'react-native';
import { C } from './tokens';

export function IconBtn({
  children,
  onPress,
  variant = 'light',
  size = 40,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'dark' | 'light' | 'blue' | 'ghost';
  size?: number;
  style?: object;
}) {
  const bg =
    variant === 'dark' ? C.ink
    : variant === 'blue' ? C.blue
    : variant === 'ghost' ? 'transparent'
    : C.card;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.inner}>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  inner: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});
