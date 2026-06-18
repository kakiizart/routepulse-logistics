import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Icon, type IconName } from '../Icon';
import { C } from './tokens';
import { useNavigation, type ScreenName } from '../../navigation';

type TabDef = { key: ScreenName; label: string; icon: IconName };

const TABS: TabDef[] = [
  { key: 'customerHome', label: 'Home', icon: 'home' },
  { key: 'packages', label: 'Packages', icon: 'pkg' },
  { key: 'inbox', label: 'Inbox', icon: 'mail' },
  { key: 'profile', label: 'Profile', icon: 'user' },
];

export function BottomNav({ active }: { active: ScreenName }) {
  const { navigate } = useNavigation();

  return (
    <View style={styles.outer}>
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              onPress={() => navigate(tab.key)}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              style={[styles.tab, isActive && styles.tabActive]}
            >
              <Icon
                name={tab.icon}
                size={20}
                color={isActive ? C.white : C.muted}
                strokeWidth={1.8}
              />
              {isActive && <Text style={styles.label}>{tab.label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 8,
    backgroundColor: C.white,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.white,
    borderRadius: 30,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 24,
    gap: 6,
    minHeight: 44,
  },
  tabActive: {
    backgroundColor: C.ink,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  label: {
    color: C.white,
    fontSize: 13.5,
    fontWeight: '600',
  },
});
