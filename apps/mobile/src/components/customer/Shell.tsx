import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { C } from './tokens';
import { BottomNav } from './BottomNav';
import type { ScreenName } from '../../navigation';

export function Shell({
  children,
  activeTab,
  noScroll = false,
  bg = C.white,
  statusStyle = 'dark',
  footer,
}: {
  children: React.ReactNode;
  activeTab?: ScreenName;
  noScroll?: boolean;
  bg?: string;
  statusStyle?: 'dark' | 'light';
  footer?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]}>
      <StatusBar style={statusStyle} />
      {noScroll ? (
        <View style={styles.fill}>{children}</View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      )}
      {footer}
      {activeTab && <BottomNav active={activeTab} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
});
