'use client';

export interface VibeLoopCoinLedgerEntry {
  id: string;
  amount: number;
  reason: string;
  category: 'watch' | 'poll' | 'trivia' | 'product_tag' | 'curator' | 'channel_sync' | 'redeem';
  at: string;
}

export interface RedeemedVoucherRecord {
  id: string;
  code: string;
  label: string;
  costCoins: number;
  redeemedAt: string;
}

export interface VibeLoopCoinsState {
  balance: number;
  lifetimeEarned: number;
  watchMinutesEarned: number;
  pollsVoted: number;
  triviaWon: number;
  productsTagged: number;
  channelsCurated: number;
  claimedKeys: string[];
  vouchers: RedeemedVoucherRecord[];
  ledger: VibeLoopCoinLedgerEntry[];
}

export const COIN_REWARD_TIERS = [
  {
    id: 'tier_5_off',
    code: 'VLCOIN5',
    label: '$5 Off Sphera Bazaar or Bazaar Eat',
    costCoins: 150,
    badge: '$5 OFF',
  },
  {
    id: 'tier_10_off',
    code: 'VLCOIN10',
    label: '$10 Off Any Order ($45+)',
    costCoins: 300,
    badge: '$10 OFF',
  },
  {
    id: 'tier_15_pct',
    code: 'VLCOIN15',
    label: '15% Off Entire Cart + Free Shipping',
    costCoins: 500,
    badge: '15% OFF',
  },
] as const;

const COINS_STORAGE_KEY = 'vl_coins_rewards_wallet_v1';

const DEFAULT_COINS_STATE: VibeLoopCoinsState = {
  balance: 75, // Welcome starter coins so users see immediate progress toward first $5 Bazaar reward!
  lifetimeEarned: 75,
  watchMinutesEarned: 0,
  pollsVoted: 0,
  triviaWon: 0,
  productsTagged: 0,
  channelsCurated: 0,
  claimedKeys: [],
  vouchers: [],
  ledger: [
    {
      id: 'welcome-bonus',
      amount: 75,
      reason: 'Welcome Bonus — Watch, vote, tag & curate to unlock $5–$15 Bazaar rewards!',
      category: 'watch',
      at: new Date().toISOString(),
    },
  ],
};

export function getVibeLoopCoinsState(): VibeLoopCoinsState {
  if (typeof window === 'undefined') return DEFAULT_COINS_STATE;
  try {
    const raw = localStorage.getItem(COINS_STORAGE_KEY);
    if (!raw) return DEFAULT_COINS_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_COINS_STATE,
      ...parsed,
      claimedKeys: Array.isArray(parsed?.claimedKeys) ? parsed.claimedKeys : [],
      vouchers: Array.isArray(parsed?.vouchers) ? parsed.vouchers : [],
      ledger: Array.isArray(parsed?.ledger) ? parsed.ledger : DEFAULT_COINS_STATE.ledger,
    };
  } catch {
    return DEFAULT_COINS_STATE;
  }
}

function persistCoinsState(next: VibeLoopCoinsState): VibeLoopCoinsState {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(COINS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('vl:coins-updated', { detail: next }));
    } catch {}
  }
  return next;
}

export function awardVibeLoopCoins(params: {
  amount: number;
  reason: string;
  category: VibeLoopCoinLedgerEntry['category'];
  dedupeKey?: string;
}): { awarded: boolean; state: VibeLoopCoinsState } {
  const cur = getVibeLoopCoinsState();
  if (params.dedupeKey && cur.claimedKeys.includes(params.dedupeKey)) {
    return { awarded: false, state: cur };
  }
  const amt = Math.max(1, Math.round(Number(params.amount || 0)));
  const entry: VibeLoopCoinLedgerEntry = {
    id: `coin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    amount: amt,
    reason: params.reason,
    category: params.category,
    at: new Date().toISOString(),
  };
  const next: VibeLoopCoinsState = {
    ...cur,
    balance: cur.balance + amt,
    lifetimeEarned: cur.lifetimeEarned + amt,
    watchMinutesEarned: cur.watchMinutesEarned + (params.category === 'watch' ? 1 : 0),
    pollsVoted: cur.pollsVoted + (params.category === 'poll' ? 1 : 0),
    triviaWon: cur.triviaWon + (params.category === 'trivia' ? 1 : 0),
    productsTagged: cur.productsTagged + (params.category === 'product_tag' ? 1 : 0),
    channelsCurated: cur.channelsCurated + (params.category === 'curator' ? 1 : 0),
    claimedKeys: params.dedupeKey ? [params.dedupeKey, ...cur.claimedKeys].slice(0, 400) : cur.claimedKeys,
    ledger: [entry, ...cur.ledger].slice(0, 40),
  };
  return { awarded: true, state: persistCoinsState(next) };
}

export function redeemVibeLoopCoins(tierId: (typeof COIN_REWARD_TIERS)[number]['id']): {
  ok: boolean;
  error?: string;
  voucher?: RedeemedVoucherRecord;
  state: VibeLoopCoinsState;
} {
  const cur = getVibeLoopCoinsState();
  const tier = COIN_REWARD_TIERS.find((t) => t.id === tierId);
  if (!tier) return { ok: false, error: 'Reward tier not found.', state: cur };
  if (cur.balance < tier.costCoins) {
    return {
      ok: false,
      error: `You need ${tier.costCoins - cur.balance} more Coins to unlock ${tier.badge}.`,
      state: cur,
    };
  }
  const voucher: RedeemedVoucherRecord = {
    id: `vch-${Date.now().toString(36)}`,
    code: tier.code,
    label: tier.label,
    costCoins: tier.costCoins,
    redeemedAt: new Date().toISOString(),
  };
  const entry: VibeLoopCoinLedgerEntry = {
    id: `redeem-${Date.now().toString(36)}`,
    amount: -tier.costCoins,
    reason: `Redeemed ${tier.code} (${tier.label})`,
    category: 'redeem',
    at: new Date().toISOString(),
  };
  const next: VibeLoopCoinsState = {
    ...cur,
    balance: cur.balance - tier.costCoins,
    vouchers: [voucher, ...cur.vouchers].slice(0, 20),
    ledger: [entry, ...cur.ledger].slice(0, 40),
  };
  return { ok: true, voucher, state: persistCoinsState(next) };
}

export interface VideoTriviaChallenge {
  id: string;
  question: string;
  options: string[];
  correctIdx: number;
  rewardCoins: number;
  pollQuestion: string;
  pollOptions: string[];
}

export function getInteractiveTriviaForVideo(video: any): VideoTriviaChallenge {
  const id = String(video?.id || 'default');
  const hay = `${video?.caption || ''} ${(video?.hashtags || []).join(' ')} ${video?.linkedProduct?.title || ''}`.toLowerCase();

  if (/food|jollof|cook|chef|eat|kitchen|spice|honey|chai|restaurant|organic/.test(hay)) {
    return {
      id: `trv-food-${id}`,
      question: '🍽️ Quick Culinary Trivia (+35 Coins): Which VibeLoop hub connects food videos directly to local kitchens & organic pantry orders?',
      options: ['Bazaar Eat & Certified Organic Market', 'Radio FM Only', 'Desktop Wallpaper Store'],
      correctIdx: 0,
      rewardCoins: 35,
      pollQuestion: 'Craving check — would you order this dish or ingredient tonight?',
      pollOptions: ['🔥 Ordering Now', '😋 Saving for Weekend', '👨‍🍳 Cooking It Myself'],
    };
  }
  if (/music|afro|song|dj|beat|concert|dance|audio|headset|podcast/.test(hay)) {
    return {
      id: `trv-music-${id}`,
      question: '🎧 Music & Audio Trivia (+35 Coins): Where can you stream curated songs, audiobooks, books & podcasts alongside video ads?',
      options: ['VibeLoop Music & Books Hub', 'File Explorer', 'Calendar App'],
      correctIdx: 0,
      rewardCoins: 35,
      pollQuestion: 'Rate the vibe of this track / performance:',
      pollOptions: ['🔥 Instant Playlist Add', '🎶 Smooth Groove', '⚡ Play Next Track'],
    };
  }
  if (/tech|ai|space|nasa|code|setup|desk|charger|keyboard|gadget|scifi/.test(hay)) {
    return {
      id: `trv-tech-${id}`,
      question: '💻 Tech & AI Trivia (+35 Coins): How many Bazaar products can creators pin next to their synced YouTube videos for 10% affiliate earnings?',
      options: ['827+ Verified Bazaar & Bazaar Eat Products', 'Only 3 Items', 'None'],
      correctIdx: 0,
      rewardCoins: 35,
      pollQuestion: 'Would you upgrade your setup with gear featured in this stream?',
      pollOptions: ['⚡ Yes — Adding to Cart', '👀 Comparing Specs', '💡 Watching for Ideas'],
    };
  }
  return {
    id: `trv-cinema-${id}`,
    question: '🎬 Cinema & Community Trivia (+35 Coins): What can you spend VibeLoop Coins on after watching, voting, tagging & curating?',
    options: ['$5–$15 Off Sphera Bazaar & Bazaar Eat Promo Codes', 'Nothing — Points Expire Immediately', 'Only Weather Alerts'],
    correctIdx: 0,
    rewardCoins: 35,
    pollQuestion: 'How are you rating this feature so far?',
    pollOptions: ['🔥 10/10 Must-Watch', '👏 Great Storytelling', '🎉 Invite Friends to Watch Party'],
  };
}
