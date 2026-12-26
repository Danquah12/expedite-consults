'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  awardVibeLoopCoins,
  COIN_REWARD_TIERS,
  getInteractiveTriviaForVideo,
  getVibeLoopCoinsState,
  redeemVibeLoopCoins,
  type VibeLoopCoinsState,
} from '@/lib/vibeloop-coins-engine';

export function VibeLoopCoinsAndTriviaBar({
  video,
  isPlaying = true,
  initialRedeemOpen = false,
  viewSection = 'all',
  onGoToMarket,
  onNotify,
}: {
  video: any;
  isPlaying?: boolean;
  initialRedeemOpen?: boolean;
  viewSection?: 'all' | 'wallet_only' | 'trivia_only';
  onGoToMarket?: () => void;
  onNotify: (msg: string) => void;
}) {
  const [coinsState, setCoinsState] = useState<VibeLoopCoinsState>(() => getVibeLoopCoinsState());
  const [redeemOpen, setRedeemOpen] = useState(initialRedeemOpen || viewSection === 'wallet_only');
  const [pollVotedIdx, setPollVotedIdx] = useState<number | null>(null);
  const [pollVotes, setPollVotes] = useState<number[]>([18, 12, 7]);
  const [triviaPickedIdx, setTriviaPickedIdx] = useState<number | null>(null);

  const vidId = String(video?.id || 'default');
  const challenge = useMemo(() => getInteractiveTriviaForVideo(video), [video]);

  // Listen for live cross-component VibeLoop Coin updates
  useEffect(() => {
    setCoinsState(getVibeLoopCoinsState());
    const onUpdate = (e: any) => {
      if (e?.detail) setCoinsState(e.detail);
      else setCoinsState(getVibeLoopCoinsState());
    };
    window.addEventListener('vl:coins-updated', onUpdate);
    return () => window.removeEventListener('vl:coins-updated', onUpdate);
  }, []);

  // Reset per-video poll/trivia selection when switching videos
  useEffect(() => {
    setPollVotedIdx(null);
    setTriviaPickedIdx(null);
    const seed = vidId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    setPollVotes([14 + (seed % 19), 9 + ((seed * 3) % 13), 5 + ((seed * 7) % 11)]);
  }, [vidId]);

  // Automatic Watch-to-Earn timer: +10 Coins for every 60s of active viewing
  useEffect(() => {
    if (!isPlaying || !vidId) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      const { awarded, state } = awardVibeLoopCoins({
        amount: 10,
        reason: 'Watch-to-Earn minute bonus on VL Tube',
        category: 'watch',
      });
      if (awarded) {
        setCoinsState(state);
      }
    }, 60000);
    return () => window.clearInterval(t);
  }, [isPlaying, vidId]);

  const handleVotePoll = (idx: number) => {
    if (pollVotedIdx !== null) return;
    setPollVotedIdx(idx);
    setPollVotes((prev) => prev.map((v, i) => (i === idx ? v + 1 : v)));
    const { awarded, state } = awardVibeLoopCoins({
      amount: 15,
      reason: `Voted in live video poll`,
      category: 'poll',
      dedupeKey: `poll::${vidId}`,
    });
    setCoinsState(state);
    onNotify(awarded ? '🗳️ Vote counted — earned +15 VibeLoop Coins!' : '🗳️ Vote counted!');
  };

  const handleAnswerTrivia = (idx: number) => {
    if (triviaPickedIdx !== null) return;
    setTriviaPickedIdx(idx);
    const isCorrect = idx === challenge.correctIdx;
    if (isCorrect) {
      const { awarded, state } = awardVibeLoopCoins({
        amount: challenge.rewardCoins,
        reason: `Won video trivia challenge`,
        category: 'trivia',
        dedupeKey: `trivia::${challenge.id}`,
      });
      setCoinsState(state);
      onNotify(
        awarded
          ? `🎉 Spot on! Earned +${challenge.rewardCoins} VibeLoop Coins toward Bazaar discounts!`
          : '🎉 Correct answer!'
      );
    } else {
      onNotify('Good try! The highlighted answer unlocks Coins on the next video.');
    }
  };

  const handleRedeem = (tierId: (typeof COIN_REWARD_TIERS)[number]['id']) => {
    const res = redeemVibeLoopCoins(tierId);
    setCoinsState(res.state);
    if (!res.ok || !res.voucher) {
      onNotify(res.error || 'Not enough Coins yet — keep watching, voting, or tagging products!');
      return;
    }
    navigator.clipboard?.writeText(res.voucher.code).catch(() => {});
    onNotify(`🎁 Redeemed ${res.voucher.code} (${res.voucher.label}) — promo code copied to clipboard!`);
  };

  const totalPollVotes = pollVotes.reduce((a, b) => a + b, 0);
  const nextTier = COIN_REWARD_TIERS.find((t) => coinsState.balance < t.costCoins) || COIN_REWARD_TIERS[0];
  const pctToNext = Math.min(100, Math.round((coinsState.balance / nextTier.costCoins) * 100));

  return (
    <div
      data-vl-coins-and-trivia-bar="true"
      style={{
        padding: '13px 15px',
        borderRadius: 16,
        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(15, 23, 42, 0.96) 45%, rgba(16, 185, 129, 0.1))',
        border: '1px solid rgba(251, 191, 36, 0.4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      {/* Top Coins Wallet Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '4px 11px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #F59E0B, #FACC15)',
              color: '#1E1B08',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            🪙 {coinsState.balance.toLocaleString()} VibeLoop Coins
          </span>
          <span style={{ fontSize: 11.5, color: '#CBD5E1', fontWeight: 700 }}>
            {coinsState.balance >= 150
              ? '🎉 Ready to redeem for $5–$15 Bazaar / Bazaar Eat discounts!'
              : `${150 - coinsState.balance} more Coins to unlock $5 OFF Bazaar (${pctToNext}%)`}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setRedeemOpen((o) => !o)}
            style={{
              padding: '6px 13px',
              borderRadius: 999,
              border: '1px solid rgba(251, 191, 36, 0.6)',
              background: redeemOpen ? '#F59E0B' : 'rgba(245, 158, 11, 0.2)',
              color: redeemOpen ? '#1E1B08' : '#FDE68A',
              fontSize: 11.5,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            🎁 {redeemOpen ? 'Hide Rewards' : 'Redeem for Bazaar Discounts'}
          </button>
          {onGoToMarket && (
            <button
              type="button"
              onClick={onGoToMarket}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid rgba(52, 211, 153, 0.5)',
                background: 'rgba(16, 185, 129, 0.16)',
                color: '#6EE7B7',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              🛍️ Spend in VL Market →
            </button>
          )}
        </div>
      </div>

      {/* Expandable Coin Redemption Drawer */}
      {redeemOpen && (
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: '#090E1C',
            border: '1px solid rgba(251, 191, 36, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 900, color: '#FDE68A' }}>
            🎁 Trade VibeLoop Coins for Instant Sphera Bazaar &amp; Bazaar Eat Promo Codes
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 8 }}>
            {COIN_REWARD_TIERS.map((tier) => {
              const canAfford = coinsState.balance >= tier.costCoins;
              return (
                <div
                  key={tier.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: '#12192E',
                    border: canAfford ? '1px solid #10B981' : '1px solid #243052',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 900, color: '#6EE7B7' }}>{tier.badge}</span>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#FDE68A' }}>🪙 {tier.costCoins}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#CBD5E1' }}>{tier.label}</div>
                  <button
                    type="button"
                    onClick={() => handleRedeem(tier.id)}
                    style={{
                      marginTop: 'auto',
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: 'none',
                      background: canAfford ? '#10B981' : '#1E293B',
                      color: canAfford ? '#042F2E' : '#94A3B8',
                      fontSize: 11.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    {canAfford ? `Unlock ${tier.code}` : `Need ${tier.costCoins - coinsState.balance} more`}
                  </button>
                </div>
              );
            })}
          </div>
          {coinsState.vouchers.length > 0 && (
            <div style={{ fontSize: 11.5, color: '#A7F3D0', fontWeight: 700 }}>
              ✅ Your Active Promo Codes:{' '}
              {coinsState.vouchers.slice(0, 3).map((v) => `${v.code} (${v.label})`).join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* Side-by-Side Live Video Poll (+15 Coins) + Quick Trivia (+35 Coins) */}
      {viewSection !== 'wallet_only' && (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
        {/* Live Poll */}
        <div
          style={{
            padding: 11,
            borderRadius: 12,
            background: '#0B1121',
            border: '1px solid #222E4C',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11.5, fontWeight: 900, color: '#7DD3FC' }}>📊 LIVE VIEWER POLL</span>
            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#FDE68A' }}>+15 Coins</span>
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#FFFFFF' }}>{challenge.pollQuestion}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {challenge.pollOptions.map((opt, idx) => {
              const pct = totalPollVotes > 0 ? Math.round((pollVotes[idx] / totalPollVotes) * 100) : 0;
              const voted = pollVotedIdx === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleVotePoll(idx)}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: voted ? '1.5px solid #10B981' : '1px solid #293656',
                    background: '#131C33',
                    color: '#F8FAFC',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: pollVotedIdx === null ? 'pointer' : 'default',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  {pollVotedIdx !== null && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: `${pct}%`,
                        background: voted ? 'rgba(16, 185, 129, 0.28)' : 'rgba(56, 189, 248, 0.16)',
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>{opt}</span>
                  {pollVotedIdx !== null && (
                    <span style={{ position: 'relative', zIndex: 1, color: voted ? '#6EE7B7' : '#94A3B8' }}>
                      {pct}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Trivia */}
        <div
          style={{
            padding: 11,
            borderRadius: 12,
            background: '#0B1121',
            border: '1px solid #222E4C',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11.5, fontWeight: 900, color: '#C4B5FD' }}>🧠 WATCH-TO-EARN TRIVIA</span>
            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#6EE7B7' }}>+{challenge.rewardCoins} Coins</span>
          </div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.35 }}>
            {challenge.question}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {challenge.options.map((opt, idx) => {
              const picked = triviaPickedIdx === idx;
              const isCorrect = idx === challenge.correctIdx;
              const revealed = triviaPickedIdx !== null;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswerTrivia(idx)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: revealed
                      ? isCorrect
                        ? '1.5px solid #10B981'
                        : picked
                          ? '1.5px solid #EF4444'
                          : '1px solid #293656'
                      : '1px solid #293656',
                    background: revealed && isCorrect ? 'rgba(16, 185, 129, 0.2)' : '#131C33',
                    color: '#F8FAFC',
                    fontSize: 11.5,
                    fontWeight: 800,
                    textAlign: 'left',
                    cursor: revealed ? 'default' : 'pointer',
                  }}
                >
                  {revealed && isCorrect ? '✅ ' : revealed && picked ? '✕ ' : ''}
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
