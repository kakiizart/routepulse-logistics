import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { Card } from './Card';
import { StatusBadge, type BadgeTone } from './StatusBadge';

export interface DetailRow {
  label: string;
  value: string;
  badge?: { tone: BadgeTone; label: string };
  valueColor?: string;
}

/** Label/value list card (Delivery Details, POD confirmation grid). */
export function DeliveryDetailsCard({ title, rows }: { title: string; rows: DetailRow[] }) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
      </View>
      {rows.map((row, i) => (
        <View key={row.label} style={[styles.row, i === rows.length - 1 && styles.rowLast]}>
          <Text style={styles.label}>{row.label}</Text>
          {row.badge ? (
            <StatusBadge tone={row.badge.tone} label={row.badge.label} />
          ) : (
            <Text style={[styles.value, row.valueColor ? { color: row.valueColor } : null]}>
              {row.value}
            </Text>
          )}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  header: {
    backgroundColor: colors.slateTint,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 12,
  },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 14, color: colors.textMuted },
  value: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
    textAlign: 'right',
  },
});
