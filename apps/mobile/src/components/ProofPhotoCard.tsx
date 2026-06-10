import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { ActionButton } from './ActionButton';
import { Card } from './Card';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';

/** Photo-proof capture placeholder (camera wiring lands with the POD API). */
export function ProofPhotoCard() {
  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Photo Proof</Text>
        <StatusBadge tone="danger" label="Required" />
      </View>

      <View style={styles.dropzone}>
        <View style={styles.cameraTile}>
          <Icon name="camera" size={26} color={colors.textMuted} />
        </View>
        <Text style={styles.dropTitle}>Tap to capture photo</Text>
        <Text style={styles.helper}>Capture package location or receiving area</Text>
      </View>

      <View style={styles.buttons}>
        <ActionButton label="Take Photo" icon="camera" variant="primary" compact />
        <ActionButton label="Upload" icon="upload" variant="ghost" compact />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  dropzone: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textFaint,
    backgroundColor: colors.bg,
    alignItems: 'center',
    paddingVertical: 28,
    gap: 6,
  },
  cameraTile: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  dropTitle: { fontSize: 16, fontWeight: '700', color: colors.textBody },
  helper: { fontSize: 13, color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: 10 },
});
