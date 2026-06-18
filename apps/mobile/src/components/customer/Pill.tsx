import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { C, R } from './tokens';

type Tone = 'blue' | 'green' | 'red' | 'gray';

const TONES: Record<Tone, { bg: string; color: string }> = {
  blue: { bg: C.blueBg, color: C.blue },
  green: { bg: C.greenBg, color: C.green },
  red: { bg: C.redBg, color: C.red },
  gray: { bg: C.card, color: C.sub },
};

export function Pill({ label, tone = 'gray' }: { label: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.text, { color: t.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: R.full,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 12, fontWeight: '600', letterSpacing: 0.2 },
});
