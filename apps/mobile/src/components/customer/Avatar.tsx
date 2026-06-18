import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';

const GRADIENTS = [
  ['#5B8DEF', '#8B5CF6'],
  ['#F59E0B', '#EF4444'],
  ['#10B981', '#059669'],
  ['#6366F1', '#8B5CF6'],
  ['#EC4899', '#8B5CF6'],
  ['#0EA5E9', '#6366F1'],
  ['#F97316', '#EF4444'],
] as const;

function gradientFromName(name: string): readonly [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}

export function Avatar({ name, size = 40, style }: { name: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const initials = name
    .split(' ')
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const [c1, c2] = gradientFromName(name);
  return (
    <LinearGradient
      colors={[c1, c2]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.base, { width: size, height: size, borderRadius: size / 2 }, style as ViewStyle]}
    >
      <Text style={[styles.text, { fontSize: size * 0.37 }]}>{initials}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  text: { color: '#FFFFFF', fontWeight: '700', letterSpacing: 0.5 },
});
