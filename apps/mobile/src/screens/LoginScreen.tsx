import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from '../components/customer/Text';
import { StatusBar } from 'expo-status-bar';
import { Icon } from '../components/Icon';
import { C } from '../components/customer/tokens';
import { useNavigation } from '../navigation';

export function LoginScreen() {
  const { navigate } = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back button */}
          <Pressable
            onPress={() => navigate('onboarding')}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <Icon name="chevronLeft" size={20} color={C.ink} />
          </Pressable>

          {/* Header */}
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to keep your shipments moving.</Text>

          {/* Email field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email or phone</Text>
            <View style={styles.inputRow}>
              <Icon name="mail" size={18} color={C.muted} />
              <TextInput
                style={styles.input}
                placeholder="victor@routepulse.app"
                placeholderTextColor={C.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Password field */}
          <View style={[styles.fieldGroup, { marginTop: 12 }]}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <Icon name="lock" size={18} color={C.muted} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={C.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={() => setShowPw((v) => !v)} accessibilityLabel="Toggle password">
                <Icon name={showPw ? 'eyeOff' : 'eye'} size={18} color={C.muted} />
              </Pressable>
            </View>
          </View>

          {/* Forgot password */}
          <Pressable style={styles.forgotRow} accessibilityRole="button">
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>

          {/* Sign in */}
          <Pressable
            style={styles.btnPrimary}
            onPress={() => navigate('customerHome')}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
          >
            <Text style={styles.btnPrimaryText}>Sign in</Text>
          </Pressable>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social */}
          <View style={styles.socialRow}>
            {['Google', 'Apple'].map((p) => (
              <Pressable key={p} style={styles.socialBtn} accessibilityLabel={`Sign in with ${p}`}>
                <Text style={styles.socialText}>{p}</Text>
              </Pressable>
            ))}
          </View>

          {/* Sign up link */}
          <Text style={styles.signupRow}>
            New here?{' '}
            <Text style={styles.signupLink} onPress={() => navigate('customerHome')}>
              Create account
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.white },
  kav: { flex: 1 },
  scroll: { padding: 24, paddingTop: 12, paddingBottom: 40 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 40,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: { fontSize: 26, fontWeight: '700', color: C.ink, letterSpacing: -0.5 },
  subtitle: { color: C.sub, fontSize: 14, marginTop: 6 },
  fieldGroup: { marginTop: 26 },
  label: { fontSize: 12.5, fontWeight: '500', color: C.sub },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 7,
  },
  input: { flex: 1, fontSize: 14.5, color: C.ink },
  forgotRow: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { fontSize: 13, fontWeight: '600', color: C.ink },
  btnPrimary: {
    backgroundColor: C.ink,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 22,
  },
  btnPrimaryText: { color: C.white, fontSize: 15, fontWeight: '600' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 22,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.line },
  dividerText: { fontSize: 12.5, color: C.muted },
  socialRow: { flexDirection: 'row', gap: 12 },
  socialBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    paddingVertical: 14,
  },
  socialText: { fontSize: 14, fontWeight: '600', color: C.ink },
  signupRow: { color: C.sub, fontSize: 13, marginTop: 22, textAlign: 'center' },
  signupLink: { color: C.ink, fontWeight: '600' },
});
