import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.eyebrow}>PHASE 0 — FOUNDATION</Text>
      <Text style={styles.title}>RoutePulse Driver</Text>
      <Text style={styles.body}>
        Today's route, stop details, and proof of delivery will land here in Phase 4.
      </Text>
      <Text style={styles.footer}>Erie, Pennsylvania · Last-mile logistics</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b0f17',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  eyebrow: {
    color: '#38bdf8',
    fontSize: 11,
    letterSpacing: 3,
  },
  title: {
    color: '#e6edf3',
    fontSize: 28,
    fontWeight: '600',
  },
  body: {
    color: 'rgba(230,237,243,0.7)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    color: 'rgba(230,237,243,0.4)',
    fontSize: 11,
    marginTop: 24,
  },
});
