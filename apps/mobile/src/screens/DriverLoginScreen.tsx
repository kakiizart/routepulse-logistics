/**
 * Driver Portal sign-in screen.
 *
 * Authenticates via Supabase email+password. On success the auth state
 * propagates to App, which routes to the driver home screen based on the
 * resolved role. This screen never needs to navigate() itself.
 */
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Icon } from '../components/Icon';
import { useAuth } from '../lib/auth';
import { colors, radius, shadowCard } from '../theme';

export function DriverLoginScreen() {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    const trimEmail = email.trim();
    if (!trimEmail || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const { error: authError } = await signIn(trimEmail, password);
    if (authError) {
      setError(authError);
      setSubmitting(false);
    }
    // On success: auth state updates → App re-renders → driver home shown.
    // Leave submitting=true so the button stays disabled during the transition.
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand header */}
          <View style={styles.header}>
            <View style={styles.logoWrap}>
              <Icon name="truck" size={28} color="#ffffff" strokeWidth={1.6} />
            </View>
            <Text style={styles.brand}>RoutePulse</Text>
            <Text style={styles.subBrand}>Driver Portal</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.title}>Sign in to your route</Text>
            <Text style={styles.subtitle}>
              Use the credentials your dispatcher provided.
            </Text>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <View style={[styles.inputRow, error ? styles.inputError : null]}>
                <Icon name="mail" size={17} color={colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="driver@example.com"
                  placeholderTextColor={colors.textFaint}
                  value={email}
                  onChangeText={(v) => { setEmail(v); setError(null); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  editable={!submitting}
                />
              </View>
            </View>

            {/* Password */}
            <View style={[styles.fieldGroup, { marginTop: 14 }]}>
              <Text style={styles.label}>Password</Text>
              <View style={[styles.inputRow, error ? styles.inputError : null]}>
                <Icon name="lock" size={17} color={colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textFaint}
                  value={password}
                  onChangeText={(v) => { setPassword(v); setError(null); }}
                  secureTextEntry={!showPw}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleSignIn}
                  editable={!submitting}
                />
                <Pressable
                  onPress={() => setShowPw((v) => !v)}
                  accessibilityLabel={showPw ? 'Hide password' : 'Show password'}
                  hitSlop={8}
                >
                  <Icon
                    name={showPw ? 'eyeOff' : 'eye'}
                    size={17}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            {/* Error message */}
            {error ? (
              <View style={styles.errorRow}>
                <Icon name="alertTriangle" size={14} color={colors.red} strokeWidth={2} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Sign in button */}
            <Pressable
              style={[styles.btn, submitting && styles.btnDisabled]}
              onPress={handleSignIn}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.btnText}>Sign in</Text>
              )}
            </Pressable>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            Need access? Contact your fleet dispatcher.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.navy900 },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  header: { alignItems: 'center', marginBottom: 32 },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.navy800,
    borderWidth: 1,
    borderColor: colors.navy700,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subBrand: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 3,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 24,
    ...shadowCard,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.textMuted,
    marginTop: 5,
    marginBottom: 4,
  },
  fieldGroup: { marginTop: 20 },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textBody,
    letterSpacing: 0.3,
    marginBottom: 7,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  inputError: {
    borderColor: colors.redBright,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: colors.text,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: colors.red,
  },
  btn: {
    backgroundColor: colors.navy900,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    fontSize: 12.5,
    color: colors.textFaint,
    marginTop: 24,
  },
});
