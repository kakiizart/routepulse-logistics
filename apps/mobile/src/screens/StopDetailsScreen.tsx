import { StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { Card } from '../components/Card';
import { DeliveryDetailsCard } from '../components/DeliveryDetailsCard';
import { DeliveryNotesCard } from '../components/DeliveryNotesCard';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { MapPreview } from '../components/MapPreview';
import { MobileAppShell } from '../components/MobileAppShell';
import { DAY, NEXT_STOP, ROUTE, VEHICLE, displayPhone, shortAddress } from '../data';
import { useNavigation } from '../navigation';
import { colors, radius } from '../theme';

export function StopDetailsScreen() {
  const { navigate } = useNavigation();
  const customer = NEXT_STOP.customer;

  return (
    <MobileAppShell
      header={
        <DriverHeader
          title="Stop Details"
          subtitle={`Stop ${NEXT_STOP.seq} of ${DAY.stopsTotal}`}
          badge={{ tone: 'info', label: 'Next Stop', dot: true }}
          onBack={() => navigate('home')}
        />
      }
      activeTab="route"
    >
      {/* Customer */}
      <Card style={styles.customerCard}>
        <Text style={styles.customerName}>{customer.name}</Text>
        <View style={styles.addressRow}>
          <Icon name="mapPin" size={15} color={colors.textMuted} />
          <Text style={styles.address}>{shortAddress(customer)}</Text>
        </View>

        <View style={styles.contactPanel}>
          <Text style={styles.contactLabel}>Contact</Text>
          <Text style={styles.contactName}>{customer.contactName}</Text>
          <Text style={styles.contactPhone}>{displayPhone(customer.contactPhone)}</Text>
        </View>

        <View style={styles.contactButtons}>
          <ActionButton label="Call" icon="phone" variant="ghost" compact />
          <ActionButton label="Message" icon="message" variant="ghost" compact />
        </View>
      </Card>

      <DeliveryDetailsCard
        title="Delivery Details"
        rows={[
          { label: 'Delivery Window', value: NEXT_STOP.window },
          { label: 'ETA', value: NEXT_STOP.eta },
          { label: 'Package Count', value: String(NEXT_STOP.packageCount) },
          { label: 'Total Weight', value: `${NEXT_STOP.totalWeightLb} lb` },
          { label: 'Priority', value: '', badge: { tone: 'danger', label: 'High' } },
          { label: 'Route ID', value: ROUTE.code },
          { label: 'Truck', value: VEHICLE.label },
        ]}
      />

      {/* Special instructions */}
      <View style={styles.instructions}>
        <View style={styles.instructionsHeader}>
          <Icon name="alertTriangle" size={17} color={colors.red} strokeWidth={2} />
          <Text style={styles.instructionsTitle}>Special Instructions</Text>
        </View>
        <Text style={styles.instructionsBody}>{NEXT_STOP.specialInstructions}</Text>
        <Text style={styles.instructionsNote}>Access note: {NEXT_STOP.accessNote}</Text>
      </View>

      <MapPreview onOpenNavigation={() => navigate('routeMap')} />

      {/* Status actions — Arrived is the active state at this point in the flow. */}
      <View style={styles.actionGrid}>
        <View style={styles.actionRow}>
          <ActionButton label="Arrived" icon="mapPin" variant="primary" />
          <ActionButton
            label="Delivered"
            icon="checkCircle"
            variant="ghost"
            onPress={() => navigate('proofOfDelivery')}
            accessibilityHint="Opens proof of delivery"
          />
        </View>
        <View style={styles.actionRow}>
          <ActionButton label="Failed Attempt" icon="xCircle" variant="ghost" />
          <ActionButton label="Report Delay" icon="clock" variant="ghost" />
        </View>
      </View>

      <DeliveryNotesCard showSave />
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
  customerCard: { gap: 10 },
  customerName: { fontSize: 19, fontWeight: '800', color: colors.text },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4 },
  address: { fontSize: 14, color: colors.textMuted },
  contactPanel: {
    backgroundColor: colors.slateTint,
    borderRadius: radius.md,
    padding: 12,
    gap: 2,
  },
  contactLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  contactName: { fontSize: 15, fontWeight: '700', color: colors.text },
  contactPhone: { fontSize: 14, color: colors.textBody, fontVariant: ['tabular-nums'] },
  contactButtons: { flexDirection: 'row', gap: 10 },
  instructions: {
    backgroundColor: colors.redTint,
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: radius.lg,
    padding: 14,
    gap: 6,
  },
  instructionsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  instructionsTitle: { fontSize: 15, fontWeight: '800', color: colors.red },
  instructionsBody: { fontSize: 14, lineHeight: 20, color: colors.textBody },
  instructionsNote: { fontSize: 13, lineHeight: 18, color: colors.textMuted, fontStyle: 'italic' },
  actionGrid: { gap: 10 },
  actionRow: { flexDirection: 'row', gap: 10 },
});
