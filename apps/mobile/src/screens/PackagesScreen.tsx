import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { IconBtn } from '../components/customer/IconBtn';
import { Pill } from '../components/customer/Pill';
import { Shell } from '../components/customer/Shell';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
import { useNavigation } from '../navigation';

type Filter = 'All' | 'In Transit' | 'Delivered' | 'Pending';
type PkgTone = 'blue' | 'green' | 'gray';

const FILTERS: Filter[] = ['All', 'In Transit', 'Delivered', 'Pending'];

const PACKAGES = [
  { id: 'RP-327-P21', from: 'Idumota', to: 'Ikeja', status: 'In Transit' as Filter, tone: 'blue' as PkgTone, date: '25 Jan' },
  { id: 'RP-219-T07', from: 'Apapa', to: 'Victoria Is.', status: 'In Transit' as Filter, tone: 'blue' as PkgTone, date: '26 Jan' },
  { id: 'RP-401-A36', from: 'Yaba', to: 'Lekki', status: 'Delivered' as Filter, tone: 'green' as PkgTone, date: '12 Jan' },
  { id: 'RP-512-K88', from: 'Surulere', to: 'Ikoyi', status: 'Pending' as Filter, tone: 'gray' as PkgTone, date: '28 Jan' },
  { id: 'RP-188-Q14', from: 'Festac', to: 'Ajah', status: 'Delivered' as Filter, tone: 'green' as PkgTone, date: '08 Jan' },
];

export function PackagesScreen() {
  const { navigate } = useNavigation();
  const [filter, setFilter] = useState<Filter>('All');

  const shown = filter === 'All' ? PACKAGES : PACKAGES.filter((p) => p.status === filter);

  return (
    <Shell activeTab="packages">
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Packages</Text>
        <IconBtn onPress={() => navigate('newShipment')} variant="dark">
          <Icon name="plus" size={18} color={C.white} />
        </IconBtn>
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={styles.filtersScroll}
      >
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.chip, filter === f && styles.chipActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: filter === f }}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Package cards */}
      <View style={styles.list}>
        {shown.map((pkg) => (
          <Pressable
            key={pkg.id}
            onPress={() => navigate('shipmentDetails')}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel={`Shipment ${pkg.id}`}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.pkgId}>{pkg.id}</Text>
              <Pill label={pkg.status} tone={pkg.tone} />
            </View>
            <View style={styles.routeRow}>
              <Text style={styles.city}>{pkg.from}</Text>
              <View style={styles.routeMiddle}>
                <View style={styles.dash} />
                <Icon name="truck" size={14} color={C.muted} />
                <View style={styles.dash} />
              </View>
              <Text style={[styles.city, styles.cityRight]}>{pkg.to}</Text>
            </View>
            <View style={styles.dateRow}>
              <Icon name="clock" size={12} color={C.muted} />
              <Text style={styles.dateText}>Est. {pkg.date}</Text>
            </View>
          </Pressable>
        ))}
        {shown.length === 0 && (
          <View style={styles.empty}>
            <Icon name="pkg" size={40} color={C.muted} />
            <Text style={styles.emptyText}>No {filter.toLowerCase()} shipments</Text>
          </View>
        )}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 0,
  },
  pageTitle: { fontSize: 22, fontWeight: '700', color: C.ink },
  filtersScroll: { marginTop: 18 },
  filters: { paddingHorizontal: 20, gap: 8, paddingBottom: 4 },
  chip: {
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: C.card,
  },
  chipActive: { backgroundColor: C.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: C.sub },
  chipTextActive: { color: C.white },
  list: { padding: 20, paddingTop: 18, gap: 12 },
  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    gap: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pkgId: { fontSize: 14.5, fontWeight: '700', color: C.ink },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  city: { fontSize: 13, fontWeight: '600', color: C.ink },
  cityRight: { textAlign: 'right' },
  routeMiddle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  dash: { flex: 1, height: 1, borderTopWidth: 1.5, borderColor: '#D0D0D3', borderStyle: 'dashed' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { fontSize: 11.5, color: C.muted },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  emptyText: { fontSize: 15, color: C.muted },
});
