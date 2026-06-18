import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { C } from './tokens';

export type StepItem = { label: string; time?: string };

const DEFAULT: StepItem[] = [
  { label: 'Received', time: '10:30am' },
  { label: 'In Transit', time: '10:30am' },
  { label: 'Delivered', time: '—' },
];

export function Stepper({
  steps = DEFAULT,
  activeStep = 1,
}: {
  steps?: StepItem[];
  activeStep?: number;
}) {
  return (
    <View>
      <View style={styles.track}>
        {steps.map((step, i) => {
          const done = i <= activeStep;
          return (
            <React.Fragment key={step.label}>
              {i > 0 && (
                <View
                  style={[
                    styles.connector,
                    i <= activeStep ? styles.connectorDone : styles.connectorPending,
                  ]}
                />
              )}
              <View style={[styles.dot, done ? styles.dotDone : styles.dotPending]}>
                {done && <Text style={styles.check}>✓</Text>}
              </View>
            </React.Fragment>
          );
        })}
      </View>
      <View style={styles.labels}>
        {steps.map((step, i) => (
          <View
            key={step.label}
            style={[
              styles.labelWrap,
              i === 0 ? styles.alignStart : i === steps.length - 1 ? styles.alignEnd : styles.alignCenter,
            ]}
          >
            <Text style={[styles.labelText, i <= activeStep ? styles.labelActive : styles.labelMuted]}>
              {step.label}
            </Text>
            {step.time ? <Text style={styles.timeText}>{step.time}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', alignItems: 'center' },
  connector: { flex: 1, height: 3, borderRadius: 2 },
  connectorDone: { backgroundColor: C.ink },
  connectorPending: { backgroundColor: '#E3E3E6' },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: C.ink },
  dotPending: { backgroundColor: '#D7D7DA' },
  check: { color: C.white, fontSize: 11, fontWeight: '700' },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  labelWrap: { flex: 1 },
  alignStart: { alignItems: 'flex-start' },
  alignCenter: { alignItems: 'center' },
  alignEnd: { alignItems: 'flex-end' },
  labelText: { fontSize: 12.5, fontWeight: '600' },
  labelActive: { color: C.ink },
  labelMuted: { color: C.muted },
  timeText: { fontSize: 11, color: C.muted, marginTop: 1 },
});
