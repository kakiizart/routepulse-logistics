import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme';
import { BottomTabs } from './BottomTabs';

/**
 * Screen scaffold: light status bar area, header slot, scrollable content
 * (unless the screen is map-first), persistent bottom tabs.
 */
export function MobileAppShell({
  header,
  children,
  activeTab,
  scroll = true,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
  activeTab: 'route' | 'map';
  scroll?: boolean;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{children}</View>
      )}
      <BottomTabs active={activeTab} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  fill: { flex: 1 },
});
