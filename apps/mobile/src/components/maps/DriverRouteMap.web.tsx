/**
 * Web fallback for the Driver Route Map.
 *
 * The Expo web preview must never import react-native-maps (native-only), so it
 * keeps the styled RoutePulse static placeholder. Same props + imperative handle
 * as the native map (handle methods are no-ops), so the screen is identical
 * across platforms.
 */
import { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, radius } from '../../theme';
import type { DriverRouteMapHandle, DriverRouteMapProps } from './types';

export const DriverRouteMap = forwardRef<DriverRouteMapHandle, DriverRouteMapProps>(
  function DriverRouteMap({ data }, ref) {
    useImperativeHandle(ref, () => ({ recenterOnDriver: () => undefined, fitRoute: () => undefined }));

    const nextStopName = data.stops.find((s) => s.state === 'next')?.customerName ?? 'Route complete';
    const pins = {
      s6: { x: 90, y: 165 },
      s7: { x: 200, y: 255 },
      s8: { x: 150, y: 360 },
      s9: { x: 250, y: 430 },
      s10: { x: 300, y: 520 },
    };
    const driver = { x: 132, y: 200 };

    return (
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 560" preserveAspectRatio="xMidYMid slice">
          <Rect width="360" height="560" fill="#eef2f7" />
          {[60, 140, 220, 300, 380, 460].map((y) => (
            <Line key={`h${y}`} x1="0" y1={y} x2="360" y2={y} stroke="#e2e8f0" strokeWidth="5" />
          ))}
          {[60, 130, 200, 270, 330].map((x) => (
            <Line key={`v${x}`} x1={x} y1="0" x2={x} y2="560" stroke="#e2e8f0" strokeWidth="5" />
          ))}
          <Line x1="0" y1="300" x2="360" y2="300" stroke="#ffffff" strokeWidth="9" />
          <Line x1="200" y1="0" x2="200" y2="560" stroke="#ffffff" strokeWidth="9" />
          <Rect x="20" y="330" width="90" height="80" rx="6" fill="#e3efe3" />
          <Rect x="240" y="80" width="100" height="70" rx="6" fill="#e3efe3" />
          <Path
            d={`M30 80 L60 130 L${pins.s6.x} ${pins.s6.y}`}
            stroke="#94a3b8"
            strokeWidth="4"
            strokeDasharray="2 9"
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d={`M${pins.s6.x} ${pins.s6.y} L${driver.x} ${driver.y} L${pins.s7.x} ${pins.s7.y} L${pins.s8.x} ${pins.s8.y} L${pins.s9.x} ${pins.s9.y} L${pins.s10.x} ${pins.s10.y}`}
            stroke="#5b6da8"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <G>
            <Circle cx={pins.s6.x} cy={pins.s6.y} r="14" fill="#10b981" stroke="#ffffff" strokeWidth="3" />
            <Path
              d={`M${pins.s6.x - 5.5} ${pins.s6.y} l4 4.5 l7.5 -9`}
              stroke="#ffffff"
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
          <Circle cx={driver.x} cy={driver.y} r="13" fill="#3b82f6" opacity="0.25" />
          <Circle cx={driver.x} cy={driver.y} r="7.5" fill="#3b82f6" stroke="#ffffff" strokeWidth="2.5" />
          <G>
            <Rect x={pins.s7.x - 16} y={pins.s7.y - 16} width="32" height="32" rx="9" fill="#131b2e" stroke="#ffffff" strokeWidth="3" />
            <SvgText x={pins.s7.x} y={pins.s7.y + 5.5} textAnchor="middle" fontSize="15" fontWeight="bold" fill="#ffffff">
              7
            </SvgText>
            <Rect x={pins.s7.x - 78} y={pins.s7.y + 24} width="156" height="22" rx="5" fill="#ffffff" stroke="#e2e8f0" />
            <SvgText x={pins.s7.x} y={pins.s7.y + 39} textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
              {nextStopName}
            </SvgText>
          </G>
          <G>
            <Rect x={pins.s8.x - 14} y={pins.s8.y - 14} width="28" height="28" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
            <SvgText x={pins.s8.x} y={pins.s8.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#334155">
              8
            </SvgText>
          </G>
          <G>
            <Rect x={pins.s9.x - 15} y={pins.s9.y - 15} width="30" height="30" rx="8" fill="#f59e0b" stroke="#ffffff" strokeWidth="3" />
            <SvgText x={pins.s9.x} y={pins.s9.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#ffffff">
              9
            </SvgText>
          </G>
          <G>
            <Rect x={pins.s10.x - 14} y={pins.s10.y - 14} width="28" height="28" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
            <SvgText x={pins.s10.x} y={pins.s10.y + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#334155">
              10
            </SvgText>
          </G>
        </Svg>
        {__DEV__ ? (
          <View style={styles.devNote} pointerEvents="none">
            <Text style={styles.devNoteText}>Native map available in Expo Go</Text>
          </View>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  devNote: {
    position: 'absolute',
    left: 12,
    bottom: 168,
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  devNoteText: { color: colors.card, fontSize: 11, fontWeight: '700' },
});
