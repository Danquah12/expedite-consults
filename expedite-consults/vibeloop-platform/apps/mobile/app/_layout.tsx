import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { BRAND_CONFIG } from '@vibeloop/shared';

/**
 * Screen 01 · Splash & Session Restoration (AUTH-02)
 */
export default function RootLayout() {
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setRestoring(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (restoring) {
    return (
      <View style={styles.splash}>
        <View style={styles.logoMark}>
          <Text style={styles.logoLetter}>V</Text>
        </View>
        <Text style={styles.brandTitle}>{BRAND_CONFIG.appName}</Text>
        <Text style={styles.tagline}>{BRAND_CONFIG.tagline}</Text>
        <ActivityIndicator color={BRAND_CONFIG.colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: BRAND_CONFIG.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="auth" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: BRAND_CONFIG.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: BRAND_CONFIG.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoLetter: {
    fontSize: 34,
    fontWeight: '900',
    color: BRAND_CONFIG.colors.primaryText,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: BRAND_CONFIG.colors.textPrimary,
  },
  tagline: {
    fontSize: 13,
    color: BRAND_CONFIG.colors.textMuted,
    marginTop: 4,
  },
});
