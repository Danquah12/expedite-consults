import React, { useState } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { BRAND_CONFIG } from '@vibeloop/shared';

const { height: WINDOW_HEIGHT } = Dimensions.get('window');

const DEMO_FEED = [
  {
    id: 'vid-101',
    username: 'maya_motion',
    caption: '3 smartphone lighting tricks for crisp vertical storytelling #filmmaking #creators',
    likes: 1842,
    comments: 28,
    bookmarks: 412,
    followed: true,
  },
  {
    id: 'vid-102',
    username: 'studio_nora',
    caption: 'Design thumb-zone navigation in 45 seconds #design #microlearning',
    likes: 960,
    comments: 19,
    bookmarks: 305,
    followed: false,
  },
];

/**
 * Screens 04 (For You), 05 (Following), 10 (Comments Drawer), and 16 (Report Modal)
 */
export default function FeedScreen() {
  const [tab, setTab] = useState<'for_you' | 'following'>('for_you');
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);
  const [reportOpenFor, setReportOpenFor] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const items = tab === 'following' ? DEMO_FEED.filter((v) => v.followed) : DEMO_FEED;

  return (
    <View style={styles.root}>
      {/* Top Tab Bar: Following | For you */}
      <View style={styles.topSwitch}>
        <Pressable onPress={() => setTab('following')}>
          <Text style={[styles.tabLabel, tab === 'following' && styles.tabLabelActive]}>Following</Text>
        </Pressable>
        <Pressable onPress={() => setTab('for_you')}>
          <Text style={[styles.tabLabel, tab === 'for_you' && styles.tabLabelActive]}>For you</Text>
        </Pressable>
      </View>

      <FlashList
        data={items}
        pagingEnabled
        estimatedItemSize={WINDOW_HEIGHT}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.slide, { height: WINDOW_HEIGHT - 60 }]}>
            {/* Right Action Rail (SOC-01..SOC-04, SAFE-01) */}
            <View style={styles.rail}>
              <Text style={styles.railAction}>♥ {item.likes}</Text>
              <Pressable onPress={() => setCommentsOpenFor(item.id)}>
                <Text style={styles.railAction}>💬 {item.comments}</Text>
              </Pressable>
              <Text style={styles.railAction}>🔖 {item.bookmarks}</Text>
              <Pressable onPress={() => setReportOpenFor(item.id)}>
                <Text style={styles.railReport}>🚩 Report</Text>
              </Pressable>
            </View>

            {/* Bottom Metadata */}
            <View style={styles.meta}>
              <Text style={styles.handle}>@{item.username}</Text>
              <Text style={styles.caption}>{item.caption}</Text>
            </View>
          </View>
        )}
      />

      {/* Screen 10 · Threaded Comments Modal */}
      <Modal visible={Boolean(commentsOpenFor)} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Comments (SOC-02)</Text>
              <Pressable onPress={() => setCommentsOpenFor(null)}>
                <Text style={styles.closeBtn}>Close</Text>
              </Pressable>
            </View>
            <View style={styles.commentRow}>
              <TextInput
                value={commentDraft}
                onChangeText={setCommentDraft}
                placeholder="Add a comment or reply..."
                placeholderTextColor={BRAND_CONFIG.colors.textMuted}
                style={styles.commentInput}
              />
              <Pressable onPress={() => setCommentDraft('')} style={styles.postBtn}>
                <Text style={styles.postBtnText}>Post</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Screen 16 · Report Content Modal */}
      <Modal visible={Boolean(reportOpenFor)} transparent animationType="fade">
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Report Content (SAFE-01)</Text>
            {['Inappropriate or unsafe content', 'Harassment', 'Spam or misleading', 'IP infringement'].map((reason) => (
              <Pressable key={reason} onPress={() => setReportOpenFor(null)} style={styles.reasonBtn}>
                <Text style={{ color: BRAND_CONFIG.colors.textPrimary }}>{reason}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setReportOpenFor(null)} style={{ marginTop: 10 }}>
              <Text style={styles.closeBtn}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BRAND_CONFIG.colors.background },
  topSwitch: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  tabLabel: { color: BRAND_CONFIG.colors.textMuted, fontSize: 16, fontWeight: '600' },
  tabLabelActive: {
    color: BRAND_CONFIG.colors.textPrimary,
    fontWeight: '800',
    borderBottomWidth: 2,
    borderBottomColor: BRAND_CONFIG.colors.primary,
    paddingBottom: 4,
  },
  slide: { justifyContent: 'flex-end', padding: 18, backgroundColor: '#101016' },
  rail: { position: 'absolute', right: 16, bottom: 90, alignItems: 'center', gap: 18 },
  railAction: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  railReport: { color: BRAND_CONFIG.colors.textMuted, fontSize: 12 },
  meta: { paddingRight: 72, marginBottom: 16 },
  handle: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  caption: { color: '#E4E4E7', fontSize: 14, marginTop: 6, lineHeight: 20 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: BRAND_CONFIG.colors.surface, padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  sheetTitle: { color: BRAND_CONFIG.colors.textPrimary, fontSize: 16, fontWeight: '800', marginBottom: 10 },
  closeBtn: { color: BRAND_CONFIG.colors.primary, fontWeight: '700' },
  commentRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  commentInput: {
    flex: 1,
    backgroundColor: BRAND_CONFIG.colors.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFF',
  },
  postBtn: { backgroundColor: BRAND_CONFIG.colors.primary, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 10 },
  postBtnText: { color: BRAND_CONFIG.colors.primaryText, fontWeight: '800' },
  reasonBtn: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BRAND_CONFIG.colors.border,
  },
});
