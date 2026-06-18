import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, SafeAreaView, StyleSheet, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';
import { useNavigation } from '../navigation';

function RouteGraphic() {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 2.6] });
  const opacity = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 0.25, 0] });

  return (
    <View style={styles.graphicWrap}>
      <Svg width="100%" height="230" viewBox="0 0 300 220">
        {/* Dashed route arc */}
        <Path
          d="M40 175 C 90 175, 70 70, 150 70 S 210 45, 260 45"
          fill="none"
          stroke="#2C2C30"
          strokeWidth="2.5"
          strokeDasharray="2,9"
          strokeLinecap="round"
        />
        {/* Origin: white dot + faint ring */}
        <Circle cx="40" cy="175" r="7" fill="#fff" />
        <Circle cx="40" cy="175" r="13" fill="none" stroke="#fff" strokeOpacity={0.25} />
        {/* Destination solid dot */}
        <Circle cx="260" cy="45" r="7" fill="#5B8DEF" />
        {/* Truck card: white rounded rect at midpoint */}
        <Rect x="130" y="50" width="40" height="40" rx="12" fill="#fff" />
        {/* Truck icon path centered in card */}
        <Path
          d="M1 8h13v8H1zM14 11h4l3 3v2h-7zM5.5 18.5a1.75 1.75 0 1 0 0 .01M17.5 18.5a1.75 1.75 0 1 0 0 .01"
          fill="none"
          stroke="#0B0B0C"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(140, 62)"
        />
      </Svg>
      {/* Pulsing ring overlay — positioned at destination (~87% x, ~20% y) */}
      <Animated.View
        style={[
          styles.pulseRing,
          { transform: [{ scale }], opacity },
        ]}
      />
    </View>
  );
}

export function OnboardingScreen() {
  const { navigate } = useNavigation();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.container}>
        {/* Logo */}
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Icon name="navigate" size={16} color={C.ink} />
          </View>
          <Text style={styles.logoText}>RoutePulse</Text>
        </View>

        {/* Route graphic */}
        <RouteGraphic />

        {/* Copy + CTAs */}
        <View>
          <Text style={styles.headline}>
            Track every{'\n'}package in{'\n'}real time.
          </Text>
          <Text style={styles.sub}>
            Send, monitor and receive shipments across the city — with live updates from pickup to your door.
          </Text>
          <Pressable
            style={styles.btnPrimary}
            onPress={() => navigate('login')}
            accessibilityRole="button"
            accessibilityLabel="Get started"
          >
            <Text style={styles.btnPrimaryText}>Get started</Text>
            <Icon name="arrowUpRight" size={18} color={C.ink} />
          </Pressable>
          <Text style={styles.signinRow}>
            Already have an account?{' '}
            <Text style={styles.signinLink} onPress={() => navigate('login')}>
              Sign in
            </Text>
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.ink },
  container: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 20,
    paddingBottom: 30,
    justifyContent: 'space-between',
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 6 },
  logoIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: C.white, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  graphicWrap: { height: 230, width: '100%', position: 'relative' },
  pulseRing: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#5B8DEF',
    // Positioned at ~87% x (~260/300), ~20% y (~45/220) of the 230px container
    left: '85%',
    top: 40,
    marginLeft: -13,
  },
  headline: {
    color: C.white,
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  sub: { color: '#9A9AA0', fontSize: 14.5, marginTop: 14, lineHeight: 22 },
  btnPrimary: {
    backgroundColor: C.white,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnPrimaryText: { color: C.ink, fontSize: 15, fontWeight: '600' },
  signinRow: { color: '#76767C', fontSize: 13, marginTop: 16, textAlign: 'center' },
  signinLink: { color: C.white, fontWeight: '600' },
});
