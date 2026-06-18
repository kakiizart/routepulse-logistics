import React from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import { TopBar } from '../components/customer/TopBar';
import { C } from '../components/customer/tokens';
import { Icon, type IconName } from '../components/Icon';

type NotifItem = {
  icon: IconName;
  iconBg: string;
  iconColor: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
};

const TODAY: NotifItem[] = [
  {
    icon: 'truck',
    iconBg: C.blueBg,
    iconColor: C.blue,
    title: 'Out for delivery',
    desc: 'RP-327-P21 is on its way. ETA 26 Jan.',
    time: '12:00pm',
    unread: true,
  },
  {
    icon: 'wallet',
    iconBg: C.greenBg,
    iconColor: C.green,
    title: 'Top up successful',
    desc: '$100.00 was added to your wallet.',
    time: '9:30am',
    unread: true,
  },
];

const EARLIER: NotifItem[] = [
  {
    icon: 'checkCheck',
    iconBg: C.greenBg,
    iconColor: C.green,
    title: 'Delivered',
    desc: 'RP-401-A36 was delivered to Lekki.',
    time: 'Yesterday',
    unread: false,
  },
  {
    icon: 'bell',
    iconBg: C.card,
    iconColor: C.sub,
    title: 'Price update',
    desc: 'Express rates updated for your area.',
    time: '14 Jan',
    unread: false,
  },
  {
    icon: 'shield',
    iconBg: C.redBg,
    iconColor: C.red,
    title: 'New sign-in',
    desc: 'New login from Chrome on Windows.',
    time: '12 Jan',
    unread: false,
  },
];

function NotifRow({ item }: { item: NotifItem }) {
  return (
    <View style={[styles.row, item.unread && styles.rowUnread]}>
      <View style={[styles.iconWrap, { backgroundColor: item.iconBg }]}>
        <Icon name={item.icon} size={18} color={item.iconColor} />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.rowTitle}>{item.title}</Text>
          <Text style={styles.rowTime}>{item.time}</Text>
        </View>
        <Text style={styles.rowDesc}>{item.desc}</Text>
      </View>
      {item.unread && <View style={styles.unreadDot} />}
    </View>
  );
}

export function NotificationsScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <TopBar
        title="Notifications"
        right={
          <Pressable accessibilityRole="button">
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Today */}
        <Text style={styles.groupLabel}>Today</Text>
        <View style={styles.group}>
          {TODAY.map((item, i) => (
            <View key={item.title} style={i < TODAY.length - 1 && styles.divider}>
              <NotifRow item={item} />
            </View>
          ))}
        </View>

        {/* Earlier */}
        <Text style={[styles.groupLabel, { marginTop: 14 }]}>Earlier</Text>
        <View style={styles.group}>
          {EARLIER.map((item, i) => (
            <View key={item.title} style={i < EARLIER.length - 1 && styles.divider}>
              <NotifRow item={item} />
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
  clearText: { fontSize: 12, fontWeight: '600', color: C.blue },
  groupLabel: { fontSize: 12.5, fontWeight: '600', color: C.muted, marginBottom: 10 },
  group: { gap: 0 },
  divider: { borderBottomWidth: 1, borderBottomColor: C.line },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
  },
  rowUnread: { backgroundColor: C.soft },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  rowTime: { fontSize: 11, color: C.muted },
  rowDesc: { fontSize: 12.5, color: C.sub, marginTop: 3, lineHeight: 18 },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 7,
    backgroundColor: C.blue,
    marginTop: 4,
    flexShrink: 0,
  },
});
