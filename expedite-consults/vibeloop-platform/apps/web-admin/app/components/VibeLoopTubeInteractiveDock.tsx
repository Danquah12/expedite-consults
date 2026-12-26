'use client';

import React, { useEffect, useState } from 'react';
import { awardVibeLoopCoins, getVibeLoopCoinsState } from '@/lib/vibeloop-coins-engine';
import { YouTubeAiCompanionPanel } from './YouTubeAiCompanionPanel';
import { YouTubeWatchAndShopPins } from './YouTubeWatchAndShopPins';
import { VibeLoopCoinsAndTriviaBar } from './VibeLoopCoinsAndTriviaBar';

type DockPanelId = null | 'about' | 'ai' | 'notes' | 'shop' | 'trivia' | 'coins';

/**
 * Single-row, zero-clutter interactive dock for VL Tube.
 * Collapsed by default (44px) so the video theater stays clean and cinema-first;
 * clicking any pill smoothly reveals just that 1 focused tool below the bar.
 */
export function VibeLoopTubeInteractiveDock({
  video,
  products,
  isPlaying,
  getCurrentPlaybackSec,
  onSeekTo,
  onOpenProduct,
  onLaunchAiReaction,
  onLaunchWatchParty,
  onGoToMarket,
  onNotify,
}: {
  video: any;
  products: any[];
  isPlaying: boolean;
  getCurrentPlaybackSec: () => number;
  onSeekTo: (sec: number) => void;
  onOpenProduct: (prod: any) => void;
  onLaunchAiReaction: () => void;
  onLaunchWatchParty: () => void;
  onGoToMarket: () => void;
  onNotify: (msg: string) => void;
}) {
  const [openPanel, setOpenPanel] = useState<DockPanelId>(null);
  const [coinBalance, setCoinBalance] = useState<number>(() => getVibeLoopCoinsState().balance);

  useEffect(() => {
    setCoinBalance(getVibeLoopCoinsState().balance);
    const onCoins = (e: any) => {
      if (typeof e?.detail?.balance === 'number') setCoinBalance(e.detail.balance);
      else setCoinBalance(getVibeLoopCoinsState().balance);
    };
    window.addEventListener('vl:coins-updated', onCoins);
    return () => window.removeEventListener('vl:coins-updated', onCoins);
  }, []);

  // Quiet background Watch-to-Earn timer (+10 Coins per 60s watched, even when dock is collapsed!)
  useEffect(() => {
    if (!isPlaying || !video?.id) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      const { awarded, state } = awardVibeLoopCoins({
        amount: 10,
        reason: 'Watch-to-Earn minute bonus on VL Tube',
        category: 'watch',
      });
      if (awarded) setCoinBalance(state.balance);
    }, 60000);
    return () => window.clearInterval(t);
  }, [isPlaying, video?.id]);

  if (!video) return null;

  const toggle = (id: Exclude<DockPanelId, null>) => {
    setOpenPanel((cur) => (cur === id ? null : id));
  };

  return (
    <div
      data-vl-tube-interactive-dock="true"
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      {/* Compact Single-Row Action Bar (Zero Wrapping, Zero Clutter) */}
      <div
        className="vl-no-scrollbar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'nowrap',
          overflowX: 'auto',
          gap: 6,
          padding: '6px 9px',
          borderRadius: 12,
          background: '#111729',
          border: '1px solid #222C47',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap', flexShrink: 0 }}>
          {[
            { id: 'about' as const, label: 'ℹ️ About', activeColor: '#94A3B8' },
            { id: 'ai' as const, label: '✨ AI Guide', activeColor: '#818CF8' },
            { id: 'notes' as const, label: '💬 Notes', activeColor: '#38BDF8' },
            { id: 'shop' as const, label: '🛍️ Pins', activeColor: '#34D399' },
            { id: 'trivia' as const, label: '📊 Trivia', activeColor: '#C084FC' },
          ].map((btn) => {
            const active = openPanel === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-vl-dock-tab={btn.id}
                onClick={() => toggle(btn.id)}
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: active ? `1.5px solid ${btn.activeColor}` : '1px solid #273352',
                  background: active ? `${btn.activeColor}26` : '#172036',
                  color: active ? '#FFFFFF' : '#CBD5E1',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>{btn.label}</span>
                <span style={{ fontSize: 9, opacity: 0.7 }}>{active ? '▲' : '▾'}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-vl-dock-tab="coins"
          onClick={() => toggle('coins')}
          title="Open VibeLoop Coins Wallet & Redeem for $5–$15 Bazaar / Bazaar Eat Discounts"
          style={{
            padding: '4px 10px',
            borderRadius: 999,
            border: openPanel === 'coins' ? '1.5px solid #FACC15' : '1px solid rgba(251, 191, 36, 0.5)',
            background: openPanel === 'coins' ? '#F59E0B' : 'rgba(245, 158, 11, 0.16)',
            color: openPanel === 'coins' ? '#1E1B08' : '#FDE68A',
            fontSize: 11,
            fontWeight: 900,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          🪙 {coinBalance.toLocaleString()} Coins {openPanel === 'coins' ? '▲' : '▾'}
        </button>
      </div>

      {/* On-Demand Single Active Drawer (Only 1 Open at a Time!) */}
      {openPanel === 'about' && (
        <div
          data-vl-tube-about-drawer="true"
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            background: '#111729',
            border: '1px solid #222C47',
            fontSize: 12.5,
            color: '#CBD5E1',
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 800, color: '#F8FAFC', marginBottom: 4 }}>
            {Number(video?.viewsCount || 12400).toLocaleString()} views · Widescreen HD
          </div>
          <div>{video?.caption}</div>
        </div>
      )}
      {(openPanel === 'ai' || openPanel === 'notes') && (
        <YouTubeAiCompanionPanel
          key={`companion-${openPanel}`}
          video={video}
          initialTab={openPanel === 'notes' ? 'notes' : 'summary'}
          getCurrentPlaybackSec={getCurrentPlaybackSec}
          onSeekTo={onSeekTo}
          onLaunchAiReaction={onLaunchAiReaction}
          onLaunchWatchParty={onLaunchWatchParty}
          onNotify={onNotify}
        />
      )}

      {openPanel === 'shop' && (
        <YouTubeWatchAndShopPins
          video={video}
          products={products}
          getCurrentPlaybackSec={getCurrentPlaybackSec}
          onSeekTo={onSeekTo}
          onOpenProduct={onOpenProduct}
          onNotify={onNotify}
        />
      )}

      {(openPanel === 'trivia' || openPanel === 'coins') && (
        <VibeLoopCoinsAndTriviaBar
          key={`coins-${openPanel}`}
          video={video}
          isPlaying={false}
          initialRedeemOpen={openPanel === 'coins'}
          viewSection={openPanel === 'coins' ? 'wallet_only' : 'trivia_only'}
          onGoToMarket={onGoToMarket}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
