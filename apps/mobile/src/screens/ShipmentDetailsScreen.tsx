import React from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import { Avatar } from '../components/customer/Avatar';
import { IconBtn } from '../components/customer/IconBtn';
import { Pill } from '../components/customer/Pill';
import { Stepper } from '../components/customer/Stepper';
import { TopBar } from '../components/customer/TopBar';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
import { useNavigation } from '../navigation';

const DETAIL_ROWS = [
  { k: 'Receiver', v: 'John Doe' },
  { k: 'Address', v: '12, Palm Groove' },
  { k: 'Contact', v: '+234 - 123 - 201 - 419' },
  { k: 'Item', v: 'Samsung 75" Oled' },
];

const TIMELINE = [
  { time: '9:30am', date: '16 Jan 2026', msg: 'Package reached the local delivery center and is being sorted.' },
  { time: '12:00pm', date: '16 Jan 2026', msg: 'Package is out for delivery. Estimated delivery by 26 Jan 2026.' },
  { time: '3:45pm', date: '20 Jan 2026', msg: 'Package arrived at distribution center. Item is being processed.' },
];

export function ShipmentDetailsScreen() {
  const { navigate } = useNavigation();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <TopBar title="Details" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Tracking header */}
        <View style={styles.trackHead}>
          <View style={styles.trackLeft}>
            <View style={styles.pkgIcon}>
              <Icon name="pkg" size={22} color={C.ink} />
            </View>
            <View>
              <Text style={styles.idLabel}>Tracking ID:</Text>
              <View style={styles.idRow}>
                <Text style={styles.idValue}>RP-327-P21</Text>
                <Icon name="copy" size={15} color={C.muted} />
              </View>
            </View>
          </View>
          <Pill label="In Transit" tone="blue" />
        </View>

        {/* Stepper */}
        <View style={styles.stepperWrap}>
          <Stepper activeStep={1} />
        </View>

        {/* Track button */}
        <Pressable
          style={styles.trackBtn}
          onPress={() => navigate('inbox')}
          accessibilityRole="button"
        >
          <Icon name="navigate" size={17} color={C.white} />
          <Text style={styles.trackBtnText}>Track shipping</Text>
        </Pressable>

        {/* Delivery details */}
        <View style={styles.blueCard}>
          <View style={styles.blueCardTitle}>
            <Icon name="truck" size={17} color={C.blue} />
            <Text style={styles.blueCardHeading}>Delivery details</Text>
          </View>
          {DETAIL_ROWS.map((row) => (
            <View key={row.k} style={styles.detailRow}>
              <Text style={styles.detailKey}>{row.k}</Text>
              <Text style={styles.detailVal}>{row.v}</Text>
            </View>
          ))}
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Note</Text>
            <View style={styles.noteRow}>
              <Icon name="alertTriangle" size={14} color={C.red} />
              <Text style={styles.noteText}>Fragile</Text>
            </View>
          </View>
        </View>

        {/* Rider card */}
        <View style={styles.riderCard}>
          <View style={styles.riderLeft}>
            <Avatar name="Mr John" size={42} />
            <View>
              <Text style={styles.riderName}>Mr John</Text>
              <Text style={styles.riderSub}>Contact rider</Text>
            </View>
          </View>
          <View style={styles.riderActions}>
            <IconBtn onPress={() => navigate('inbox')} variant="light">
              <Icon name="message" size={17} color={C.ink} />
            </IconBtn>
            <IconBtn variant="dark">
              <Icon name="phone" size={16} color={C.white} />
            </IconBtn>
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.timelineCard}>
          <View style={styles.timelineHandle} />
          {TIMELINE.map((item, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <Text style={styles.timelineTime}>{item.time}</Text>
                <Text style={styles.timelineDate}>{item.date}</Text>
              </View>
              <View style={styles.timelineMiddle}>
                <View style={styles.timelineDot}>
                  <Icon name="check" size={12} color={C.white} strokeWidth={3} />
                </View>
                {i < TIMELINE.length - 1 && <View style={styles.timelineLine} />}
              </View>
              <Text style={styles.timelineMsg}>{item.msg}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.white },
  scroll: { padding: 20, paddingTop: 8, paddingBottom: 40, gap: 0 },
  trackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  trackLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pkgIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idLabel: { fontSize: 12, color: C.muted },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  idValue: { fontSize: 16, fontWeight: '700', color: C.ink },
  stepperWrap: { marginBottom: 22 },
  trackBtn: {
    backgroundColor: C.ink,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 18,
  },
  trackBtnText: { color: C.white, fontSize: 15, fontWeight: '600' },
  blueCard: {
    backgroundColor: C.blueBg,
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
  },
  blueCardTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  blueCardHeading: { fontSize: 14.5, fontWeight: '700', color: C.ink },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2F6BE420',
  },
  detailKey: { fontSize: 13.5, color: C.sub },
  detailVal: { fontSize: 13.5, fontWeight: '600', color: C.ink },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noteText: { fontSize: 13.5, fontWeight: '600', color: C.red },
  riderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 14,
    marginBottom: 16,
  },
  riderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  riderName: { fontSize: 14.5, fontWeight: '700', color: C.ink },
  riderSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  riderActions: { flexDirection: 'row', gap: 8 },
  timelineCard: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
  },
  timelineHandle: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#D7D7DA',
    alignSelf: 'center',
    marginBottom: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    paddingTop: 12,
    gap: 12,
  },
  timelineLeft: { width: 64, alignItems: 'flex-end' },
  timelineTime: { fontSize: 13, fontWeight: '700', color: C.ink },
  timelineDate: { fontSize: 10.5, color: C.muted, marginTop: 1 },
  timelineMiddle: { alignItems: 'center', width: 24 },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { flex: 1, width: 2, backgroundColor: '#E0E0E3', marginTop: 2, minHeight: 22 },
  timelineMsg: { flex: 1, fontSize: 12.5, color: C.sub, lineHeight: 18, paddingBottom: 8 },
});
