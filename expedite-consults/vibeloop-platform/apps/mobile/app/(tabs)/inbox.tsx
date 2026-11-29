import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BRAND_CONFIG } from '@vibeloop/shared';

/**
 * Screen 13 · Activity Notifications Inbox (NOTIF-01)
 */
export default function InboxScreen() {
  const items = [
    { id: '1', text: '@maya_motion liked your video', time: '5m ago' },
    { id: '2', text: '@studio_nora started following you', time: '28m ago' },
    { id: '3', text: 'Safety Notice: Your report was reviewed by moderation.', time: '2h ago' },
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Inbox</Text>
      {items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.body}>{item.text}</Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND_CONFIG.colors.background, padding: 20, paddingTop: 58 },
  heading: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 24, fontWeight: '800', marginBottom: 16 },
  card: {
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderColor: BRAND_CONFIG.colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  body: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 14 },
  time: { color: BRAND_CONFIG.colors.textMuted, fontSize: 12, marginTop: 4 },
});
