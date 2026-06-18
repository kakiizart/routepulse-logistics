import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import { TopBar } from '../components/customer/TopBar';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
import { useNavigation } from '../navigation';

type Category = 'Documents' | 'Electronics' | 'Fragile' | 'Food';
type Speed = 'standard' | 'express';

const CATEGORIES: Category[] = ['Documents', 'Electronics', 'Fragile', 'Food'];

const SPEEDS = [
  { key: 'standard' as Speed, label: 'Standard', sub: '2–3 days', price: '$12.50' },
  { key: 'express' as Speed, label: 'Express', sub: 'Same day', price: '$24.00' },
];

const FIELDS = [
  { label: 'Pickup address', icon: 'mapPin' as const, ph: '15, Idumota RD, Lagos' },
  { label: 'Delivery address', icon: 'navigate' as const, ph: '21, Ikeja, Lagos' },
  { label: 'Receiver name', icon: 'user' as const, ph: 'John Doe' },
  { label: 'Receiver contact', icon: 'phone' as const, ph: '+234 123 201 419' },
  { label: 'Item description', icon: 'pkg' as const, ph: 'Samsung 75" Oled TV' },
];

export function NewShipmentScreen() {
  const { navigate } = useNavigation();
  const [values, setValues] = useState(['', '', '', '', '']);
  const [category, setCategory] = useState<Category>('Electronics');
  const [speed, setSpeed] = useState<Speed>('express');

  const total = speed === 'express' ? '$24.00' : '$12.50';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <TopBar title="New shipment" />
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Fields */}
          {FIELDS.map((f, i) => (
            <View key={f.label} style={styles.field}>
              <Text style={styles.fieldLabel}>{f.label}</Text>
              <View style={styles.inputRow}>
                <Icon name={f.icon} size={18} color={C.muted} />
                <TextInput
                  style={styles.input}
                  placeholder={f.ph}
                  placeholderTextColor={C.muted}
                  value={values[i]}
                  onChangeText={(v) => setValues((prev) => { const n = [...prev]; n[i] = v; return n; })}
                />
              </View>
            </View>
          ))}

          {/* Category */}
          <Text style={styles.sectionLabel}>Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, category === cat && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: category === cat }}
              >
                <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Speed */}
          <Text style={styles.sectionLabel}>Delivery speed</Text>
          <View style={styles.speedRow}>
            {SPEEDS.map((s) => (
              <Pressable
                key={s.key}
                onPress={() => setSpeed(s.key)}
                style={[styles.speedCard, speed === s.key && styles.speedCardActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: speed === s.key }}
              >
                <View style={styles.speedTop}>
                  <Text style={styles.speedLabel}>{s.label}</Text>
                  {speed === s.key && <Icon name="check" size={15} color={C.ink} strokeWidth={3} />}
                </View>
                <Text style={styles.speedSub}>{s.sub}</Text>
                <Text style={styles.speedPrice}>{s.price}</Text>
              </Pressable>
            ))}
          </View>

          {/* Total */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total cost</Text>
            <Text style={styles.totalValue}>{total}</Text>
          </View>

          {/* CTA */}
          <Pressable
            style={styles.createBtn}
            onPress={() => navigate('shipmentDetails')}
            accessibilityRole="button"
            accessibilityLabel="Create shipment"
          >
            <Text style={styles.createBtnText}>Create shipment</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.white },
  kav: { flex: 1 },
  scroll: { padding: 20, paddingTop: 8, paddingBottom: 40 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 12.5, fontWeight: '500', color: C.sub },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 7,
  },
  input: { flex: 1, fontSize: 14, color: C.ink },
  sectionLabel: { fontSize: 12.5, fontWeight: '500', color: C.sub, marginTop: 2, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: C.card,
  },
  chipActive: { backgroundColor: C.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: C.sub },
  chipTextActive: { color: C.white },
  speedRow: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  speedCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  speedCardActive: { borderColor: C.ink, backgroundColor: C.soft },
  speedTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  speedLabel: { fontSize: 14, fontWeight: '700', color: C.ink },
  speedSub: { fontSize: 11.5, color: C.muted, marginTop: 3 },
  speedPrice: { fontSize: 13, fontWeight: '700', color: C.ink, marginTop: 6 },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 16,
  },
  totalLabel: { fontSize: 13.5, color: C.sub },
  totalValue: { fontSize: 18, fontWeight: '700', color: C.ink },
  createBtn: {
    backgroundColor: C.ink,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  createBtnText: { color: C.white, fontSize: 15, fontWeight: '600' },
});
