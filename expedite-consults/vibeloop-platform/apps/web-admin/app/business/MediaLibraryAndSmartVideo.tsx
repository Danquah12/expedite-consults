'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { PromptToVideoStudio } from '../components/PromptToVideoStudio';

const FALLBACK_CATALOG = [
  {
    id: 'demo-dji-mic2',
    title: 'DJI Mic 2 Wireless Studio Microphone Kit',
    priceUsd: 279,
    sku: 'BZR-MIC-01',
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
  },
  {
    id: 'demo-key-light',
    title: 'Elgato Key Light Air Studio LED Panel',
    priceUsd: 99.99,
    sku: 'BZR-LED-02',
    imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
  },
  {
    id: 'demo-sony-zv1f',
    title: 'Sony ZV-1F 4K Creator Vlog Camera',
    priceUsd: 398,
    sku: 'BZR-CAM-03',
    imageUrl: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=640&q=80',
  },
];

interface MediaLibraryRow {
  id: string;
  title: string;
  sku: string;
  quality: 'good' | 'improve' | 'violation';
  diagnosisLabel: string;
  date: string;
  region: string;
  gmv: number;
  views: number;
  ctr: string;
  kind: 'video' | 'photo' | 'project';
  mediaUrl: string;
  accountHandle: string;
}

interface MediaAssetItem {
  id: string;
  name: string;
  type: 'video' | 'image';
  sizeLabel: string;
  url: string;
  uploadedAt: string;
}

interface ScheduledPostItem {
  id: string;
  title: string;
  productTitle: string;
  sku: string;
  scheduledDate: string;
  scheduledTime: string;
  accountHandle: string;
  status: 'Scheduled' | 'Published';
  mediaUrl: string;
}

/* ============================================================================
   1. WORKING MEDIA LIBRARY SECTION (Posts | All assets | Video projects | Quality check)
   ============================================================================ */
export function MediaLibrarySection({
  sellerListings,
  onOpenSmartVideo,
  onOpenVideoStudio,
  notify,
}: {
  sellerListings: any[];
  onOpenSmartVideo: () => void;
  onOpenVideoStudio: () => void;
  notify: (msg: string) => void;
}) {
  const catalog = useMemo(
    () => (sellerListings.length > 0 ? sellerListings : FALLBACK_CATALOG),
    [sellerListings]
  );

  const [cmTab, setCmTab] = useState<'posts' | 'assets' | 'projects' | 'quality'>('posts');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [cmSearch, setCmSearch] = useState('');
  const [qualityFilter, setQualityFilter] = useState<'all' | 'good' | 'violation' | 'improve'>('all');
  const [sortAsc, setSortAsc] = useState(false);

  // Filter & Metrics drawers + Modals
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'US' | 'UK' | 'EU'>('ALL');
  const [minGmvFilter, setMinGmvFilter] = useState<number>(0);

  const [showMetricsPanel, setShowMetricsPanel] = useState(false);
  const [showViewsCol, setShowViewsCol] = useState(true);
  const [showCtrCol, setShowCtrCol] = useState(true);
  const [showGmvCol, setShowGmvCol] = useState(true);

  const [showScheduledModal, setShowScheduledModal] = useState(false);
  const [previewRow, setPreviewRow] = useState<MediaLibraryRow | null>(null);

  // Persisted posts, projects, assets, scheduled posts & fixed quality items
  const [customPosts, setCustomPosts] = useState<any[]>([]);
  const [fixedQualityIds, setFixedQualityIds] = useState<Record<string, boolean>>({});
  const [assets, setAssets] = useState<MediaAssetItem[]>([
    {
      id: 'ast-1',
      name: 'Studio-Mic-4K-Hero.jpg',
      type: 'image',
      sizeLabel: '1.8 MB',
      url: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=640&q=80',
      uploadedAt: '2026-11-29',
    },
    {
      id: 'ast-2',
      name: 'LED-KeyLight-Reel-Cut.mp4',
      type: 'video',
      sizeLabel: '14.2 MB',
      url: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=640&q=80',
      uploadedAt: '2026-11-28',
    },
    {
      id: 'ast-3',
      name: 'Sony-Camera-Unboxing-Angle.jpg',
      type: 'image',
      sizeLabel: '2.4 MB',
      url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=640&q=80',
      uploadedAt: '2026-11-27',
    },
  ]);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPostItem[]>([
    {
      id: 'sch-1',
      title: 'Peak-Hour Flash Deal Showcase · Creator Gear',
      productTitle: 'DJI Mic 2 Wireless Studio Microphone Kit',
      sku: 'SELLER-FX3-01',
      scheduledDate: '2026-12-02',
      scheduledTime: '19:00',
      accountHandle: '@sphera_bazaar',
      status: 'Scheduled',
      mediaUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=400&q=80',
    },
  ]);

  // New scheduled post form state
  const [newSchedTitle, setNewSchedTitle] = useState('');
  const [newSchedProductId, setNewSchedProductId] = useState('');
  const [newSchedDate, setNewSchedDate] = useState('2026-12-03');
  const [newSchedTime, setNewSchedTime] = useState('11:30');
  const assetUploadRef = useRef<HTMLInputElement | null>(null);

  const syncBusinessPatch = (patch: Record<string, any>) => {
    fetch('/api/v1/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_business_state', patch }),
    }).catch(() => {});
  };

  useEffect(() => {
    try {
      const savedPosts = localStorage.getItem('vl_biz_shoppable_posts_v1');
      if (savedPosts) setCustomPosts(JSON.parse(savedPosts));

      const savedAssets = localStorage.getItem('vl_biz_media_assets_v1');
      if (savedAssets) {
        const parsed = JSON.parse(savedAssets);
        if (Array.isArray(parsed) && parsed.length > 0) setAssets(parsed);
      }

      const savedSched = localStorage.getItem('vl_biz_scheduled_posts_v1');
      if (savedSched) {
        const parsed = JSON.parse(savedSched);
        if (Array.isArray(parsed) && parsed.length > 0) setScheduledPosts(parsed);
      }

      const savedFixed = localStorage.getItem('vl_biz_quality_fixed_v1');
      if (savedFixed) setFixedQualityIds(JSON.parse(savedFixed));
    } catch {}

    // Cross-device server hydration
    fetch('/api/v1/market', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const bs = d?.businessState;
        if (!bs || typeof bs !== 'object') return;
        if (Array.isArray(bs.shoppablePosts) && bs.shoppablePosts.length > 0) {
          setCustomPosts(bs.shoppablePosts);
          try { localStorage.setItem('vl_biz_shoppable_posts_v1', JSON.stringify(bs.shoppablePosts)); } catch {}
        }
        if (Array.isArray(bs.scheduledPosts) && bs.scheduledPosts.length > 0) {
          setScheduledPosts(bs.scheduledPosts);
          try { localStorage.setItem('vl_biz_scheduled_posts_v1', JSON.stringify(bs.scheduledPosts)); } catch {}
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!newSchedProductId && catalog.length > 0) {
      setNewSchedProductId(catalog[0].id);
    }
  }, [catalog, newSchedProductId]);

  const allRows: MediaLibraryRow[] = useMemo(() => {
    const fromPublished: MediaLibraryRow[] = customPosts.map((p, idx) => ({
      id: p.id || `pub-${idx}`,
      title: p.title || `Shoppable Clip · ${p.productTitle || 'Studio Item'}`,
      sku: p.sku || `VL-POST-${idx + 1}`,
      quality: 'good',
      diagnosisLabel: '✓ Good quality (HD + FX + Tagged)',
      date: '2026-12-01',
      region: 'US',
      gmv: Number((Number(p.productPrice || 79) * 18).toFixed(2)),
      views: 4820 + idx * 1190,
      ctr: '6.8%',
      kind: p.kind === 'photo' ? 'photo' : 'video',
      mediaUrl: p.mediaUrl || FALLBACK_CATALOG[0].imageUrl,
      accountHandle: p.accountHandle || '@sphera_bazaar',
    }));

    const fromCatalog: MediaLibraryRow[] = catalog.map((item, idx) => {
      const id = `cat-row-${item.id || idx}`;
      const wasFixed = Boolean(fixedQualityIds[id]);
      const needsImprove = !wasFixed && idx % 4 === 2;
      return {
        id,
        title: `Shoppable Clip · ${String(item.title || 'Studio Gear').slice(0, 44)}`,
        sku: item.sku || `SKU-${100 + idx}`,
        quality: needsImprove ? 'improve' : 'good',
        diagnosisLabel: needsImprove
          ? '⚠ Add VLC Captions & Pin Tag at 0:03'
          : '✓ Good quality (HD + FX)',
        date: idx % 2 === 0 ? '2026-11-30' : '2026-11-27',
        region: idx % 3 === 0 ? 'US' : idx % 3 === 1 ? 'US' : 'UK',
        gmv: Number((Number(item.priceUsd || 49) * 14).toFixed(2)),
        views: 3150 + idx * 940,
        ctr: needsImprove ? '2.4%' : '5.9%',
        kind: idx % 3 === 1 ? 'project' : 'video',
        mediaUrl: item.imageUrl || FALLBACK_CATALOG[0].imageUrl,
        accountHandle: '@sphera_bazaar',
      };
    });

    return [...fromPublished, ...fromCatalog];
  }, [catalog, customPosts, fixedQualityIds]);

  const tabScopedRows = useMemo(() => {
    let base = allRows;
    if (cmTab === 'projects') {
      base = allRows.filter((r) => r.kind === 'project' || r.kind === 'video');
    } else if (cmTab === 'quality') {
      base = allRows;
    }
    return base;
  }, [allRows, cmTab]);

  const counts = useMemo(() => {
    const good = tabScopedRows.filter((r) => r.quality === 'good').length;
    const violation = tabScopedRows.filter((r) => r.quality === 'violation').length;
    const improve = tabScopedRows.filter((r) => r.quality === 'improve').length;
    return { all: tabScopedRows.length, good, violation, improve };
  }, [tabScopedRows]);

  const filteredRows = useMemo(() => {
    const q = cmSearch.trim().toLowerCase();
    return tabScopedRows
      .filter((r) => {
        if (qualityFilter !== 'all' && r.quality !== qualityFilter) return false;
        if (regionFilter !== 'ALL' && r.region !== regionFilter) return false;
        if (minGmvFilter > 0 && r.gmv < minGmvFilter) return false;
        if (q && !`${r.title} ${r.sku} ${r.diagnosisLabel} ${r.region}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => (sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  }, [cmSearch, minGmvFilter, qualityFilter, regionFilter, sortAsc, tabScopedRows]);

  const handleExportCsv = () => {
    const headers = ['Video', 'Product SKU', 'Diagnosis', 'Date', 'Region', 'Views', 'CTR', 'GMV (USD)'];
    const lines = [
      headers.join(','),
      ...filteredRows.map((r) =>
        [
          `"${r.title.replace(/"/g, '""')}"`,
          `"${r.sku}"`,
          `"${r.diagnosisLabel.replace(/"/g, '""')}"`,
          r.date,
          r.region,
          r.views,
          r.ctr,
          r.gmv.toFixed(2),
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vibeloop-media-library-${cmTab}-${dateRange}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify(`⬇ Downloaded CSV report (${filteredRows.length} rows)!`);
  };

  const handleAutoFixQuality = (rowId: string, title: string) => {
    setFixedQualityIds((prev) => {
      const next = { ...prev, [rowId]: true };
      try {
        localStorage.setItem('vl_biz_quality_fixed_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    notify(`✨ Auto-fixed VLC Captions & Product Tag on "${title}" — now Good Quality!`);
  };

  const handleAssetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVid = file.type.startsWith('video/');
    const newAsset: MediaAssetItem = {
      id: `ast-${Date.now().toString(36)}`,
      name: file.name,
      type: isVid ? 'video' : 'image',
      sizeLabel: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      url: URL.createObjectURL(file),
      uploadedAt: '2026-12-01',
    };
    setAssets((prev) => {
      const next = [newAsset, ...prev];
      try {
        localStorage.setItem('vl_biz_media_assets_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    notify(`✓ Uploaded "${file.name}" to Media Library Assets!`);
  };

  const handleAddScheduledPost = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = catalog.find((p) => p.id === newSchedProductId) || catalog[0];
    const item: ScheduledPostItem = {
      id: `sch-${Date.now().toString(36)}`,
      title: newSchedTitle.trim() || `Scheduled Showcase · ${prod.title}`,
      productTitle: prod.title,
      sku: prod.sku || 'BZR-SKU',
      scheduledDate: newSchedDate,
      scheduledTime: newSchedTime,
      accountHandle: '@sphera_bazaar',
      status: 'Scheduled',
      mediaUrl: prod.imageUrl || FALLBACK_CATALOG[0].imageUrl,
    };
    setScheduledPosts((prev) => {
      const next = [item, ...prev];
      try {
        localStorage.setItem('vl_biz_scheduled_posts_v1', JSON.stringify(next));
      } catch {}
      syncBusinessPatch({ scheduledPosts: next });
      return next;
    });
    setNewSchedTitle('');
    notify(`📅 Scheduled "${item.title}" for ${item.scheduledDate} at ${item.scheduledTime}!`);
  };

  const handlePublishScheduledNow = (sch: ScheduledPostItem) => {
    const nextSched = scheduledPosts.map((s) =>
      s.id === sch.id ? { ...s, status: 'Published' as const } : s
    );
    setScheduledPosts(nextSched);
    try {
      localStorage.setItem('vl_biz_scheduled_posts_v1', JSON.stringify(nextSched));
      const existing = JSON.parse(localStorage.getItem('vl_biz_shoppable_posts_v1') || '[]');
      const newPost = {
        id: `pub-${Date.now().toString(36)}`,
        kind: 'video',
        title: sch.title,
        accountHandle: sch.accountHandle,
        productTitle: sch.productTitle,
        productPrice: 79,
        mediaUrl: sch.mediaUrl,
        sku: sch.sku,
        status: 'Published',
        createdAt: 'Just now',
      };
      const updatedPosts = [newPost, ...(Array.isArray(existing) ? existing : [])];
      localStorage.setItem('vl_biz_shoppable_posts_v1', JSON.stringify(updatedPosts));
      setCustomPosts(updatedPosts);
      syncBusinessPatch({ scheduledPosts: nextSched, shoppablePosts: updatedPosts });
    } catch {}
    notify(`🚀 Published scheduled post "${sch.title}" live to VibeLoop!`);
  };

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Media Library</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={onOpenVideoStudio} style={grayBtn}>
            ← Video Studio
          </button>
          <button type="button" onClick={onOpenSmartVideo} style={tealBtn}>
            + Create New Video
          </button>
        </div>
      </div>

      {/* Sub-tabs: Posts | All assets | Video projects | Quality check */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #E5E7EB',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 22 }}>
          {(
            [
              { id: 'posts', label: `Posts (${allRows.length})` },
              { id: 'assets', label: `All assets (${assets.length})` },
              { id: 'projects', label: 'Video projects' },
              { id: 'quality', label: 'Quality check' },
            ] as const
          ).map((t) => {
            const active = cmTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-vl-ml-tab={t.id}
                onClick={() => setCmTab(t.id)}
                style={{
                  padding: '10px 2px',
                  border: 'none',
                  borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                  background: 'transparent',
                  color: active ? '#111827' : '#6B7280',
                  fontWeight: active ? 800 : 600,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingBottom: 6, flexWrap: 'wrap' }}>
          <select
            aria-label="Date range"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as any);
              notify(`📅 Switched Media Library range to ${e.target.value === '7d' ? 'Last 7 days' : e.target.value === '30d' ? 'Last 30 days' : 'All time'}`);
            }}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #D1D5DB',
              background: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              color: '#374151',
              cursor: 'pointer',
            }}
          >
            <option value="7d">Last 7 days: 2026-11-24 – 2026-12-01 📅</option>
            <option value="30d">Last 30 days: 2026-11-01 – 2026-12-01 📅</option>
            <option value="all">All time · Complete Archive 📅</option>
          </select>

          <input
            type="search"
            value={cmSearch}
            onChange={(e) => setCmSearch(e.target.value)}
            placeholder="Product ID | Search 🔍"
            style={{
              width: 195,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #D1D5DB',
              fontSize: 12.5,
              background: '#FFFFFF',
            }}
          />

          <button
            type="button"
            data-vl-scheduled-posts-btn="true"
            onClick={() => setShowScheduledModal(true)}
            style={grayBtn}
          >
            📅 Scheduled posts ({scheduledPosts.filter((s) => s.status === 'Scheduled').length})
          </button>
        </div>
      </div>

      {/* ALL ASSETS TAB: Uploadable Grid of Images & Videos */}
      {cmTab === 'assets' ? (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>Brand Media Assets ({assets.length})</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                Upload product photos and raw video clips once, then reuse them in Video Maker &amp; Shoppable Photos.
              </div>
            </div>
            <div>
              <input
                ref={assetUploadRef}
                type="file"
                accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={handleAssetUpload}
              />
              <button type="button" onClick={() => assetUploadRef.current?.click()} style={tealBtn}>
                📤 Upload Media Asset
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
            {assets.map((ast) => (
              <div
                key={ast.id}
                style={{
                  borderRadius: 12,
                  border: '1px solid #E5E7EB',
                  overflow: 'hidden',
                  background: '#F9FAFB',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ height: 140, position: 'relative', background: '#0F172A' }}>
                  <img
                    src={ast.url}
                    alt={ast.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'rgba(15,23,42,0.78)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 800,
                    }}
                  >
                    {ast.type === 'video' ? '🎬 VIDEO' : '🖼️ IMAGE'} · {ast.sizeLabel}
                  </span>
                </div>
                <div style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: '#111827',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ast.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, color: '#6B7280' }}>{ast.uploadedAt}</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={onOpenSmartVideo}
                        style={{ ...tealBtn, padding: '4px 8px', fontSize: 11 }}
                      >
                        Use in Video →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAssets((prev) => prev.filter((x) => x.id !== ast.id));
                          notify(`Removed "${ast.name}" from Media Assets.`);
                        }}
                        style={{ ...grayBtn, padding: '4px 7px', fontSize: 11 }}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* POSTS / VIDEO PROJECTS / QUALITY CHECK TABLE CARD */
        <div style={cardStyle}>
          {/* Filter Pills + Filter / Metrics / CSV Download Controls */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'good', label: `Good quality (${counts.good}) ⓘ` },
                  { id: 'violation', label: `Violations (${counts.violation}) ⓘ` },
                  { id: 'improve', label: `To be improved (${counts.improve}) ⓘ` },
                ] as const
              ).map((pill) => {
                const active = qualityFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    data-vl-ml-filter={pill.id}
                    onClick={() => setQualityFilter(pill.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: active ? '1px solid #0D9488' : '1px solid transparent',
                      background: active ? '#CCFBF1' : '#F3F4F6',
                      color: active ? '#0F766E' : '#374151',
                      fontSize: 12,
                      fontWeight: active ? 800 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  setShowFilterPanel((v) => !v);
                  setShowMetricsPanel(false);
                }}
                style={showFilterPanel ? { ...grayBtn, borderColor: '#0D9488', color: '#0F766E' } : grayBtn}
              >
                ⚙ Filter
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMetricsPanel((v) => !v);
                  setShowFilterPanel(false);
                }}
                style={showMetricsPanel ? { ...grayBtn, borderColor: '#0D9488', color: '#0F766E' } : grayBtn}
              >
                ⚙ Metrics
              </button>
              <button
                type="button"
                title="Export visible Media Library rows as CSV"
                onClick={handleExportCsv}
                style={grayBtn}
              >
                ⬇
              </button>
            </div>
          </div>

          {/* Expandable Filter Panel */}
          {showFilterPanel && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#F9FAFB',
                border: '1px solid #E5E7EB',
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                <span>Region:</span>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value as any)}
                  style={{ ...lightInput, width: 'auto', padding: '5px 8px' }}
                >
                  <option value="ALL">All Regions</option>
                  <option value="US">United States (US)</option>
                  <option value="UK">United Kingdom (UK)</option>
                  <option value="EU">European Union (EU)</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                <span>Min GMV: ${minGmvFilter}</span>
                <input
                  type="range"
                  min={0}
                  max={6000}
                  step={250}
                  value={minGmvFilter}
                  onChange={(e) => setMinGmvFilter(Number(e.target.value))}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegionFilter('ALL');
                  setMinGmvFilter(0);
                  setQualityFilter('all');
                  setCmSearch('');
                }}
                style={{ ...grayBtn, padding: '5px 10px', fontSize: 11.5 }}
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Expandable Metrics Column Picker */}
          {showMetricsPanel && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#F0FDFA',
                border: '1px solid #99F6E4',
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
                fontSize: 12,
                fontWeight: 700,
                color: '#0F766E',
              }}
            >
              <span>Visible Metrics Columns:</span>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                <input type="checkbox" checked={showViewsCol} onChange={(e) => setShowViewsCol(e.target.checked)} />
                Views
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                <input type="checkbox" checked={showCtrCol} onChange={(e) => setShowCtrCol(e.target.checked)} />
                CTR %
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                <input type="checkbox" checked={showGmvCol} onChange={(e) => setShowGmvCol(e.target.checked)} />
                GMV ($)
              </label>
            </div>
          )}

          {/* Responsive Data Table */}
          {filteredRows.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#6B7280' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#111827' }}>
                No matching items in this filter
              </div>
              <div style={{ fontSize: 12.5, marginTop: 4 }}>
                Switch filter back to <strong>All ({counts.all})</strong> or create a new shoppable clip in AI Video Maker.
              </div>
              <button
                type="button"
                onClick={() => {
                  setQualityFilter('all');
                  setCmSearch('');
                  setRegionFilter('ALL');
                  setMinGmvFilter(0);
                }}
                style={{ ...tealBtn, marginTop: 12 }}
              >
                Show All ({counts.all}) Items
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: '#F9FAFB',
                      borderBottom: '1px solid #E5E7EB',
                      color: '#6B7280',
                      textAlign: 'left',
                    }}
                  >
                    <th style={{ padding: '10px 12px' }}>Video / Content</th>
                    <th style={{ padding: '10px 12px' }}>Products</th>
                    <th style={{ padding: '10px 12px' }}>Diagnosis</th>
                    <th
                      onClick={() => setSortAsc((s) => !s)}
                      style={{ padding: '10px 12px', cursor: 'pointer', userSelect: 'none' }}
                      title="Sort by date"
                    >
                      Time {sortAsc ? '↑' : '↓'}
                    </th>
                    <th style={{ padding: '10px 12px' }}>Region</th>
                    {showViewsCol && <th style={{ padding: '10px 12px' }}>Views</th>}
                    {showCtrCol && <th style={{ padding: '10px 12px' }}>CTR</th>}
                    {showGmvCol && <th style={{ padding: '10px 12px' }}>GMV</th>}
                    <th style={{ padding: '10px 12px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '12px', fontWeight: 700, maxWidth: 260 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <img
                            src={row.mediaUrl}
                            alt={row.title}
                            style={{ width: 34, height: 34, borderRadius: 7, objectFit: 'cover', flexShrink: 0 }}
                          />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {row.title}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: 12 }}>{row.sku}</td>
                      <td
                        style={{
                          padding: '12px',
                          color: row.quality === 'good' ? '#0D9488' : '#D97706',
                          fontWeight: 700,
                        }}
                      >
                        {row.diagnosisLabel}
                      </td>
                      <td style={{ padding: '12px', color: '#6B7280', whiteSpace: 'nowrap' }}>{row.date}</td>
                      <td style={{ padding: '12px' }}>{row.region}</td>
                      {showViewsCol && (
                        <td style={{ padding: '12px', fontWeight: 700 }}>{row.views.toLocaleString()}</td>
                      )}
                      {showCtrCol && (
                        <td style={{ padding: '12px', fontWeight: 700, color: '#0F766E' }}>{row.ctr}</td>
                      )}
                      {showGmvCol && (
                        <td style={{ padding: '12px', fontWeight: 800 }}>${row.gmv.toFixed(2)}</td>
                      )}
                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {row.quality === 'improve' && (
                            <button
                              type="button"
                              onClick={() => handleAutoFixQuality(row.id, row.title)}
                              style={{ ...tealBtn, padding: '4px 8px', fontSize: 11 }}
                            >
                              ✨ Auto-Fix
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPreviewRow(row)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#0D9488',
                              fontWeight: 800,
                              fontSize: 12.5,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            Watch →
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SCHEDULED POSTS MODAL */}
      {showScheduledModal && (
        <div style={modalBackdrop} onClick={() => setShowScheduledModal(false)}>
          <div style={{ ...modalCard, maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488' }}>
                  MEDIA LIBRARY · SCHEDULED POSTS QUEUE
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 800 }}>
                  Schedule &amp; Manage Upcoming Shoppable Posts
                </h2>
              </div>
              <button type="button" onClick={() => setShowScheduledModal(false)} style={closeCircleBtn}>
                ✕
              </button>
            </div>

            <form
              onSubmit={handleAddScheduledPost}
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#F9FAFB',
                border: '1px solid #E5E7EB',
                marginBottom: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: '#111827' }}>+ Schedule New Post</div>
              <input
                value={newSchedTitle}
                onChange={(e) => setNewSchedTitle(e.target.value)}
                placeholder="Post title / hook (e.g. Weekend Flash Deal Showcase)..."
                style={lightInput}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 0.8fr auto', gap: 8 }}>
                <select
                  value={newSchedProductId}
                  onChange={(e) => setNewSchedProductId(e.target.value)}
                  style={lightInput}
                >
                  {catalog.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newSchedDate}
                  onChange={(e) => setNewSchedDate(e.target.value)}
                  style={lightInput}
                />
                <input
                  type="time"
                  value={newSchedTime}
                  onChange={(e) => setNewSchedTime(e.target.value)}
                  style={lightInput}
                />
                <button type="submit" style={tealBtn}>
                  Schedule
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
              {scheduledPosts.map((s) => (
                <div
                  key={s.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #E5E7EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <img
                      src={s.mediaUrl}
                      alt={s.title}
                      style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4B5563' }}>
                        {s.accountHandle} · 📅 {s.scheduledDate} at {s.scheduledTime} ·{' '}
                        <strong style={{ color: s.status === 'Published' ? '#0D9488' : '#D97706' }}>{s.status}</strong>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {s.status === 'Scheduled' && (
                      <button
                        type="button"
                        onClick={() => handlePublishScheduledNow(s)}
                        style={{ ...tealBtn, padding: '5px 10px', fontSize: 11.5 }}
                      >
                        Publish Now
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setScheduledPosts((prev) => prev.filter((x) => x.id !== s.id));
                        notify(`Removed scheduled post "${s.title}".`);
                      }}
                      style={{ ...grayBtn, padding: '5px 8px', fontSize: 11.5 }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* IN-PAGE WATCH & ANALYTICS PREVIEW MODAL */}
      {previewRow && (
        <div style={modalBackdrop} onClick={() => setPreviewRow(null)}>
          <div style={{ ...modalCard, maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeader}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488' }}>
                  SHOPPABLE CLIP PREVIEW · {previewRow.sku}
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>{previewRow.title}</h2>
              </div>
              <button type="button" onClick={() => setPreviewRow(null)} style={closeCircleBtn}>
                ✕
              </button>
            </div>
            <div
              style={{
                position: 'relative',
                height: 240,
                borderRadius: 12,
                overflow: 'hidden',
                background: '#0F172A',
                marginBottom: 14,
              }}
            >
              <img
                src={previewRow.mediaUrl}
                alt={previewRow.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: 'rgba(13,148,136,0.94)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                🛍️ Linked SKU: {previewRow.sku} · GMV ${previewRow.gmv.toFixed(2)}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
              <div style={metricTile}>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Views</div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{previewRow.views.toLocaleString()}</div>
              </div>
              <div style={metricTile}>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Click-Through</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0D9488' }}>{previewRow.ctr}</div>
              </div>
              <div style={metricTile}>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Attributed GMV</div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>${previewRow.gmv.toFixed(2)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setPreviewRow(null)} style={grayBtn}>
                Close
              </button>
              <Link href="/" style={{ ...tealBtn, textDecoration: 'none' }}>
                ▶ Open in VibeLoop Feed →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. WORKING AI VIDEO MAKER SECTION (Video editor | Video maker | Element Replacer | Inspiration)
   ============================================================================ */
export function AiVideoMakerSection({
  sellerListings,
  onOpenMediaLibrary,
  notify,
}: {
  sellerListings: any[];
  onOpenMediaLibrary: () => void;
  notify: (msg: string) => void;
}) {
  const catalog = useMemo(
    () => (sellerListings.length > 0 ? sellerListings : FALLBACK_CATALOG),
    [sellerListings]
  );

  // Active workspace tool: null (shows grid) or 'editor' | 'maker' | 'replacer'
  const [activeTool, setActiveTool] = useState<'editor' | 'maker' | 'replacer'>('editor');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customAssetUrl, setCustomAssetUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Video Editor FX toggles (SALE, VHS, MIRROR, GLOW)
  const [fxSale, setFxSale] = useState(true);
  const [fxVhs, setFxVhs] = useState(false);
  const [fxMirror, setFxMirror] = useState(false);
  const [fxGlow, setFxGlow] = useState(true);
  const [editorCaption, setEditorCaption] = useState('Studio quality delivered fast — Tap Shop Now!');
  const [editorBadgeText, setEditorBadgeText] = useState('FLASH SALE · 20% OFF');

  // Video Maker settings
  const [makerTemplate, setMakerTemplate] = useState('Studio Unboxing & 4K Mic Test');
  const [makerAspect, setMakerAspect] = useState<'16:9 Widescreen' | '9:16 Vertical'>('16:9 Widescreen');
  const [makerScript, setMakerScript] = useState(
    'Stop settling for dim lighting or muffled audio — upgrade your studio setup in 60 seconds!'
  );
  const [generating, setGenerating] = useState(false);
  const [generatedReady, setGeneratedReady] = useState(false);

  // Element Replacer settings
  const [replaceTarget, setReplaceTarget] = useState<'Background' | 'Studio Desk' | 'Lighting' | 'Product SKU'>('Background');
  const [replaceScene, setReplaceScene] = useState<'luxury_loft' | 'neon_desk' | 'white_cyclo' | 'city_skyline'>('neon_desk');
  const [replacerApplied, setReplacerApplied] = useState(false);

  useEffect(() => {
    if (!selectedProductId && catalog.length > 0) {
      setSelectedProductId(catalog[0].id);
    }
  }, [catalog, selectedProductId]);

  const activeProd = catalog.find((p) => p.id === selectedProductId) || catalog[0];

  const sceneBgMap: Record<typeof replaceScene, { label: string; bg: string }> = {
    luxury_loft: { label: 'Luxury Loft Studio', bg: 'linear-gradient(135deg, #78350F, #D97706, #1E293B)' },
    neon_desk: { label: 'Neon Broadcast Desk', bg: 'linear-gradient(135deg, #0F172A, #4F46E5, #0D9488)' },
    white_cyclo: { label: 'Clean White Cyclorama', bg: 'linear-gradient(135deg, #F8FAFC, #E2E8F0, #CBD5E1)' },
    city_skyline: { label: 'Night City Skyline', bg: 'linear-gradient(135deg, #020617, #1E3A8A, #312E81)' },
  };

  const computeLiveFilter = () => {
    const parts: string[] = [];
    if (fxGlow) parts.push('brightness(1.08) contrast(1.08) saturate(1.18)');
    if (fxVhs) parts.push('sepia(0.28) contrast(1.18) hue-rotate(-8deg)');
    return parts.join(' ') || 'none';
  };

  const handleSaveToMediaLibrary = (sourceLabel: string) => {
    try {
      const existing = JSON.parse(localStorage.getItem('vl_biz_shoppable_posts_v1') || '[]');
      const nextPost = {
        id: `ai-${Date.now().toString(36)}`,
        kind: 'video',
        title: `${sourceLabel} · ${activeProd.title}`,
        accountHandle: '@sphera_bazaar',
        productTitle: activeProd.title,
        productPrice: Number(activeProd.priceUsd || 49),
        sku: activeProd.sku || 'BZR-AI-01',
        mediaUrl: customAssetUrl || activeProd.imageUrl || FALLBACK_CATALOG[0].imageUrl,
        template: sourceLabel,
        aspectRatio: makerAspect,
        ctaText: 'Shop Now',
        tagsCount: 1,
        status: 'Published',
        createdAt: 'Just now',
      };
      const updated = [nextPost, ...(Array.isArray(existing) ? existing : [])].slice(0, 20);
      localStorage.setItem('vl_biz_shoppable_posts_v1', JSON.stringify(updated));
      fetch('/api/v1/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_business_state', patch: { shoppablePosts: updated } }),
      }).catch(() => {});
    } catch {}
    notify(`🚀 Saved "${sourceLabel} · ${activeProd.title}" to Media Library & VibeLoop!`);
  };

  const INSPIRATION_CLIPS = [
    {
      views: '34.2M',
      title: 'Studio Unboxing & 4K Mic Test',
      hook: 'Hear the difference in 3 seconds — zero background noise, studio broadcast clarity!',
      img: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=400&q=80',
    },
    {
      views: '18.7M',
      title: '3-Point LED Key Light Setup',
      hook: 'Watch how 1 LED Key Light transforms a dim desk into a 4K TV broadcast stage.',
      img: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=400&q=80',
    },
    {
      views: '16.2M',
      title: 'Behind the Scenes Live Desk Tour',
      hook: 'Every creator asks what gear runs our 860×496 Studio Stage—here is the full breakdown.',
      img: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80',
    },
    {
      views: '9.8M',
      title: 'Gimbal Tracking Transition Tutorial',
      hook: 'Smooth 3-axis tracking shots from your phone—tap the pinned product card to grab yours.',
      img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80',
    },
  ];

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>AI Video Maker</h1>
          <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
            Edit ready-to-post videos with live FX, generate shoppable product clips, or swap backgrounds with Element Replacer.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={onOpenMediaLibrary} style={grayBtn}>
            📂 Media Library
          </button>
          <Link href="/" style={{ ...tealBtn, textDecoration: 'none' }}>
            ▶ Open VibeLoop FX Stage →
          </Link>
        </div>
      </div>

      {/* Top 3 Interactive AI Video Tool Cards (Switching activeTool directly!) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 14,
          marginBottom: 18,
        }}
      >
        {(
          [
            {
              id: 'editor',
              badge: 'New',
              title: 'Video editor',
              desc: 'Edit, refine, and customize your generated videos with VibeLoop Video FX.',
              img: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=480&q=90',
            },
            {
              id: 'maker',
              title: 'Video maker',
              desc: 'Use your assets to generate shoppable videos.',
              img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=480&q=90',
            },
            {
              id: 'replacer',
              title: 'Element Replacer',
              desc: 'Replace background, outfit, model, or SKU with Green Screen AI.',
              img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=92',
            },
          ] as const
        ).map((tool) => {
          const active = activeTool === tool.id;
          return (
            <div
              key={tool.id}
              data-vl-ai-tool-card={tool.id}
              onClick={() => setActiveTool(tool.id)}
              style={{
                ...cardStyle,
                border: active ? '2px solid #0D9488' : '1px solid #E5E7EB',
                background: active ? '#F0FDFA' : '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: active ? '#0F766E' : '#111827' }}>
                    {tool.title}
                  </span>
                  {'badge' in tool && tool.badge && (
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: '#DBEAFE',
                        color: '#2563EB',
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      {tool.badge}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4, lineHeight: 1.4 }}>
                  {tool.desc}
                </div>
              </div>
              <img
                src={tool.img}
                alt={tool.title}
                style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
              />
            </div>
          );
        })}
      </div>

      {/* LIVE INTERACTIVE WORKBENCH FOR THE SELECTED TOOL */}
      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#0D9488', letterSpacing: 0.5 }}>
              {activeTool === 'editor'
                ? 'LIVE WORKBENCH · VIBELOOP SHOP VIDEO EDITOR'
                : activeTool === 'maker'
                ? 'LIVE WORKBENCH · AI SHOPPABLE VIDEO MAKER'
                : 'LIVE WORKBENCH · GREEN SCREEN AI ELEMENT REPLACER'}
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>
              {activeTool === 'editor'
                ? 'Edit your ready-to-post videos with live Video FX & product tags'
                : activeTool === 'maker'
                ? 'Generate shoppable videos directly from your catalog assets'
                : 'Swap backgrounds, studio lighting, or SKUs with 1 click'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setCustomAssetUrl(URL.createObjectURL(f));
                  notify(`✓ Loaded "${f.name}" onto the live AI Video workbench!`);
                }
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} style={grayBtn}>
              📤 Upload Clip / Photo
            </button>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              style={{ ...lightInput, width: 220 }}
            >
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  SKU: {p.title.slice(0, 30)} (${Number(p.priceUsd || 49).toFixed(0)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 18, alignItems: 'stretch' }}>
          {/* Left: Interactive Controls per Active Tool */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            {activeTool === 'editor' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={fieldLabel}>TOGGLE LIVE VIDEO FX &amp; STICKERS</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {[
                      { label: 'SALE 🏷️', active: fxSale, toggle: () => setFxSale((v) => !v) },
                      { label: 'VHS 📼', active: fxVhs, toggle: () => setFxVhs((v) => !v) },
                      { label: 'MIRROR 🪞', active: fxMirror, toggle: () => setFxMirror((v) => !v) },
                      { label: 'GLOW ✨', active: fxGlow, toggle: () => setFxGlow((v) => !v) },
                    ].map((fx) => (
                      <button
                        key={fx.label}
                        type="button"
                        onClick={fx.toggle}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 9,
                          border: fx.active ? '2px solid #0D9488' : '1px solid #D1D5DB',
                          background: fx.active ? '#CCFBF1' : '#FFFFFF',
                          color: fx.active ? '#0F766E' : '#374151',
                          fontSize: 12.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {fx.active ? '✓ ' : ''}
                        {fx.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={fieldLabel}>PROMO BADGE OVERLAY</label>
                  <input
                    value={editorBadgeText}
                    onChange={(e) => setEditorBadgeText(e.target.value)}
                    style={lightInput}
                  />
                </div>
                <div>
                  <label style={fieldLabel}>ON-SCREEN CAPTION TEXT</label>
                  <input
                    value={editorCaption}
                    onChange={(e) => setEditorCaption(e.target.value)}
                    style={lightInput}
                  />
                </div>
              </div>
            )}

            {activeTool === 'maker' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <PromptToVideoStudio
                  theme="light"
                  productTitle={activeProd?.title || 'SPHERA-BAZAAR Creator Studio Gear'}
                  onNotify={notify}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={fieldLabel}>VIRAL TEMPLATE</label>
                    <input
                      value={makerTemplate}
                      onChange={(e) => setMakerTemplate(e.target.value)}
                      style={lightInput}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>ASPECT RATIO</label>
                    <select
                      value={makerAspect}
                      onChange={(e) => setMakerAspect(e.target.value as any)}
                      style={lightInput}
                    >
                      <option value="16:9 Widescreen">16:9 Widescreen (860×496)</option>
                      <option value="9:16 Vertical">9:16 Vertical Reel</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={fieldLabel}>AI VOICEOVER &amp; HOOK SCRIPT</label>
                  <textarea
                    rows={3}
                    value={makerScript}
                    onChange={(e) => setMakerScript(e.target.value)}
                    style={{ ...lightInput, resize: 'vertical' }}
                  />
                </div>
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => {
                    setGenerating(true);
                    setGeneratedReady(false);
                    setTimeout(() => {
                      setGenerating(false);
                      setGeneratedReady(true);
                      notify(`✨ Generated "${makerTemplate}" shoppable video for ${activeProd.title}!`);
                    }, 600);
                  }}
                  style={grayBtn}
                >
                  {generating ? '⏳ Generating Shoppable Video…' : '✨ Generate Shoppable Video Preview'}
                </button>
              </div>
            )}

            {activeTool === 'replacer' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={fieldLabel}>ELEMENT TO REPLACE WITH GREEN SCREEN AI</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(['Background', 'Studio Desk', 'Lighting', 'Product SKU'] as const).map((el) => (
                      <button
                        key={el}
                        type="button"
                        onClick={() => setReplaceTarget(el)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: 8,
                          border: replaceTarget === el ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                          background: replaceTarget === el ? '#CCFBF1' : '#FFFFFF',
                          color: replaceTarget === el ? '#0F766E' : '#374151',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {el}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={fieldLabel}>CHOOSE AI REPLACEMENT SCENE</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {(Object.keys(sceneBgMap) as Array<keyof typeof sceneBgMap>).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setReplaceScene(key);
                          setReplacerApplied(true);
                          notify(`🪄 Applied "${sceneBgMap[key].label}" via Element Replacer!`);
                        }}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 9,
                          border: replaceScene === key && replacerApplied ? '2px solid #0D9488' : '1px solid #D1D5DB',
                          background: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        🎨 {sceneBgMap[key].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, paddingTop: 8, borderTop: '1px solid #E5E7EB' }}>
              <button
                type="button"
                onClick={() =>
                  handleSaveToMediaLibrary(
                    activeTool === 'editor'
                      ? 'FX Edited Clip'
                      : activeTool === 'maker'
                      ? makerTemplate
                      : `AI Replaced (${sceneBgMap[replaceScene].label})`
                  )
                }
                style={{ ...tealBtn, flex: 1 }}
              >
                🚀 Publish &amp; Save to Media Library
              </button>
            </div>
          </div>

          {/* Right: Live Interactive Visual Stage */}
          <div
            style={{
              borderRadius: 14,
              overflow: 'hidden',
              background:
                activeTool === 'replacer' && replacerApplied
                  ? sceneBgMap[replaceScene].bg
                  : '#0F172A',
              border: '1px solid #334155',
              position: 'relative',
              minHeight: 280,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: activeTool === 'replacer' && replacerApplied ? 16 : 0,
            }}
          >
            <img
              src={customAssetUrl || activeProd?.imageUrl || FALLBACK_CATALOG[0].imageUrl}
              alt="Live AI Video Stage"
              style={{
                position: activeTool === 'replacer' && replacerApplied ? 'relative' : 'absolute',
                inset: 0,
                width: activeTool === 'replacer' && replacerApplied ? '68%' : '100%',
                height: activeTool === 'replacer' && replacerApplied ? 185 : '100%',
                margin: activeTool === 'replacer' && replacerApplied ? '8px auto' : 0,
                borderRadius: activeTool === 'replacer' && replacerApplied ? 12 : 0,
                objectFit: 'cover',
                filter: activeTool === 'editor' ? computeLiveFilter() : 'none',
                transform: activeTool === 'editor' && fxMirror ? 'scaleX(-1)' : 'none',
                boxShadow: activeTool === 'replacer' && replacerApplied ? '0 14px 36px rgba(0,0,0,0.45)' : 'none',
                transition: 'all 0.2s ease',
              }}
            />

            <div style={{ position: 'relative', padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {activeTool === 'editor' && fxSale ? (
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#EF4444',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 900,
                  }}
                >
                  🏷️ {editorBadgeText}
                </span>
              ) : (
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(13,148,136,0.92)',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {activeTool === 'maker'
                    ? generatedReady
                      ? '✓ RENDERED · READY TO POST'
                      : makerAspect
                    : activeTool === 'replacer'
                    ? `🪄 ${replaceTarget}: ${replacerApplied ? sceneBgMap[replaceScene].label : 'Original'}`
                    : 'LIVE FX STAGE'}
                </span>
              )}
              {activeTool === 'editor' && fxVhs && (
                <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(0,0,0,0.75)', color: '#FACC15', fontFamily: 'monospace', fontSize: 11, fontWeight: 800 }}>
                  REC ● 00:08 VHS
                </span>
              )}
            </div>

            <div
              style={{
                position: 'relative',
                padding: 12,
                background: 'linear-gradient(to top, rgba(2,6,23,0.92), transparent)',
                color: '#FFFFFF',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                {activeTool === 'editor'
                  ? editorCaption
                  : activeTool === 'maker'
                  ? makerScript
                  : `AI Green Screen active — ${activeProd?.title}`}
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 10px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.95)',
                  color: '#0F172A',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                <span>🛍️ {activeProd?.title?.slice(0, 32)}</span>
                <span style={{ color: '#0D9488', fontWeight: 900 }}>
                  ${Number(activeProd?.priceUsd || 49).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video inspiration grid — Clicking any card loads its viral template straight into Video Maker! */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 800 }}>
            Video inspiration — High-Converting Shoppable Clips
          </div>
          <span style={{ fontSize: 12, color: '#0D9488', fontWeight: 700 }}>
            Click any clip to load its viral template into Video Maker →
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {INSPIRATION_CLIPS.map((clip) => (
            <div
              key={clip.title}
              onClick={() => {
                setActiveTool('maker');
                setMakerTemplate(clip.title);
                setMakerScript(clip.hook);
                setCustomAssetUrl(clip.img);
                setGeneratedReady(true);
                notify(`🎬 Loaded "${clip.title}" viral template into AI Video Maker!`);
              }}
              style={{
                position: 'relative',
                height: 250,
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid #E5E7EB',
                cursor: 'pointer',
              }}
            >
              <img
                src={clip.img}
                alt={clip.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: 'rgba(0,0,0,0.65)',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                👁 {clip.views}
              </span>
              <span
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: 'rgba(13,148,136,0.92)',
                  color: '#FFFFFF',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                Use Template
              </span>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: 10,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.88), transparent)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {clip.title}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: 12,
  padding: 20,
};

const tealBtn: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: 'none',
  background: '#0D9488',
  color: '#FFFFFF',
  fontSize: 12.5,
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const grayBtn: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const modalBackdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.56)',
  backdropFilter: 'blur(4px)',
  zIndex: 90,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 18,
};

const modalCard: React.CSSProperties = {
  width: '100%',
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#FFFFFF',
  color: '#111827',
  borderRadius: 16,
  padding: 22,
  boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
};

const modalHeader: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 12,
  marginBottom: 14,
};

const closeCircleBtn: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 15,
  border: '1px solid #E5E7EB',
  background: '#F9FAFB',
  color: '#374151',
  fontWeight: 800,
  cursor: 'pointer',
  flexShrink: 0,
};

const fieldLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 800,
  color: '#4B5563',
  marginBottom: 5,
  letterSpacing: 0.4,
};

const lightInput: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#FFFFFF',
  color: '#111827',
  fontSize: 12.5,
  boxSizing: 'border-box',
};

const metricTile: React.CSSProperties = {
  padding: 10,
  borderRadius: 10,
  background: '#F9FAFB',
  border: '1px solid #E5E7EB',
};
