'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { awardVibeLoopCoins } from '@/lib/vibeloop-coins-engine';

export interface LinkedYouTubeChannelRecord {
  channelId: string;
  channelName: string;
  channelHandle: string;
  totalVideos: number;
  affiliateProductTitle?: string;
  affiliateCommissionPct?: number;
  syncedAt: string;
}

const LINKED_CHANNELS_KEY = 'vl_linked_youtube_channels_v1';

const CHANNEL_CATEGORIES = [
  { id: 'movies', label: '🎬 Movies & Short Films' },
  { id: 'music', label: '🎵 Music & Afrobeats' },
  { id: 'tech', label: '💻 Tech, AI & Tutorials' },
  { id: 'food', label: '🍽️ Cooking & Food Vlogs' },
  { id: 'education', label: '🎓 Education & Podcasts' },
  { id: 'lifestyle', label: '✨ Lifestyle, Travel & Faith' },
];

export function YouTubeChannelSyncModal({
  open,
  onClose,
  marketProducts,
  onChannelSynced,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  marketProducts: any[];
  onChannelSynced: (videos: any[], meta: LinkedYouTubeChannelRecord) => void;
  onNotify: (msg: string) => void;
}) {
  const [channelInput, setChannelInput] = useState('');
  const [category, setCategory] = useState('movies');
  const [maxVideos, setMaxVideos] = useState(10);
  const [selectedProdId, setSelectedProdId] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    channelName: string;
    channelHandle: string;
    importedCount: number;
    alreadySyncedCount: number;
    totalChannelVideos: number;
    affiliateCommissionPct: number;
    videos: any[];
  } | null>(null);
  const [linkedChannels, setLinkedChannels] = useState<LinkedYouTubeChannelRecord[]>([]);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(LINKED_CHANNELS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setLinkedChannels(parsed);
      }
    } catch {}
  }, [open]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    const list = Array.isArray(marketProducts) ? marketProducts : [];
    if (!q) return list.slice(0, 40);
    return list
      .filter((p) => {
        const hay = `${p?.title || ''} ${p?.brand || ''} ${p?.category || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [marketProducts, prodSearch]);

  const selectedProduct = useMemo(
    () => (marketProducts || []).find((p) => String(p?.id || p?.sku) === selectedProdId) || null,
    [marketProducts, selectedProdId]
  );

  if (!open) return null;

  const handleSync = async () => {
    setError('');
    setResult(null);
    if (!channelInput.trim()) {
      setError('Paste your YouTube @handle, channel URL, or any video link from your channel.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/youtube-growth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_creator_channel',
          channelInput: channelInput.trim(),
          category,
          maxVideos,
          linkedProduct: selectedProduct
            ? {
                id: selectedProduct.id || selectedProduct.sku,
                title: selectedProduct.title,
                priceUsd: Number(selectedProduct.priceUsd || 29.99),
                imageUrl: selectedProduct.imageUrl || '',
                brand: selectedProduct.brand || 'SPHERA-BAZAAR',
                sku: selectedProduct.sku || '',
                ctaText: 'Shop Creator Pick →',
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not sync YouTube channel right now.');
        return;
      }

      const record: LinkedYouTubeChannelRecord = {
        channelId: data.channelId,
        channelName: data.channelName,
        channelHandle: data.channelHandle,
        totalVideos: data.totalChannelVideos,
        affiliateProductTitle: selectedProduct?.title,
        affiliateCommissionPct: data.affiliateCommissionPct || 0,
        syncedAt: new Date().toISOString(),
      };

      const nextList = [
        record,
        ...linkedChannels.filter((c) => c.channelId !== record.channelId),
      ].slice(0, 12);
      setLinkedChannels(nextList);
      try {
        localStorage.setItem(LINKED_CHANNELS_KEY, JSON.stringify(nextList));
      } catch {}

      setResult({
        channelName: data.channelName,
        channelHandle: data.channelHandle,
        importedCount: data.importedCount,
        alreadySyncedCount: data.alreadySyncedCount,
        totalChannelVideos: data.totalChannelVideos,
        affiliateCommissionPct: data.affiliateCommissionPct,
        videos: Array.isArray(data.videos) ? data.videos : [],
      });

      if (Array.isArray(data.videos) && data.videos.length > 0) {
        onChannelSynced(data.videos, record);
      }
      awardVibeLoopCoins({
        amount: 50,
        reason: `Synced YouTube channel ${data.channelName}`,
        category: 'channel_sync',
        dedupeKey: `yt-chan::${data.channelId}`,
      });
      onNotify(
        `🔗 Synced ${data.channelName} (${data.totalChannelVideos} embed-verified videos${selectedProduct ? ' + 10% Bazaar Affiliate tag' : ''}) — earned +50 VibeLoop Coins!`
      );
    } catch (e: any) {
      setError(e?.message || 'Network error while syncing YouTube channel.');
    } finally {
      setBusy(false);
    }
  };

  const estCommissionPerSale = selectedProduct
    ? (Number(selectedProduct.priceUsd || 0) * 0.1).toFixed(2)
    : null;

  return (
    <div
      data-vl-youtube-channel-sync-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1400,
        background: 'rgba(5, 8, 18, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 20,
          background: '#0F1629',
          border: '1.5px solid rgba(56, 189, 248, 0.5)',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.72)',
          padding: 22,
          color: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.06em' }}>
              🔗 CREATOR CHANNEL SYNC · 100% YOUTUBE EMBED-COMPLIANT
            </div>
            <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 900 }}>
              Link Your YouTube Channel to VibeLoop
            </h2>
            <div style={{ fontSize: 12.5, color: '#94A3B8', lineHeight: 1.45 }}>
              Auto-pull your latest embed-authorized YouTube videos straight into VL Tube. Every watch still counts toward your YouTube views —{' '}
              <strong style={{ color: '#6EE7B7' }}>plus earn 10% Bazaar / Bazaar Eat affiliate commission from Day 1</strong>!
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              border: '1px solid #334155',
              background: '#161F38',
              color: '#CBD5E1',
              fontWeight: 900,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Channel Input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0' }}>
            YouTube Channel @Handle, Channel URL, or Any Video From Your Channel
          </label>
          <input
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSync();
            }}
            placeholder="e.g. @mkbhd, https://www.youtube.com/@YourChannel, or https://youtu.be/..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '11px 13px',
              borderRadius: 11,
              border: '1px solid #334155',
              background: '#080C17',
              color: '#FFFFFF',
              fontSize: 13,
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>Quick test examples:</span>
            {[
              { label: '@TED', val: '@TED' },
              { label: '@NASA', val: '@NASA' },
              { label: '@MKBHD', val: '@mkbhd' },
              { label: '@COLORSxSTUDIOS', val: 'UC2Qw1dzXDBAZPwS7zm37g8g' },
            ].map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => setChannelInput(ex.val)}
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  border: '1px solid #283554',
                  background: '#141D35',
                  color: '#93C5FD',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category + Max Videos */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#CBD5E1', marginBottom: 4 }}>
              VL Tube Category
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 11px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            >
              {CHANNEL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#CBD5E1', marginBottom: 4 }}>
              Videos to Sync
            </div>
            <select
              value={maxVideos}
              onChange={(e) => setMaxVideos(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '9px 11px',
                borderRadius: 10,
                border: '1px solid #334155',
                background: '#080C17',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            >
              {[5, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  Latest {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional Day-1 Bazaar Affiliate Product Pin */}
        <div
          style={{
            padding: 13,
            borderRadius: 13,
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(52, 211, 153, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ fontSize: 12.5, fontWeight: 900, color: '#6EE7B7' }}>
              💰 Monetize Day 1: Tag a Bazaar / VL Market Product (10% Affiliate Commission)
            </div>
            {estCommissionPerSale && (
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: '#10B981',
                  color: '#042F2E',
                  fontSize: 11,
                  fontWeight: 900,
                }}
              >
                Earn ${estCommissionPerSale} / sale
              </span>
            )}
          </div>
          <input
            value={prodSearch}
            onChange={(e) => setProdSearch(e.target.value)}
            placeholder="Search 827+ Bazaar & Bazaar Eat products to pin next to your synced videos…"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '8px 11px',
              borderRadius: 9,
              border: '1px solid #29454A',
              background: '#080E1A',
              color: '#F8FAFC',
              fontSize: 12,
            }}
          />
          <select
            value={selectedProdId}
            onChange={(e) => setSelectedProdId(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 11px',
              borderRadius: 9,
              border: '1px solid #29454A',
              background: '#080E1A',
              color: '#F8FAFC',
              fontSize: 12,
            }}
          >
            <option value="">(Optional) Auto-match products from Sphera Bazaar…</option>
            {filteredProducts.map((p) => {
              const pid = String(p?.id || p?.sku || '');
              return (
                <option key={pid} value={pid}>
                  {p.title} — ${Number(p.priceUsd || 0).toFixed(2)} ({p.brand || 'Bazaar'})
                </option>
              );
            })}
          </select>
        </div>

        {error && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(248, 113, 113, 0.5)',
              color: '#FECACA',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            {error}
          </div>
        )}

        {result && (
          <div
            style={{
              padding: 13,
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(52, 211, 153, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 900, color: '#6EE7B7' }}>
              ✅ {result.channelName} ({result.channelHandle}) is Live on VL Tube!
            </div>
            <div style={{ fontSize: 12, color: '#D1FAE5' }}>
              Synced <strong>{result.totalChannelVideos}</strong> embed-verified videos ({result.importedCount} new, {result.alreadySyncedCount} already in library). Your newest video is queued at the top of VL Tube right now.
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '10px 16px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#161F38',
              color: '#CBD5E1',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {result ? 'Done & Watch' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSync}
            disabled={busy}
            style={{
              padding: '10px 20px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #38BDF8, #10B981)',
              color: '#042F2E',
              fontSize: 13,
              fontWeight: 900,
              cursor: busy ? 'wait' : 'pointer',
            }}
          >
            {busy ? '⟳ Resolving Channel & Verifying Embeds…' : '🔗 Sync My YouTube Channel →'}
          </button>
        </div>

        {/* Previously Linked Channels */}
        {linkedChannels.length > 0 && (
          <div style={{ borderTop: '1px solid #1E293B', paddingTop: 12 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#94A3B8', marginBottom: 8 }}>
              Your Linked YouTube Channels ({linkedChannels.length})
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {linkedChannels.map((c) => (
                <button
                  key={c.channelId}
                  type="button"
                  onClick={() => setChannelInput(c.channelId)}
                  style={{
                    padding: '6px 11px',
                    borderRadius: 10,
                    border: '1px solid #2A3656',
                    background: '#121A2F',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span style={{ color: '#38BDF8' }}>▶</span>
                  <span>{c.channelName}</span>
                  <span style={{ color: '#6EE7B7', fontSize: 10.5 }}>({c.totalVideos})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
