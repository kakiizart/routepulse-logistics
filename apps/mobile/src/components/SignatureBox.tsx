import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, radius } from '../theme';
import { ActionButton } from './ActionButton';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

/** Customer signature capture placeholder (real capture lands with the POD API). */
export function SignatureBox({ signed = true }: { signed?: boolean }) {
  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Customer Signature</Text>
        <StatusBadge tone="danger" label="Required" />
      </View>

      <View style={styles.box} accessibilityLabel={signed ? 'Signature captured' : 'Sign here'}>
        {signed ? (
          <Svg width="70%" height="60" viewBox="0 0 220 60">
            <Path
              d="M10 42 C 28 12, 42 50, 58 34 S 86 14, 98 36 C 106 50, 118 20, 134 30 S 168 46, 182 28 L 206 24"
              stroke={colors.navy900}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
          </Svg>
        ) : (
          <Text style={styles.placeholder}>Sign here</Text>
        )}
        <View style={styles.signLine} />
      </View>

      <ActionButton label="Clear Signature" variant="subtle" compact />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  box: {
    height: 130,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textFaint,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { fontSize: 15, color: colors.textFaint, fontStyle: 'italic' },
  signLine: {
    position: 'absolute',
    bottom: 22,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: colors.border,
  },
});
