import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AUDIENCE_PILLARS, BRAND_CONFIG } from '@vibeloop/shared';

/**
 * Screen 02 · Onboarding (Interest Selection across Entertainment, Education & Communities + 13+ Age Gate)
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const [selectedTags, setSelectedTags] = useState<string[]>(['microlearning', 'design', 'filmmaking']);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>WELCOME TO {BRAND_CONFIG.appName.toUpperCase()}</Text>
      <Text style={styles.title}>Personalize your For You feed</Text>
      <Text style={styles.subtitle}>
        Pick topics across entertainment, skill-building, and creator communities (powers your 25-pt Interest Relevance score).
      </Text>

      {AUDIENCE_PILLARS.map((pillar) => (
        <View key={pillar.id} style={styles.pillarBlock}>
          <Text style={styles.pillarTitle}>{pillar.label}</Text>
          <View style={styles.tagWrap}>
            {pillar.tags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>#{tag}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      <Pressable onPress={() => setAgeConfirmed(!ageConfirmed)} style={styles.ageRow}>
        <View style={[styles.checkbox, ageConfirmed && styles.checkboxChecked]} />
        <Text style={styles.ageLabel}>
          I confirm I am at least {BRAND_CONFIG.minimumAgeYears} years old and agree to the Community Guidelines.
        </Text>
      </Pressable>

      <Pressable
        disabled={!ageConfirmed || selectedTags.length === 0}
        onPress={() => router.replace('/auth')}
        style={[styles.cta, (!ageConfirmed || selectedTags.length === 0) && { opacity: 0.45 }]}
      >
        <Text style={styles.ctaText}>Continue to Account Setup</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, backgroundColor: BRAND_CONFIG.colors.background, flexGrow: 1 },
  kicker: { color: BRAND_CONFIG.colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  title: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 24, fontWeight: '800', marginTop: 6 },
  subtitle: { color: BRAND_CONFIG.colors.textMuted, fontSize: 14, marginTop: 6, lineHeight: 20 },
  pillarBlock: { marginTop: 22 },
  pillarTitle: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
  },
  chipActive: { backgroundColor: BRAND_CONFIG.colors.primary, borderColor: BRAND_CONFIG.colors.primary },
  chipText: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800' },
  ageRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: BRAND_CONFIG.colors.border },
  checkboxChecked: { backgroundColor: BRAND_CONFIG.colors.primary, borderColor: BRAND_CONFIG.colors.primary },
  ageLabel: { flex: 1, color: BRAND_CONFIG.colors.textMuted, fontSize: 13, lineHeight: 18 },
  cta: {
    marginTop: 28,
    backgroundColor: BRAND_CONFIG.colors.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  ctaText: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800', fontSize: 15 },
});
