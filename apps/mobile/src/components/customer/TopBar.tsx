import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Icon } from '../Icon';
import { C } from './tokens';
import { useNavigation } from '../../navigation';

export function TopBar({
  title,
  onBack,
  right,
  dark = false,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  dark?: boolean;
}) {
  const { goBack, canGoBack } = useNavigation();
  const handleBack = onBack ?? (canGoBack ? goBack : undefined);
  const textColor = dark ? C.white : C.ink;

  return (
    <View style={[styles.bar, dark && styles.barDark]}>
      <Pressable
        onPress={handleBack}
        style={styles.sideSlot}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        disabled={!handleBack}
      >
        {handleBack && (
          <View style={[styles.backBtn, dark ? styles.backBtnDark : styles.backBtnLight]}>
            <Icon name="chevronLeft" size={20} color={textColor} strokeWidth={2} />
          </View>
        )}
      </Pressable>
      <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.sideSlot}>{right ?? null}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  barDark: { backgroundColor: C.ink },
  sideSlot: { width: 40, alignItems: 'center' },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnLight: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  backBtnDark: { backgroundColor: C.inkSub },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
