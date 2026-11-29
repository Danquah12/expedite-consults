import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AUDIENCE_PILLARS, BRAND_CONFIG } from '@vibeloop/shared';

/**
 * Screen 06 · Discover (Search @usernames, captions, and #hashtags — DISC-01)
 */
export default function DiscoverScreen() {
  const [query, setQuery] = useState('');

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <Text style={styles.heading}>Discover</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search @creators, #hashtags, or tutorials..."
        placeholderTextColor={BRAND_CONFIG.colors.textMuted}
        style={styles.searchInput}
      />

      {AUDIENCE_PILLARS.map((pillar) => (
        <View key={pillar.id} style={styles.section}>
          <Text style={styles.sectionTitle}>{pillar.label}</Text>
          <View style={styles.tagRow}>
            {pillar.tags.map((tag) => (
              <Pressable key={tag} onPress={() => setQuery(`#${tag}`)} style={styles.tagPill}>
                <Text style={styles.tagText}>#{tag}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND_CONFIG.colors.background, padding: 20, paddingTop: 58 },
  heading: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 24, fontWeight: '800', marginBottom: 14 },
  searchInput: {
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderColor: BRAND_CONFIG.colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: BRAND_CONFIG.colors.textPrimary,
    fontSize: 14,
  },
  section: { marginTop: 22 },
  sectionTitle: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagPill: {
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderColor: BRAND_CONFIG.colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  tagText: { color: BRAND_CONFIG.colors.primary, fontSize: 13, fontWeight: '600' },
});
