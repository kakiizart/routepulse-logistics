/**
 * Web fallback for the Stop Details map preview — the styled RoutePulse static
 * thumbnail with a functional "Open Navigation" pill. Never imports
 * react-native-maps. Same props as the native preview.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { colors, radius, shadowOverlay } from '../../theme';
import { Icon } from '../Icon';
import type { StopMapPreviewProps } from './types';

export function StopMapPreview({ onOpenNavigation }: StopMapPreviewProps) {
  return (
    <View style={styles.frame}>
      <Svg width="100%" height="100%" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice">
        <Rect width="320" height="140" fill="#eef2f7" />
        {[35, 70, 105].map((y) => (
          <Line key={y} x1="0" y1={y} x2="320" y2={y} stroke="#e2e8f0" strokeWidth="3" />
        ))}
        {[60, 130, 200, 270].map((x) => (
          <Line key={x} x1={x} y1="0" x2={x} y2="140" stroke="#e2e8f0" strokeWidth="3" />
        ))}
        <Line x1="0" y1="70" x2="320" y2="70" stroke="#ffffff" strokeWidth="6" />
        <Path
          d="M30 120 L130 70 L200 70 L270 35"
          stroke="#3b82f6"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="30" cy="120" r="7" fill="#3b82f6" stroke="#ffffff" strokeWidth="2.5" />
        <Circle cx="270" cy="35" r="8" fill="#131b2e" stroke="#ffffff" strokeWidth="2.5" />
      </Svg>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Navigation"
        onPress={onOpenNavigation}
        style={styles.pill}
      >
        <Icon name="navigate" size={16} color="#ffffff" />
        <Text style={styles.pillText}>Open Navigation</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 140,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.navy900,
    borderRadius: radius.full,
    paddingHorizontal: 18,
    paddingVertical: 12,
    ...shadowOverlay,
  },
  pillText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
