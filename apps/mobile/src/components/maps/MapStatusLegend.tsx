/** Compact marker-color legend overlaid on the driver map. Pure RN — no map import. */
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadowCard } from '../../theme';
import { MAP_LEGEND_ITEMS } from './marker-style';

export function MapStatusLegend() {
  return (
    <View style={styles.legend}>
      {MAP_LEGEND_ITEMS.map((item) => (
        <View key={item.label} style={styles.row}>
          <View
            style={[
              styles.dot,
              { backgroundColor: item.color, borderColor: item.border ?? item.color },
            ]}
          />
          <Text style={styles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 5,
    ...shadowCard,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5 },
  label: { fontSize: 11, fontWeight: '700', color: colors.textBody },
});
