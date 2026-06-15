import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { Card } from '../components/Card';
import { DeliveryDetailsCard } from '../components/DeliveryDetailsCard';
import { DeliveryNotesCard } from '../components/DeliveryNotesCard';
import { DriverHeader } from '../components/DriverHeader';
import { Icon } from '../components/Icon';
import { StopMapPreview } from '../components/maps/StopMapPreview';
import { MobileAppShell } from '../components/MobileAppShell';
import type { BadgeTone } from '../components/StatusBadge';
import type { StopDetailVm } from '../data';
import { buildNavigationUrl, getDriverCoordinate, isValidCoordinate } from '../lib/coordinates';
import { useDriverData } from '../lib/driver-data';
import { useDriverLocation } from '../lib/use-driver-location';
import { useNavigation } from '../navigation';
import { colors, radius } from '../theme';

/** Header-badge tone for a stop's status (the next stop keeps the info dot). */
function statusTone(stop: StopDetailVm): BadgeTone {
  switch (stop.state) {
    case 'done':
      return stop.statusLabel === 'Failed' ? 'danger' : 'success';
    case 'risk':
      return 'warning';
    case 'next':
      return 'info';
    default:
      return 'neutral';
  }
}

export function StopDetailsScreen() {
  const { navigate } = useNavigation();
  const { vm, live, arrive, fail, delay, selectedStop } = useDriverData();
  const [busy, setBusy] = useState(false);
  // Latest backend location for the preview's driver marker (one fetch, no poll).
  const { location: driverLocation } = useDriverLocation(live ? vm.driverId : undefined);
  const stop = selectedStop;

  if (!stop) {
    return (
      <MobileAppShell
        header={<DriverHeader title="Stop Details" onBack={() => navigate('home')} />}
        activeTab="route"
      >
        <Card>
          <Text style={styles.allDoneText}>All stops completed — great work today.</Text>
        </Card>
      </MobileAppShell>
    );
  }

  const destination = stop.coordinate ?? null;
  const driverCoordinate = getDriverCoordinate(driverLocation);
  const coordinateLabel = destination
    ? `${destination.latitude.toFixed(5)}, ${destination.longitude.toFixed(5)}`
    : 'Unavailable';
  // Completed stops open read-only — details still show; status actions disable.
  const readOnly = stop.state === 'done';
  const headerBadge =
    stop.state === 'next'
      ? { tone: 'info' as const, label: 'Next Stop', dot: true }
      : { tone: statusTone(stop), label: stop.statusLabel };

  const openNavigation = async () => {
    if (destination === null || !isValidCoordinate(destination)) {
      Alert.alert('Navigation unavailable', 'This stop has no map coordinates yet.');
      return;
    }
    try {
      await Linking.openURL(buildNavigationUrl(destination));
    } catch {
      Alert.alert('Could not open maps', 'No maps app is available for directions.');
    }
  };

  const runAction = async (
    action: () => Promise<boolean>,
    failureMessage: string,
    onSuccess?: () => void,
  ) => {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) {
      onSuccess?.();
    } else {
      Alert.alert('Action failed', failureMessage);
    }
  };

  return (
    <MobileAppShell
      header={
        <DriverHeader
          title="Stop Details"
          subtitle={`Stop ${stop.seq} of ${vm.day.stopsTotal}`}
          badge={headerBadge}
          onBack={() => navigate('home')}
        />
      }
      activeTab="route"
    >
      {/* Customer */}
      <Card style={styles.customerCard}>
        <Text style={styles.customerName}>{stop.name}</Text>
        <View style={styles.addressRow}>
          <Icon name="mapPin" size={15} color={colors.textMuted} />
          <Text style={styles.address}>{stop.address}</Text>
        </View>

        <View style={styles.contactPanel}>
          <Text style={styles.contactLabel}>Contact</Text>
          <Text style={styles.contactName}>{stop.contactName ?? 'Receiving desk'}</Text>
          <Text style={styles.contactPhone}>{stop.contactPhone}</Text>
        </View>

        <View style={styles.contactButtons}>
          <ActionButton label="Call" icon="phone" variant="ghost" compact />
          <ActionButton label="Message" icon="message" variant="ghost" compact />
        </View>
      </Card>

      <DeliveryDetailsCard
        title="Delivery Details"
        rows={[
          { label: 'Status', value: stop.statusLabel },
          { label: 'Delivery Window', value: stop.window },
          { label: 'ETA', value: stop.eta },
          { label: 'Package Count', value: String(stop.packageCount) },
          { label: 'Total Weight', value: `${stop.totalWeightLb} lb` },
          {
            label: 'Priority',
            value: '',
            badge: {
              tone: stop.priorityTone,
              label: stop.priorityLabel.replace(' Priority', ''),
            },
          },
          { label: 'Route ID', value: vm.day.routeCode },
          { label: 'Truck', value: vm.vehicleLabel },
          { label: 'Coordinates', value: coordinateLabel },
        ]}
      />

      {/* Special instructions */}
      <View style={styles.instructions}>
        <View style={styles.instructionsHeader}>
          <Icon name="alertTriangle" size={17} color={colors.red} strokeWidth={2} />
          <Text style={styles.instructionsTitle}>Special Instructions</Text>
        </View>
        <Text style={styles.instructionsBody}>{stop.specialInstructions}</Text>
        {stop.accessNote ? (
          <Text style={styles.instructionsNote}>Access note: {stop.accessNote}</Text>
        ) : null}
      </View>

      <StopMapPreview
        destination={destination}
        driver={driverCoordinate}
        destinationLabel={stop.name}
        onOpenNavigation={openNavigation}
      />

      {/* Status actions — Arrived is the active state at this point in the flow. */}
      <View style={styles.actionGrid}>
        <View style={styles.actionRow}>
          <ActionButton
            label="Arrived"
            icon="mapPin"
            variant="primary"
            disabled={busy || readOnly}
            onPress={() =>
              runAction(() => arrive(stop.shipmentId), 'Could not mark the stop as arrived.')
            }
          />
          <ActionButton
            label="Delivered"
            icon="checkCircle"
            variant="ghost"
            disabled={busy || readOnly}
            onPress={() => navigate('proofOfDelivery')}
            accessibilityHint="Opens proof of delivery"
          />
        </View>
        <View style={styles.actionRow}>
          <ActionButton
            label="Failed Attempt"
            icon="xCircle"
            variant="ghost"
            disabled={busy || readOnly}
            onPress={() =>
              runAction(
                () => fail(stop.shipmentId),
                'Could not record the failed attempt.',
                () => navigate('home'),
              )
            }
          />
          <ActionButton
            label="Report Delay"
            icon="clock"
            variant="ghost"
            disabled={busy || readOnly}
            onPress={() =>
              runAction(
                () => delay(stop.shipmentId, 'Driver reported a delay at the stop.', 10),
                'Could not report the delay.',
                () => Alert.alert('Delay reported', 'Dispatch has been notified.'),
              )
            }
          />
        </View>
      </View>

      <DeliveryNotesCard showSave />
    </MobileAppShell>
  );
}

const styles = StyleSheet.create({
  allDoneText: { fontSize: 15, fontWeight: '600', color: colors.textBody },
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
