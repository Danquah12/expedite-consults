import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BRAND_CONFIG, validateRegistrationInput } from '@vibeloop/shared';
import { supabaseMobile } from '../src/lib/supabase';

/**
 * Screen 03 · Sprint 2 Register, Verify Email OTP, Sign In & Password Reset (AUTH-01, AUTH-02)
 */
export default function AuthScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const check = validateRegistrationInput({ email, password, username, displayName });
        if (!check.valid) {
          setFeedback(check.errors[0]);
          return;
        }
        const { error } = await supabaseMobile.auth.signUp({
          email: check.sanitized.email,
          password,
          options: {
            data: {
              username: check.sanitized.username,
              display_name: check.sanitized.displayName,
            },
          },
        });
        if (error) throw error;
        setMode('verify');
        setFeedback('Verification code sent to your email.');
      } else if (mode === 'verify') {
        const { error } = await supabaseMobile.auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: otpCode.trim(),
          type: 'signup',
        });
        if (error) throw error;
        router.replace('/(tabs)');
      } else if (mode === 'login') {
        const { error } = await supabaseMobile.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
        router.replace('/(tabs)');
      } else if (mode === 'reset') {
        const { error } = await supabaseMobile.auth.resetPasswordForEmail(email.trim().toLowerCase());
        if (error) throw error;
        setFeedback('Password reset instructions sent if the account exists.');
      }
    } catch (err: any) {
      setFeedback(err?.message || 'Authentication request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>SPRINT 2 • AUTH-01 / AUTH-02</Text>
      <Text style={styles.title}>
        {mode === 'login'
          ? 'Welcome Back'
          : mode === 'register'
          ? 'Create Creator Account'
          : mode === 'verify'
          ? 'Verify Your Email'
          : 'Reset Password'}
      </Text>

      {feedback && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{feedback}</Text>
        </View>
      )}

      {mode === 'register' && (
        <>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Display Name (e.g. Alex Rivera)"
            placeholderTextColor={BRAND_CONFIG.colors.textMuted}
            style={styles.input}
          />
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="@username (case-insensitive unique)"
            placeholderTextColor={BRAND_CONFIG.colors.textMuted}
            autoCapitalize="none"
            style={styles.input}
          />
        </>
      )}

      {mode !== 'verify' && (
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={BRAND_CONFIG.colors.textMuted}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />
      )}

      {(mode === 'login' || mode === 'register') && (
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password (min 8 chars, letter + number)"
          placeholderTextColor={BRAND_CONFIG.colors.textMuted}
          secureTextEntry
          style={styles.input}
        />
      )}

      {mode === 'verify' && (
        <TextInput
          value={otpCode}
          onChangeText={setOtpCode}
          placeholder="6-digit email verification code"
          placeholderTextColor={BRAND_CONFIG.colors.textMuted}
          keyboardType="number-pad"
          style={styles.input}
        />
      )}

      <Pressable disabled={busy} onPress={handleSubmit} style={[styles.cta, busy && { opacity: 0.6 }]}>
        <Text style={styles.ctaText}>
          {mode === 'login'
            ? 'Sign In'
            : mode === 'register'
            ? 'Register & Send Verification'
            : mode === 'verify'
            ? 'Confirm Email & Enter Feed'
            : 'Send Reset Email'}
        </Text>
      </Pressable>

      <View style={styles.linksRow}>
        <Pressable onPress={() => { setFeedback(null); setMode(mode === 'login' ? 'register' : 'login'); }}>
          <Text style={styles.linkText}>
            {mode === 'login' ? 'Create an account' : 'Back to Sign In'}
          </Text>
        </Pressable>
        <Pressable onPress={() => { setFeedback(null); setMode('reset'); }}>
          <Text style={styles.linkText}>Forgot password?</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, justifyContent: 'center', backgroundColor: BRAND_CONFIG.colors.background },
  kicker: { color: BRAND_CONFIG.colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  title: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 26, fontWeight: '800', marginTop: 4, marginBottom: 16 },
  banner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.primary,
    marginBottom: 14,
  },
  bannerText: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 13 },
  input: {
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderColor: BRAND_CONFIG.colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: BRAND_CONFIG.colors.textPrimary,
    marginBottom: 12,
    fontSize: 15,
  },
  cta: {
    backgroundColor: BRAND_CONFIG.colors.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  ctaText: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800', fontSize: 15 },
  linksRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  linkText: { color: BRAND_CONFIG.colors.primary, fontSize: 13, fontWeight: '600' },
});
