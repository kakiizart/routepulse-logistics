import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius } from '../theme';
import { ActionButton } from './ActionButton';
import { Card } from './Card';

/** Free-text delivery note with an optional save action. */
export function DeliveryNotesCard({
  initialValue = '',
  placeholder = 'Add delivery note…',
  showSave = false,
  onChangeText,
}: {
  initialValue?: string;
  placeholder?: string;
  showSave?: boolean;
  onChangeText?: (text: string) => void;
}) {
  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Notes</Text>
      <View style={styles.inputFrame}>
        <TextInput
          accessibilityLabel="Delivery notes"
          defaultValue={initialValue}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          multiline
          style={styles.input}
          onChangeText={onChangeText}
        />
      </View>
      {showSave ? <ActionButton label="Save Note" variant="subtle" compact /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  inputFrame: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  input: {
    minHeight: 84,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
});
