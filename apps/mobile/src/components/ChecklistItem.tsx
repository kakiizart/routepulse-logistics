import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { Icon } from './Icon';

/** One row of the delivery checklist (static checked/unchecked state). */
export function ChecklistItem({ label, checked }: { label: string; checked: boolean }) {
  return (
    <View
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Icon name="check" size={13} color="#ffffff" strokeWidth={2.8} /> : null}
      </View>
      <Text style={[styles.label, checked && styles.labelChecked]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  boxChecked: { backgroundColor: colors.emeraldBright, borderColor: colors.emeraldBright },
  label: { fontSize: 15, color: colors.textBody, flex: 1 },
  labelChecked: { color: colors.text, fontWeight: '600' },
});
