import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type ScreenName } from '../navigation';
import { colors, radius, TOUCH_TARGET } from '../theme';
import { Icon, type IconName } from './Icon';

type TabKey = 'route' | 'map' | 'messages' | 'profile';

const TABS: { key: TabKey; label: string; icon: IconName; target?: ScreenName }[] = [
  { key: 'route', label: 'Route', icon: 'route', target: 'home' },
  { key: 'map', label: 'Map', icon: 'map', target: 'routeMap' },
  { key: 'messages', label: 'Messages', icon: 'message' },
  { key: 'profile', label: 'Profile', icon: 'user' },
];

/** Persistent 4-tab bar. Messages/Profile are placeholders for a later phase. */
export function BottomTabs({ active }: { active: 'route' | 'map' }) {
  const { navigate } = useNavigation();
  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        const enabled = Boolean(tab.target);
        const color = isActive ? colors.navy900 : enabled ? colors.textMuted : colors.textFaint;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive, disabled: !enabled }}
            disabled={!enabled || isActive}
            onPress={() => tab.target && navigate(tab.target)}
            style={styles.tab}
          >
            <View style={[styles.iconTile, isActive && styles.iconTileActive]}>
              <Icon name={tab.icon} size={20} color={isActive ? colors.navy900 : color} />
              {tab.key === 'messages' ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={[styles.label, { color }, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    paddingBottom: 10,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
  },
  iconTile: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  iconTileActive: { backgroundColor: colors.blueTint },
  unreadDot: {
    position: 'absolute',
    top: 2,
    right: 12,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.redBright,
  },
  label: { fontSize: 12, fontWeight: '500' },
  labelActive: { fontWeight: '700' },
});
