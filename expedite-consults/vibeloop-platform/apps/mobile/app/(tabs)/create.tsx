import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BRAND_CONFIG } from '@vibeloop/shared';
import type { VideoVisibility } from '@vibeloop/shared';

/**
 * Screens 07 (Record/Upload), 08 (Timeline Video Editor), and 09 (Publish) — VID-01..VID-04
 */
export default function CreateScreen() {
  const [step, setStep] = useState<'07_capture' | '08_editor' | '09_publish'>('07_capture');
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<VideoVisibility>('public');

  if (step === '07_capture') {
    return (
      <View style={styles.container}>
        <Text style={styles.badge}>
          MAX {BRAND_CONFIG.mediaLimits.maxDurationSeconds}s • 150 MB • {BRAND_CONFIG.mediaLimits.preferredAspectRatio}
        </Text>
        <View style={styles.viewfinder}>
          <Text style={styles.viewfinderTitle}>07 · Camera & MP4/MOV Picker</Text>
          <Text style={styles.muted}>Direct upload to Cloudflare Stream via short-lived token</Text>
        </View>
        <View style={styles.row}>
          <Pressable onPress={() => setStep('08_editor')} style={[styles.btn, styles.btnPrimary]}>
            <Text style={styles.btnPrimaryText}>Record 9:16 Clip</Text>
          </Pressable>
          <Pressable onPress={() => setStep('08_editor')} style={styles.btn}>
            <Text style={styles.btnText}>Pick MP4 / MOV</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (step === '08_editor') {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => setStep('07_capture')}>
            <Text style={styles.muted}>← Retake</Text>
          </Pressable>
          <Text style={styles.headerTitle}>08 · Studio Editor</Text>
          <Pressable onPress={() => setStep('09_publish')}>
            <Text style={{ color: BRAND_CONFIG.colors.primary, fontWeight: '800' }}>Next →</Text>
          </Pressable>
        </View>
        <View style={styles.viewfinder}>
          <Text style={styles.viewfinderTitle}>720p Preview • Trim & Cover Frame</Text>
        </View>
        <View style={styles.timelineBox}>
          <Text style={{ color: BRAND_CONFIG.colors.studioAccent, fontWeight: '700', fontSize: 13 }}>
            ♫ Original Sound Waveform • CC Ready
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => setStep('08_editor')}>
          <Text style={styles.muted}>← Editor</Text>
        </Pressable>
        <Text style={styles.headerTitle}>09 · Publish Video</Text>
        <View />
      </View>

      <TextInput
        value={caption}
        onChangeText={setCaption}
        placeholder="Describe your video and add #hashtags..."
        placeholderTextColor={BRAND_CONFIG.colors.textMuted}
        multiline
        style={styles.captionBox}
      />

      <View style={styles.row}>
        {(['public', 'followers_only', 'private'] as VideoVisibility[]).map((v) => (
          <Pressable
            key={v}
            onPress={() => setVisibility(v)}
            style={[styles.btn, visibility === v && styles.btnPrimary]}
          >
            <Text style={visibility === v ? styles.btnPrimaryText : styles.btnText}>
              {v.replace('_', ' ')}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={() => setStep('07_capture')} style={[styles.btn, styles.btnPrimary, { marginTop: 20 }]}>
        <Text style={styles.btnPrimaryText}>Publish to {BRAND_CONFIG.appName}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND_CONFIG.colors.background, padding: 20, paddingTop: 58 },
  badge: { color: BRAND_CONFIG.colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  viewfinder: {
    flex: 1,
    marginVertical: 18,
    borderRadius: 20,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  viewfinderTitle: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 16, fontWeight: '700' },
  muted: { color: BRAND_CONFIG.colors.textMuted, fontSize: 13, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10 },
  btn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: BRAND_CONFIG.colors.primary, borderColor: BRAND_CONFIG.colors.primary },
  btnText: { color: BRAND_CONFIG.colors.textPrimary, fontWeight: '600', fontSize: 13 },
  btnPrimaryText: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800', fontSize: 13 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 17, fontWeight: '800' },
  timelineBox: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
  },
  captionBox: {
    marginTop: 18,
    marginBottom: 16,
    minHeight: 110,
    borderRadius: 14,
    padding: 14,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
    color: BRAND_CONFIG.colors.textPrimary,
    textAlignVertical: 'top',
  },
});
