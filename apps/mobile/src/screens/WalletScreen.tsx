import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import { TopBar } from '../components/customer/TopBar';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
const AMOUNTS = ['$20', '$50', '$100', 'Custom'];

const TRANSACTIONS: { label: string; sub: string; amount: string; inc: boolean; when: string }[] = [
  { label: 'Top up', sub: 'Visa •• 4291', amount: '+$100.00', inc: true, when: 'Today' },
  { label: 'Shipping · RP-327-P21', sub: 'Express delivery', amount: '-$24.00', inc: false, when: 'Yesterday' },
  { label: 'Top up', sub: 'Apple Pay', amount: '+$50.00', inc: true, when: '12 Jan' },
  { label: 'Shipping · RP-401-A36', sub: 'Standard delivery', amount: '-$18.50', inc: false, when: '10 Jan' },
];

export function WalletScreen() {
  const [selected, setSelected] = useState('$100');

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <TopBar title="Wallet" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Balance card */}
        <View style={styles.balanceCard}>
          <View style={styles.balRow}>
            <Text style={styles.balLabel}>Available balance</Text>
            <Icon name="wallet" size={18} color="#A7A7AD" />
          </View>
          <Text style={styles.balAmount}>$245.00</Text>
          <Text style={styles.cardNumber}>•••• •••• •••• 4291</Text>
        </View>

        {/* Add money */}
        <Text style={styles.sectionTitle}>Add money</Text>
        <View style={styles.amtRow}>
          {AMOUNTS.map((a, i) => (
            <Pressable
              key={a}
              onPress={() => setSelected(a)}
              style={[styles.amtChip, selected === a && styles.amtChipActive]}
              accessibilityRole="radio"
              accessibilityState={{ selected: selected === a }}
            >
              <Text style={[styles.amtText, selected === a && styles.amtTextActive]}>{a}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.topUpBtn} accessibilityRole="button" accessibilityLabel="Top up wallet">
          <Icon name="plus" size={17} color={C.white} />
          <Text style={styles.topUpText}>Top up wallet</Text>
        </Pressable>

        {/* Transactions */}
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Transactions</Text>
        <View style={styles.txList}>
          {TRANSACTIONS.map((tx, i) => (
            <View key={i} style={styles.txRow}>
              <View style={[styles.txIcon, tx.inc ? styles.txIconIn : styles.txIconOut]}>
                <Icon
                  name={tx.inc ? 'arrowDownLeft' : 'arrowUpRight'}
                  size={18}
                  color={tx.inc ? C.green : C.ink}
                />
              </View>
              <View style={styles.txMid}>
                <Text style={styles.txLabel} numberOfLines={1}>{tx.label}</Text>
                <Text style={styles.txSub}>{tx.sub} · {tx.when}</Text>
              </View>
              <Text style={[styles.txAmount, tx.inc ? styles.txAmtIn : styles.txAmtOut]}>
                {tx.amount}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.white },
  scroll: { padding: 20, paddingTop: 8, paddingBottom: 40 },
  balanceCard: {
    backgroundColor: C.ink,
    borderRadius: 24,
    padding: 22,
    marginBottom: 22,
  },
  balRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balLabel: { color: '#A7A7AD', fontSize: 13.5 },
  balAmount: { color: C.white, fontSize: 32, fontWeight: '700', letterSpacing: -0.5, marginTop: 10 },
  cardNumber: { color: '#76767C', fontSize: 13, marginTop: 14, letterSpacing: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 12 },
  amtRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  amtChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 13,
    backgroundColor: C.card,
  },
  amtChipActive: { backgroundColor: C.ink },
  amtText: { fontSize: 14, fontWeight: '700', color: C.ink },
  amtTextActive: { color: C.white },
  topUpBtn: {
    backgroundColor: C.ink,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  topUpText: { color: C.white, fontSize: 15, fontWeight: '600' },
  txList: { gap: 8 },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txIconIn: { backgroundColor: C.greenBg },
  txIconOut: { backgroundColor: C.white },
  txMid: { flex: 1, minWidth: 0 },
  txLabel: { fontSize: 13.5, fontWeight: '600', color: C.ink },
  txSub: { fontSize: 11.5, color: C.muted, marginTop: 1 },
  txAmount: { fontSize: 14, fontWeight: '700' },
  txAmtIn: { color: C.green },
  txAmtOut: { color: C.ink },
});
