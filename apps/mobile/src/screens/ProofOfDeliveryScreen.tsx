import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { Card } from '../components/Card';
import { ChecklistItem } from '../components/ChecklistItem';
import { DeliveryNotesCard } from '../components/DeliveryNotesCard';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { MobileAppShell } from '../components/MobileAppShell';
import { ProofPhotoCard } from '../components/ProofPhotoCard';
import { SignatureBox } from '../components/SignatureBox';
import { StatusBadge } from '../components/StatusBadge';
import { useDriverData } from '../lib/driver-data';
import { useNavigation } from '../navigation';
import { colors, radius } from '../theme';

const CHECKLIST = [
  'Package condition confirmed',
  'Customer received delivery',
  'Time window met',
  'Proof photo attached',
  'Signature captured',
];

const DEFAULT_NOTE = 'Left with receiving department.';

export function ProofOfDeliveryScreen() {
  const { navigate } = useNavigation();
  const { vm, submitProof, selectedStop } = useDriverData();
  const [busy, setBusy] = useState(false);
  const notesRef = useRef(DEFAULT_NOTE);
  const stop = selectedStop;

  if (!stop) {
    return (
      <MobileAppShell
        header={<DriverHeader title="Proof of Delivery" onBack={() => navigate('home')} />}
        activeTab="route"
      >
        <Card>
          <Text style={styles.allDoneText}>All stops completed — great work today.</Text>
        </Card>
      </MobileAppShell>
    );
  }

  const onSubmit = async () => {
    setBusy(true);
    // MVP: placeholder photo/signature values — real capture lands in a later phase.
    const ok = await submitProof(stop.shipmentId, {
      photoUrl: 'demo://proof-photo.jpg',
      signatureName: stop.contactName ?? 'Receiving desk',
      checklist: CHECKLIST,
      notes: notesRef.current,
    });
    setBusy(false);
    if (ok) {
      navigate('home');
    } else {
      Alert.alert('Submit failed', 'Could not submit proof of delivery. Please try again.');
    }
  };

  return (
    <MobileAppShell
      header={
        <DriverHeader
          title="Proof of Delivery"
          subtitle={`Stop ${stop.seq} of ${vm.day.stopsTotal}`}
          badge={{ tone: 'success', label: 'On Time', dot: true }}
          onBack={() => navigate('stopDetails')}
        />
      }
      activeTab="route"
    >
      {/* Delivery confirmation */}
      <Card style={styles.confirmCard}>
        <View style={styles.customerRow}>
          <View style={styles.customerTile}>
            <Icon name="building" size={22} color={colors.textBody} />
          </View>
          <View style={styles.customerBlock}>
            <Text style={styles.customerName}>{stop.name}</Text>
            <Text style={styles.address}>{stop.address}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.grid}>
          <View style={styles.gridCell}>
            <Text style={styles.gridLabel}>Delivered at</Text>
            <Text style={styles.gridValue}>{stop.deliveredAt}</Text>
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.gridLabel}>Delivery Window</Text>
            <Text style={styles.gridValue}>{stop.window}</Text>
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.gridLabel}>Status</Text>
            <Text style={[styles.gridValue, { color: colors.emerald }]}>On Time</Text>
          </View>
          <View style={styles.gridCell}>
            <Text style={styles.gridLabel}>Route ID</Text>
            <Text style={styles.gridValue}>{vm.day.routeCode}</Text>
          </View>
        </View>
      </Card>

      <ProofPhotoCard />

      <SignatureBox signed />

      {/* Delivery checklist */}
      <Card style={styles.checklistCard}>
        <View style={styles.checklistHeader}>
          <Text style={styles.checklistTitle}>Delivery Checklist</Text>
          <StatusBadge tone="success" label={`${CHECKLIST.length} of ${CHECKLIST.length}`} />
        </View>
        {CHECKLIST.map((item) => (
          <ChecklistItem key={item} label={item} checked />
        ))}
      </Card>

      <DeliveryNotesCard
        initialValue={DEFAULT_NOTE}
        onChangeText={(text) => {
          notesRef.current = text;
        }}
      />

      {/* Ready-to-submit banner */}
      <View style={styles.banner}>
        <Icon name="info" size={18} color={colors.textMuted} />
        <Text style={styles.bannerText}>
          Ready to submit. This will mark Stop {stop.seq} as delivered and notify dispatch.
        </Text>
      </View>

      <View style={styles.submitGroup}>
        <ActionButton
          label="Submit Proof of Delivery"
          icon="checkCircle"
          variant="primary"
          disabled={busy}
          onPress={() => void onSubmit()}
          accessibilityHint="Marks the stop delivered and returns to the route"
        />
        <ActionButton label="Save Draft" variant="ghost" disabled={busy} />
      </View>
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
  allDoneText: { fontSize: 15, fontWeight: '600', color: colors.textBody },
  confirmCard: { gap: 14 },
  customerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  customerTile: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: colors.slateTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerBlock: { flex: 1, gap: 2 },
  customerName: { fontSize: 18, fontWeight: '800', color: colors.text },
  address: { fontSize: 13, color: colors.textMuted },
  divider: { height: 1, backgroundColor: colors.borderLight },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  gridCell: { width: '50%', gap: 2, paddingRight: 8 },
  gridLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.textFaint,
  },
  gridValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  checklistCard: { gap: 4 },
  checklistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  checklistTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.slateTint,
    borderRadius: radius.md,
    padding: 12,
  },
  bannerText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.textBody },
  submitGroup: { gap: 10 },
});
