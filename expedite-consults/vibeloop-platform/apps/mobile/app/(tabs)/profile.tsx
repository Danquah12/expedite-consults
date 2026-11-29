import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BRAND_CONFIG, validateProfilePatch } from '@vibeloop/shared';
import type { ProfilePrivacy } from '@vibeloop/shared';
import { supabaseMobile } from '../../src/lib/supabase';

/**
 * Sprint 2 Screens 11 (Profile), 12 (Edit Profile + Username Check + Avatar), 14 (Saved), 15 (Privacy, Blocks, Sign Out & Deletion)
 */
export default function ProfileScreen() {
  const router = useRouter();
  const [subview, setSubview] = useState<'11_profile' | '12_edit' | '14_saved' | '15_settings'>('11_profile');
  const [displayName, setDisplayName] = useState('Alex Rivera');
  const [username, setUsername] = useState('alex_builds');
  const [bio, setBio] = useState('Short-form tutorials, creative tech & community stories.');
  const [privacy, setPrivacy] = useState<ProfilePrivacy>('public');
  const [avatarColor, setAvatarColor] = useState('#A3E635');
  const [blockedHandles, setBlockedHandles] = useState<string[]>(['@spam_bot_99']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveProfile = () => {
    const check = validateProfilePatch({ displayName, username, bio, privacy });
    if (!check.valid) {
      setErrorMsg(check.errors[0]);
      return;
    }
    setErrorMsg(null);
    if (check.patch.username) setUsername(check.patch.username);
    if (check.patch.displayName) setDisplayName(check.patch.displayName);
    if (check.patch.bio !== undefined) setBio(check.patch.bio);
    setSubview('11_profile');
  };

  const handleSignOut = async () => {
    await supabaseMobile.auth.signOut().catch(() => {});
    router.replace('/auth');
  };

  if (subview === '12_edit') {
    return (
      <ScrollView style={styles.container}>
        <Pressable onPress={() => setSubview('11_profile')}>
          <Text style={styles.link}>← Cancel</Text>
        </Pressable>
        <Text style={styles.header}>12 · Edit Profile (PROF-01)</Text>
        {errorMsg && <Text style={{ color: BRAND_CONFIG.colors.danger, marginBottom: 10 }}>{errorMsg}</Text>}

        <Text style={styles.muted}>Avatar Accent</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginVertical: 10 }}>
          {['#A3E635', '#22D3EE', '#8B5CF6', '#F43F5E'].map((col) => (
            <Pressable
              key={col}
              onPress={() => setAvatarColor(col)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: col,
                borderWidth: avatarColor === col ? 3 : 0,
                borderColor: '#FFF',
              }}
            />
          ))}
        </View>

        <Text style={styles.muted}>Display Name</Text>
        <TextInput value={displayName} onChangeText={setDisplayName} style={styles.input} />

        <Text style={styles.muted}>Username (case-insensitive unique)</Text>
        <TextInput value={username} onChangeText={setUsername} style={styles.input} autoCapitalize="none" />

        <Text style={styles.muted}>Bio ({bio.length}/160)</Text>
        <TextInput value={bio} onChangeText={setBio} style={styles.input} multiline />

        <Pressable onPress={handleSaveProfile} style={styles.limeBtn}>
          <Text style={styles.limeBtnText}>Save Profile Changes</Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (subview === '14_saved') {
    return (
      <View style={styles.container}>
        <Pressable onPress={() => setSubview('11_profile')}>
          <Text style={styles.link}>← Back to Profile</Text>
        </Pressable>
        <Text style={styles.header}>14 · Saved Videos (SOC-04)</Text>
        <Text style={styles.muted}>Bookmarked clips appear here for instant replay.</Text>
      </View>
    );
  }

  if (subview === '15_settings') {
    return (
      <ScrollView style={styles.container}>
        <Pressable onPress={() => setSubview('11_profile')}>
          <Text style={styles.link}>← Back to Profile</Text>
        </Pressable>
        <Text style={styles.header}>15 · Privacy, Safety & Account</Text>

        <Pressable
          onPress={() => setPrivacy(privacy === 'public' ? 'private' : 'public')}
          style={styles.settingRow}
        >
          <Text style={styles.body}>Account Privacy (PROF-01)</Text>
          <Text style={{ color: BRAND_CONFIG.colors.primary, fontWeight: '800' }}>
            {privacy.toUpperCase()}
          </Text>
        </Pressable>

        <View style={[styles.settingRow, { flexDirection: 'column', gap: 8 }]}>
          <Text style={styles.body}>Blocked Accounts (SAFE-02)</Text>
          {blockedHandles.length === 0 ? (
            <Text style={styles.muted}>No blocked accounts.</Text>
          ) : (
            blockedHandles.map((h) => (
              <View key={h} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.muted}>{h}</Text>
                <Pressable onPress={() => setBlockedHandles((prev) => prev.filter((x) => x !== h))}>
                  <Text style={styles.link}>Unblock</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        <Pressable onPress={handleSignOut} style={[styles.secondaryBtn, { marginBottom: 14, flex: 0 }]}>
          <Text style={styles.body}>Sign Out Securely (AUTH-02)</Text>
        </Pressable>

        <Pressable onPress={handleSignOut} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>Request Account Deletion (DATA-01)</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.limeHeader}>Profile</Text>
        <Pressable onPress={() => setSubview('15_settings')}>
          <Text style={styles.muted}>☰ Settings</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.avatar, { borderColor: avatarColor }]}>
          <Text style={styles.avatarLetter}>{displayName[0]}</Text>
        </View>
        <View style={styles.metric}><Text style={styles.metricVal}>12</Text><Text style={styles.muted}>Videos</Text></View>
        <View style={styles.metric}><Text style={styles.metricVal}>1.4K</Text><Text style={styles.muted}>Followers</Text></View>
        <View style={styles.metric}><Text style={styles.metricVal}>184</Text><Text style={styles.muted}>Following</Text></View>
      </View>

      <Text style={styles.name}>{displayName} ✓</Text>
      <Text style={styles.muted}>@{username} • {privacy}</Text>
      <Text style={[styles.body, { marginTop: 6 }]}>{bio}</Text>

      <View style={styles.ctaRow}>
        <Pressable onPress={() => setSubview('12_edit')} style={[styles.limeBtn, { flex: 1 }]}>
          <Text style={styles.limeBtnText}>Edit Profile</Text>
        </Pressable>
        <Pressable onPress={() => setSubview('14_saved')} style={styles.secondaryBtn}>
          <Text style={styles.body}>Saved</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        {[387, 942, 1205, 610, 448, 890].map((views, idx) => (
          <View key={idx} style={styles.tile}>
            <Text style={styles.tileViews}>▷ {views}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND_CONFIG.colors.background, padding: 20, paddingTop: 58 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  limeHeader: { color: BRAND_CONFIG.colors.primary, fontSize: 22, fontWeight: '800' },
  header: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 20, fontWeight: '800', marginVertical: 14 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 18 },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  metric: { alignItems: 'center' },
  metricVal: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  name: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  body: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 14 },
  muted: { color: BRAND_CONFIG.colors.textMuted, fontSize: 13 },
  link: { color: BRAND_CONFIG.colors.primary, fontSize: 14, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', gap: 10, marginVertical: 16 },
  limeBtn: {
    backgroundColor: BRAND_CONFIG.colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  limeBtnText: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800', fontSize: 14 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tile: {
    width: '31.8%',
    height: 140,
    borderRadius: 10,
    backgroundColor: BRAND_CONFIG.colors.surface,
    justifyContent: 'flex-end',
    padding: 8,
  },
  tileViews: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  input: {
    backgroundColor: BRAND_CONFIG.colors.surface,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.border,
    borderRadius: 12,
    padding: 12,
    color: '#FFF',
    marginTop: 6,
    marginBottom: 14,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    backgroundColor: BRAND_CONFIG.colors.surface,
    marginBottom: 14,
  },
  deleteBtn: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BRAND_CONFIG.colors.danger,
    alignItems: 'center',
  },
  deleteBtnText: { color: BRAND_CONFIG.colors.danger, fontWeight: '700' },
});
