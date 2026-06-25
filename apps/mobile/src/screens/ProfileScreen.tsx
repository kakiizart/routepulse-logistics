import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { Avatar } from '../components/customer/Avatar';
import { Shell } from '../components/customer/Shell';
import { C } from '../components/customer/tokens';
import { Icon, type IconName } from '../components/Icon';
import { getShipments } from '../lib/api-client';
import { useAuth } from '../lib/auth';
import { useNavigation } from '../navigation';

type GroupItem = [IconName, string];
type SettingsGroup = [string, GroupItem[]];

const GROUPS: SettingsGroup[] = [
  ['Account', [
    ['user', 'Personal information'],
    ['mapPin', 'Saved addresses'],
    ['creditCard', 'Payment methods'],
  ]],
  ['Preferences', [
    ['bell', 'Notifications'],
    ['globe', 'Language'],
    ['moon', 'Appearance'],
  ]],
  ['Support', [
    ['helpCircle', 'Help center'],
    ['shield', 'Privacy & security'],
  ]],
];

const FIXTURE_STATS: [string, string][] = [
  ['24', 'Shipments'],
  ['2', 'In transit'],
  ['21', 'Delivered'],
];

export function ProfileScreen() {
  const { navigate } = useNavigation();
  const { accessToken } = useAuth();
  const [stats, setStats] = useState<[string, string][]>(FIXTURE_STATS);

  useEffect(() => {
    getShipments(accessToken ?? undefined)
      .then((data) => {
        const inTransit = data.filter(
          (s) => s.status === 'in_transit' || s.status === 'assigned',
        ).length;
        const delivered = data.filter((s) => s.status === 'delivered').length;
        setStats([
          [String(data.length), 'Shipments'],
          [String(inTransit), 'In transit'],
          [String(delivered), 'Delivered'],
        ]);
      })
      .catch(() => {
        // keep FIXTURE_STATS
      });
  }, [accessToken]);

  return (
    <Shell activeTab="profile">
      {/* Title */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Profile</Text>
      </View>

      {/* Avatar row */}
      <View style={styles.profileRow}>
        <Avatar name="Victor A" size={62} />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>Victor Adewale</Text>
          <Text style={styles.profileEmail}>victor@routepulse.app</Text>
        </View>
        <Pressable style={styles.editBtn} accessibilityRole="button" accessibilityLabel="Edit profile">
          <Text style={styles.editBtnText}>Edit</Text>
        </Pressable>
      </View>

      {/* Stats */}
      <View style={styles.statsCard}>
        {stats.map(([n, l], i) => (
          <View key={l} style={[styles.stat, i > 0 && styles.statBorder]}>
            <Text style={styles.statValue}>{n}</Text>
            <Text style={styles.statLabel}>{l}</Text>
          </View>
        ))}
      </View>

      {/* Settings groups */}
      {GROUPS.map(([title, items]) => (
        <View key={title} style={styles.group}>
          <Text style={styles.groupTitle}>{title}</Text>
          <View style={styles.groupCard}>
            {items.map(([iconName, label], i) => (
              <Pressable
                key={label}
                style={[styles.settingsRow, i < items.length - 1 && styles.rowBorder]}
                accessibilityRole="button"
                accessibilityLabel={label}
              >
                <View style={styles.rowIcon}>
                  <Icon name={iconName} size={17} color={C.ink} />
                </View>
                <Text style={styles.rowLabel}>{label}</Text>
                <Icon name="chevronRight" size={18} color={C.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}

      {/* Log out */}
      <Pressable
        style={styles.logoutBtn}
        onPress={() => navigate('onboarding')}
        accessibilityRole="button"
        accessibilityLabel="Log out"
      >
        <Icon name="logOut" size={17} color={C.red} />
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>

      <Text style={styles.version}>RoutePulse · v1.0.0</Text>
    </Shell>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 0 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: C.ink },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    marginTop: 18,
    marginBottom: 18,
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 17, fontWeight: '700', color: C.ink },
  profileEmail: { fontSize: 13, color: C.muted, marginTop: 2 },
  editBtn: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  editBtnText: { fontSize: 13, fontWeight: '600', color: C.ink },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  stat: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderLeftColor: C.line },
  statValue: { fontSize: 20, fontWeight: '700', color: C.ink },
  statLabel: { fontSize: 11.5, color: C.muted, marginTop: 2 },
  group: { paddingHorizontal: 20, marginBottom: 20 },
  groupTitle: { fontSize: 12.5, fontWeight: '600', color: C.muted, marginBottom: 8 },
  groupCard: { backgroundColor: C.card, borderRadius: 18, overflow: 'hidden' },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    paddingHorizontal: 16,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.line },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: C.ink },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.redBg,
    borderRadius: 16,
    paddingVertical: 15,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  logoutText: { fontSize: 14.5, fontWeight: '700', color: C.red },
  version: { fontSize: 11.5, color: C.muted, textAlign: 'center', marginBottom: 16 },
});
