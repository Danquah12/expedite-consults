'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { awardVibeLoopCoins } from '@/lib/vibeloop-coins-engine';
import {
  detectYouTubeProductIntent,
  scoreAdForYouTubeProductIntent,
} from '@/lib/youtube-product-match-engine';

export interface VideoProductPin {
  id: string;
  timeSec: number;
  note: string;
  taggedBy: string;
  product: {
    id: string;
    title: string;
    priceUsd: number;
    imageUrl?: string;
    brand?: string;
    sku?: string;
    category?: string;
  };
}

const PINS_STORAGE_PREFIX = 'vl_watch_shop_pins_v1::';

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function YouTubeWatchAndShopPins({
  video,
  products,
  getCurrentPlaybackSec,
  onSeekTo,
  onOpenProduct,
  onNotify,
}: {
  video: any;
  products: any[];
  getCurrentPlaybackSec: () => number;
  onSeekTo: (sec: number) => void;
  onOpenProduct: (prod: any) => void;
  onNotify: (msg: string) => void;
}) {
  const [pins, setPins] = useState<VideoProductPin[]>([]);
  const [tagOpen, setTagOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedProdId, setSelectedProdId] = useState('');
  const [pinNote, setPinNote] = useState('');

  const vidId = String(video?.id || '');
  const contextStr = `${video?.caption || ''} ${(video?.hashtags || []).join(' ')} ${video?.linkedProduct?.title || ''}`;
  const ytIntent = useMemo(() => detectYouTubeProductIntent(contextStr), [contextStr]);

  // Auto-matched contextual starter pins (strictly outside YouTube's iframe) — ranks OUR closest Sphera Bazaar SKUs!
  const autoMatchedPins = useMemo<VideoProductPin[]>(() => {
    const rawList = Array.isArray(products) ? products : [];
    if (!video) return [];
    const merged: any[] = [];
    const seen = new Set<string>();
    const addCandidate = (p: any) => {
      if (!p?.title || !p?.imageUrl) return;
      const key = String(p.id || p.sku || p.title).toLowerCase().trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push(p);
    };
    if (video?.linkedProduct?.title) addCandidate(video.linkedProduct);
    for (const p of rawList) addCandidate(p);
    if (merged.length === 0) return [];

    const scored = merged
      .map((p, i) => {
        const fakeAd = {
          caption: `${p.title} ${p.brand || ''} ${p.category || ''}`,
          linkedProduct: p,
          pillar: p.brand === 'BAZAAR EAT' ? 'bazaar_eat' : 'bazaar',
        };
        const rawScore = scoreAdForYouTubeProductIntent(fakeAd, ytIntent, contextStr);
        const isPrimaryLinked =
          video?.linkedProduct?.id && String(p.id || '') === String(video.linkedProduct.id);
        const effectiveScore = isPrimaryLinked && ytIntent.matched ? Math.max(rawScore, 95) : rawScore;
        return {
          p,
          rawScore: effectiveScore,
          sortScore: effectiveScore + ((i * 37 + vidId.length * 13) % 7) * 0.01,
        };
      })
      .sort((a, b) => b.sortScore - a.sortScore);

    const strongSimilar = ytIntent.matched ? scored.filter((x) => x.rawScore >= 45) : [];
    const chosen = (strongSimilar.length > 0 ? strongSimilar : scored).slice(0, 3);

    return chosen.map(({ p, rawScore }, idx) => {
      const isSimilar = ytIntent.matched && rawScore >= 45;
      return {
        id: `auto-pin-${vidId}-${p.id || idx}`,
        timeSec: idx === 0 ? 15 : idx === 1 ? 75 : 160,
        note: isSimilar ? 'Similar to video · Buy Ours' : 'Shop similar on Sphera Bazaar',
        taggedBy: isSimilar ? '✨ Similar · Buy Ours' : 'VibeLoop Smart Match',
        product: {
          id: String(p.id || p.sku || idx),
          title: String(p.title),
          priceUsd: Number(p.priceUsd || 24.99),
          imageUrl: String(p.imageUrl || ''),
          brand: String(p.brand || 'Sphera Bazaar'),
          sku: String(p.sku || ''),
          category: String(p.category || ''),
        },
      };
    });
  }, [products, video, vidId, ytIntent, contextStr]);

  useEffect(() => {
    if (!vidId) return;
    try {
      const raw = localStorage.getItem(`${PINS_STORAGE_PREFIX}${vidId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setPins(parsed);
          return;
        }
      }
    } catch {}
    setPins([]);
  }, [vidId]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (products || []).filter((p) => p?.title);
    if (!q) return list.slice(0, 36);
    return list
      .filter((p) => `${p.title || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase().includes(q))
      .slice(0, 36);
  }, [products, search]);

  const handlePinProduct = () => {
    const prod = (products || []).find((p) => String(p?.id || p?.sku) === selectedProdId);
    if (!prod || !vidId) {
      onNotify('Select a Bazaar / Bazaar Eat product to pin to this moment.');
      return;
    }
    const atSec = Math.max(0, Math.round(getCurrentPlaybackSec()));
    const newPin: VideoProductPin = {
      id: `pin-${Date.now().toString(36)}`,
      timeSec: atSec,
      note: pinNote.trim() || `Spotted at ${fmtTime(atSec)}`,
      taggedBy: 'You (+25 Coins)',
      product: {
        id: String(prod.id || prod.sku),
        title: String(prod.title),
        priceUsd: Number(prod.priceUsd || 24.99),
        imageUrl: String(prod.imageUrl || ''),
        brand: String(prod.brand || 'Sphera Bazaar'),
        sku: String(prod.sku || ''),
        category: String(prod.category || ''),
      },
    };
    const next = [newPin, ...pins].slice(0, 20);
    setPins(next);
    try {
      localStorage.setItem(`${PINS_STORAGE_PREFIX}${vidId}`, JSON.stringify(next));
    } catch {}

    const { awarded } = awardVibeLoopCoins({
      amount: 25,
      reason: `Tagged "${String(prod.title).slice(0, 32)}" at ${fmtTime(atSec)}`,
      category: 'product_tag',
      dedupeKey: `tag::${vidId}::${newPin.product.id}`,
    });

    setPinNote('');
    setSelectedProdId('');
    setTagOpen(false);
    onNotify(
      awarded
        ? `🛍️ Pinned "${prod.title}" at ${fmtTime(atSec)} — earned +25 VibeLoop Coins!`
        : `🛍️ Pinned "${prod.title}" at ${fmtTime(atSec)}!`
    );
  };

  if (!video) return null;

  const displayPins = [...pins, ...autoMatchedPins.filter((ap) => !pins.some((p) => p.product.id === ap.product.id))];

  return (
    <div
      data-vl-watch-and-shop-pins="true"
      style={{
        padding: '13px 15px',
        borderRadius: 16,
        background: 'rgba(13, 20, 38, 0.96)',
        border: '1px solid rgba(52, 211, 153, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(52, 211, 153, 0.5)',
              color: '#6EE7B7',
              fontSize: 10.5,
              fontWeight: 900,
            }}
          >
            {ytIntent.matched ? `🛍️ ${ytIntent.categoryLabel.toUpperCase()} · BUY OURS` : '🛍️ WATCH & SHOP · BUY OURS'}
          </span>
          <span style={{ fontSize: 11.5, color: '#CBD5E1', fontWeight: 700 }}>
            {ytIntent.matched ? (
              <strong style={{ color: '#6EE7B7' }}>{ytIntent.buyOursHeadline}</strong>
            ) : (
              <>
                Spot gear, outfits, food or books? Tag them to earn <strong style={{ color: '#FDE68A' }}>+25 Coins</strong>!
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setTagOpen((o) => !o)}
          style={{
            padding: '6px 13px',
            borderRadius: 999,
            border: 'none',
            background: tagOpen ? '#334155' : 'linear-gradient(135deg, #10B981, #38BDF8)',
            color: tagOpen ? '#F8FAFC' : '#042F2E',
            fontSize: 11.5,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          {tagOpen ? '✕ Close Tagger' : '+ Tag a Product (+25 Coins)'}
        </button>
      </div>

      {tagOpen && (
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: '#090E1C',
            border: '1px solid #264150',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 827+ Bazaar & Bazaar Eat items…"
              style={{
                padding: '8px 11px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#F8FAFC',
                fontSize: 12,
              }}
            />
            <select
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              style={{
                padding: '8px 11px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#F8FAFC',
                fontSize: 12,
              }}
            >
              <option value="">Choose product to pin at current moment…</option>
              {filteredProducts.map((p) => {
                const pid = String(p.id || p.sku);
                return (
                  <option key={pid} value={pid}>
                    {p.title} — ${Number(p.priceUsd || 0).toFixed(2)}
                  </option>
                );
              })}
            </select>
            <input
              value={pinNote}
              onChange={(e) => setPinNote(e.target.value)}
              placeholder="Short note (e.g. 'On the desk at 2:14')"
              style={{
                padding: '8px 11px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#F8FAFC',
                fontSize: 12,
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handlePinProduct}
              style={{
                padding: '7px 15px',
                borderRadius: 9,
                border: 'none',
                background: '#10B981',
                color: '#042F2E',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              📌 Pin Product Now (+25 Coins)
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Companion Product Pin Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 9 }}>
        {displayPins.slice(0, 6).map((pin) => (
          <div
            key={pin.id}
            style={{
              padding: 10,
              borderRadius: 12,
              background: '#0B1121',
              border: '1px solid #222E4C',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
            }}
          >
            {pin.product.imageUrl ? (
              <img
                src={pin.product.imageUrl}
                alt={pin.product.title}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 9,
                  objectFit: 'cover',
                  background: '#161F38',
                  flexShrink: 0,
                }}
              />
            ) : null}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
                <button
                  type="button"
                  onClick={() => {
                    onSeekTo(pin.timeSec);
                    onNotify(`⏩ Jumped to pinned item at ${fmtTime(pin.timeSec)}`);
                  }}
                  style={{
                    padding: '1px 6px',
                    borderRadius: 5,
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#7DD3FC',
                    fontSize: 10,
                    fontFamily: 'monospace',
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  @ {fmtTime(pin.timeSec)}
                </button>
                <span style={{ fontSize: 10, color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pin.taggedBy}
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: '#FFFFFF',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {pin.product.title}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: '#6EE7B7' }}>
                  ${Number(pin.product.priceUsd || 0).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenProduct(pin.product)}
                  style={{
                    padding: '3px 9px',
                    borderRadius: 999,
                    border: 'none',
                    background: '#10B981',
                    color: '#042F2E',
                    fontSize: 10.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  Buy Ours →
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
