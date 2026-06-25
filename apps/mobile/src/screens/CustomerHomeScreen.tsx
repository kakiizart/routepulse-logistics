import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { Avatar } from '../components/customer/Avatar';
import { IconBtn } from '../components/customer/IconBtn';
import { Pill } from '../components/customer/Pill';
import { Shell } from '../components/customer/Shell';
import { Stepper } from '../components/customer/Stepper';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
import { getShipments } from '../lib/api-client';
import { useAuth } from '../lib/auth';
import { useNavigation } from '../navigation';
import type { ShipmentStatus } from '@routepulse/shared';

interface LiveTracking {
  id: string;
  statusLabel: string;
  tone: 'blue' | 'green' | 'gray';
  step: number;
  recentId: string | null;
}

function trackingStep(s: ShipmentStatus): number {
  if (s === 'delivered') return 2;
  if (s === 'in_transit' || s === 'assigned') return 1;
  return 0;
}

function trackingTone(s: ShipmentStatus): 'blue' | 'green' | 'gray' {
  if (s === 'delivered') return 'green';
  if (s === 'in_transit' || s === 'assigned') return 'blue';
  return 'gray';
}

function trackingLabel(s: ShipmentStatus): string {
  if (s === 'delivered') return 'Delivered';
  if (s === 'in_transit' || s === 'assigned') return 'In Transit';
  return 'Pending';
}

export function CustomerHomeScreen() {
  const { navigate } = useNavigation();
  const { accessToken } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [liveTracking, setLiveTracking] = useState<LiveTracking | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(true);

  useEffect(() => {
    getShipments(accessToken ?? undefined)
      .then((data) => {
        const active = data.find(
          (s) => s.status === 'in_transit' || s.status === 'assigned',
        ) ?? data.find((s) => s.status === 'pending');
        const recent = data.find((s) => s.status === 'delivered');
        if (active) {
          setLiveTracking({
            id: active.trackingNumber,
            statusLabel: trackingLabel(active.status),
            tone: trackingTone(active.status),
            step: trackingStep(active.status),
            recentId: recent?.trackingNumber ?? null,
          });
        }
      })
      .catch(() => {
        // keep null → render falls back to fixture values
      })
      .finally(() => setTrackingLoading(false));
  }, [accessToken]);

  const trackingId = liveTracking?.id ?? 'RP-327-P21';
  const pillLabel = liveTracking?.statusLabel ?? 'In Transit';
  const pillTone = liveTracking?.tone ?? 'blue';
  const stepperStep = liveTracking?.step ?? 1;
  const recentId = liveTracking?.recentId ?? 'RP-401-A36';

  return (
    <Shell activeTab="customerHome">
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar name="Victor A" size={42} />
          <View>
            <Text style={styles.greeting}>Hello, Victor</Text>
            <View style={styles.locationRow}>
              <Icon name="mapPin" size={12} color={C.muted} />
              <Text style={styles.location}>12, Palm Groove, Lagos</Text>
            </View>
          </View>
        </View>
        <IconBtn onPress={() => navigate('notifications')} variant="light">
          <View style={styles.bellWrap}>
            <Icon name="bell" size={19} color={C.ink} />
            <View style={styles.unreadDot} />
          </View>
        </IconBtn>
      </View>

      {/* Balance card */}
      <View style={styles.balanceCard}>
        <View style={styles.balRow}>
          <Text style={styles.balLabel}>Your balance</Text>
          <Pressable
            style={styles.topUpBtn}
            onPress={() => navigate('wallet')}
            accessibilityRole="button"
          >
            <Text style={styles.topUpText}>Top up</Text>
          </Pressable>
        </View>
        <View style={styles.amountRow}>
          <Text style={styles.balAmount}>{hidden ? '•••••' : '$245.00'}</Text>
          <Pressable onPress={() => setHidden((v) => !v)} accessibilityLabel="Toggle balance">
            <Icon name={hidden ? 'eyeOff' : 'eye'} size={18} color="#A7A7AD" />
          </Pressable>
        </View>
        <View style={styles.balActions}>
          <Pressable
            style={styles.balAction}
            onPress={() => navigate('newShipment')}
            accessibilityRole="button"
          >
            <Icon name="truck" size={17} color={C.white} />
            <Text style={styles.balActionText}>New shipping</Text>
          </Pressable>
          <Pressable
            style={styles.balAction}
            onPress={() => navigate('shipmentDetails')}
            accessibilityRole="button"
          >
            <Icon name="navigate" size={16} color={C.white} />
            <Text style={styles.balActionText}>Track shipping</Text>
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Icon name="search" size={18} color={C.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search shipping"
            placeholderTextColor={C.muted}
          />
        </View>
        <IconBtn variant="dark">
          <Icon name="sliders" size={18} color={C.white} />
        </IconBtn>
      </View>

      {/* Current tracking */}
      <Text style={[styles.sectionTitle, { marginHorizontal: 20 }]}>Current tracking</Text>
      <Pressable
        style={styles.trackingCard}
        onPress={() => navigate('shipmentDetails')}
        accessibilityRole="button"
      >
        {trackingLoading ? (
          <View style={styles.trackingLoader}>
            <ActivityIndicator size="small" color={C.ink} />
          </View>
        ) : (
          <>
            <View style={styles.trackingHead}>
              <View>
                <Text style={styles.trackingIdLabel}>Tracking ID:</Text>
                <Text style={styles.trackingId}>{trackingId}</Text>
              </View>
              <Pill label={pillLabel} tone={pillTone} />
            </View>
            <View style={styles.routeRow}>
              <View>
                <Text style={styles.routeLabel}>From:</Text>
                <Text style={styles.routeCity}>15, Idumota RD</Text>
                <Text style={styles.routeDate}>16 Jan 2026</Text>
              </View>
              <View style={styles.routeRight}>
                <Text style={styles.routeLabel}>To:</Text>
                <Text style={styles.routeCity}>21, Ikeja Lagos</Text>
                <Text style={styles.routeDate}>25 Jan 2026 (EST)</Text>
              </View>
            </View>
            <View style={styles.stepperWrap}>
              <Stepper activeStep={stepperStep} />
            </View>
          </>
        )}
      </Pressable>

      {/* Recent activities */}
      <View style={styles.recentHeader}>
        <Text style={styles.sectionTitle}>Recent activities</Text>
        <Pressable onPress={() => navigate('packages')} accessibilityRole="button">
          <Text style={styles.seeAll}>See all</Text>
        </Pressable>
      </View>
      <View style={styles.recentCard}>
        <View style={styles.recentTop}>
          <View>
            <Text style={styles.trackingIdLabel}>Tracking ID:</Text>
            <Text style={styles.recentId}>{recentId}</Text>
          </View>
          <View style={styles.recentRight}>
            <Text style={styles.trackingIdLabel}>Item:</Text>
            <Text style={styles.recentItem}>iPhone 17 Pro Max</Text>
          </View>
        </View>
        <View style={styles.recentBottom}>
          <Pill label="✓ Completed" tone="green" />
          <View style={styles.recentRight}>
            <Text style={styles.trackingIdLabel}>Date:</Text>
            <Text style={styles.recentDate}>12 Jan 2026</Text>
          </View>
        </View>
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
    paddingBottom: 16,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { fontSize: 15.5, fontWeight: '700', color: C.ink },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  location: { fontSize: 12.5, color: C.muted },
  bellWrap: { position: 'relative' },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 7,
    height: 7,
    borderRadius: 7,
    backgroundColor: C.red,
  },
  balanceCard: {
    backgroundColor: C.ink,
    borderRadius: 26,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 18,
  },
  balRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balLabel: { color: '#A7A7AD', fontSize: 13.5, fontWeight: '500' },
  topUpBtn: {
    backgroundColor: C.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topUpText: { color: C.ink, fontSize: 13.5, fontWeight: '600' },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  balAmount: { color: C.white, fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  balActions: { flexDirection: 'row', gap: 12, marginTop: 18 },
  balAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#2C2C30',
    borderRadius: 16,
    paddingVertical: 13,
  },
  balActionText: { color: C.white, fontSize: 13.5, fontWeight: '600' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 22,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.ink },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.ink, marginBottom: 12 },
  trackingCard: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
    marginHorizontal: 20,
    marginBottom: 22,
  },
  trackingLoader: { alignItems: 'center', paddingVertical: 24 },
  trackingHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  trackingIdLabel: { fontSize: 11.5, color: C.muted },
  trackingId: { fontSize: 15, fontWeight: '700', color: C.ink, marginTop: 2 },
  routeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  routeLabel: { fontSize: 11.5, color: C.muted },
  routeCity: { fontSize: 13.5, fontWeight: '600', color: C.ink, marginTop: 2 },
  routeDate: { fontSize: 11, color: C.muted, marginTop: 2 },
  routeRight: { alignItems: 'flex-end' },
  stepperWrap: { marginTop: 18 },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  seeAll: { fontSize: 13, fontWeight: '600', color: C.blue },
  recentCard: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
    marginHorizontal: 20,
    marginBottom: 24,
  },
  recentTop: { flexDirection: 'row', justifyContent: 'space-between' },
  recentId: { fontSize: 14, fontWeight: '700', color: C.ink, marginTop: 2 },
  recentItem: { fontSize: 13.5, fontWeight: '600', color: C.ink, marginTop: 2 },
  recentBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  recentDate: { fontSize: 13, fontWeight: '600', color: C.ink, marginTop: 2 },
  recentRight: { alignItems: 'flex-end' },
});
