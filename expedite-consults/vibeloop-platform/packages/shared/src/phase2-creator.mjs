/**
 * Phase 2 (Sprint 6) — Auto-Captions (CC), Curated Audio Library & Creator Monetization Engine
 */

export const SOUND_LIBRARY = Object.freeze([
  {
    id: 'original',
    title: 'Original Audio',
    artist: 'Creator Mic',
    bpm: 0,
    category: 'Original',
    notesHz: [],
  },
  {
    id: 'trk-lofi',
    title: 'Midnight Study Lo-Fi',
    artist: 'VibeLoop Studio',
    bpm: 86,
    category: 'Chill & Education',
    notesHz: [261.63, 329.63, 392.0, 493.88],
  },
  {
    id: 'trk-cyber',
    title: 'Neon Pulse Synth',
    artist: 'Circuit Drift',
    bpm: 122,
    category: 'Tech & Design',
    notesHz: [220.0, 261.63, 329.63, 440.0],
  },
  {
    id: 'trk-acoustic',
    title: 'Warm Sunrise Guitar',
    artist: 'folk_sessions',
    bpm: 98,
    category: 'Storytelling & Culinary',
    notesHz: [293.66, 369.99, 440.0, 587.33],
  },
  {
    id: 'trk-cinematic',
    title: 'Studio Horizon Strings',
    artist: 'Aether Score',
    bpm: 74,
    category: 'Filmmaking',
    notesHz: [196.0, 246.94, 293.66, 392.0],
  },
]);

export const TIP_TIERS = Object.freeze([
  { id: 'spark', label: 'Spark', icon: '⚡', coins: 100, usdValue: 1.0 },
  { id: 'boost', label: 'Studio Boost', icon: '🚀', coins: 500, usdValue: 5.0 },
  { id: 'patron', label: 'Super Patron', icon: '👑', coins: 1000, usdValue: 10.0 },
]);

export function getSoundTrackById(trackId = 'original') {
  return SOUND_LIBRARY.find((t) => t.id === trackId) || SOUND_LIBRARY[0];
}

/**
 * Splits spoken transcript or caption prose into evenly paced subtitle cues across clip duration.
 */
export function generateTimedCaptions(rawText = '', durationSec = 15) {
  const cleaned = String(rawText || '')
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const totalDur = Math.max(2, Number(durationSec) || 15);
  const words = cleaned.split(' ');
  const chunkSize = 6;
  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
  }

  const slot = totalDur / chunks.length;
  return chunks.map((text, idx) => ({
    startSec: Number((idx * slot).toFixed(2)),
    endSec: Number(((idx + 1) * slot).toFixed(2)),
    text,
  }));
}

/**
 * Finds the active subtitle cue for a given playback second.
 */
export function findActiveCaptionCue(cues = [], currentTimeSec = 0) {
  if (!Array.isArray(cues) || cues.length === 0) return null;
  const t = Math.max(0, Number(currentTimeSec) || 0);
  return (
    cues.find((c) => t >= c.startSec && t <= c.endSec) ||
    (t >= cues[cues.length - 1].endSec ? cues[cues.length - 1] : cues[0])
  );
}

/**
 * Computes Creator Monetization Ledger (90% creator revenue share, 100 coins = $1.00 USD).
 */
export function computeCreatorEarnings(tipsReceived = [], platformFeeRate = 0.1) {
  const grossCoins = tipsReceived.reduce((sum, t) => sum + (Number(t.coins) || 0), 0);
  const grossUsd = grossCoins / 100;
  const netCoins = Math.round(grossCoins * (1 - platformFeeRate));
  const netUsd = Number((grossUsd * (1 - platformFeeRate)).toFixed(2));

  const supporterMap = new Map();
  for (const tip of tipsReceived) {
    const prev = supporterMap.get(tip.senderId) || {
      senderId: tip.senderId,
      senderUsername: tip.senderUsername || 'supporter',
      totalCoins: 0,
    };
    prev.totalCoins += Number(tip.coins) || 0;
    supporterMap.set(tip.senderId, prev);
  }

  const topSupporters = Array.from(supporterMap.values()).sort(
    (a, b) => b.totalCoins - a.totalCoins
  );

  return {
    tipsCount: tipsReceived.length,
    grossCoins,
    netCoins,
    grossUsd: Number(grossUsd.toFixed(2)),
    netUsd,
    creatorSharePct: Math.round((1 - platformFeeRate) * 100),
    topSupporters: topSupporters.slice(0, 5),
  };
}

/**
 * Builds social sharing targets for Messenger, WhatsApp, Facebook, LinkedIn, and Instagram.
 */
export function buildSocialShareTargets({
  clipUrl = '',
  videoId = '',
  creatorUsername = 'creator',
  caption = '',
  isMobile = false,
} = {}) {
  const cleanCaption = String(caption || 'Watch this short video on VibeLoop').trim();
  const handle = String(creatorUsername || 'creator').replace(/^@/, '');
  const shareMessage = `Watch @${handle} on VibeLoop: "${cleanCaption}"`;
  const fullCopyPayload = `${shareMessage}\n${clipUrl}`;

  const isLocalUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(String(clipUrl || ''));
  const facebookValidUrl = isLocalUrl
    ? `https://noctis.social/v/${encodeURIComponent(videoId || '')}`
    : clipUrl;
  const facebookQuote = isLocalUrl ? `${shareMessage} (${clipUrl})` : shareMessage;

  return [
    {
      id: 'connectln',
      label: 'ConnectLn',
      color: '#21C9B7',
      url: `https://www.connectln.app/connectin`,
      copyPayload: fullCopyPayload,
      toastMessage: 'Publishing directly to ConnectLn Feed!',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      color: '#25D366',
      url: `https://wa.me/?text=${encodeURIComponent(fullCopyPayload)}`,
      copyPayload: fullCopyPayload,
      toastMessage: 'Opening WhatsApp with your clip ready to send!',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      color: '#0A66C2',
      url: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
        fullCopyPayload
      )}`,
      copyPayload: fullCopyPayload,
      toastMessage: 'Opening LinkedIn composer with your ConnectLn-watermarked clip!',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      color: '#1877F2',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        facebookValidUrl
      )}&quote=${encodeURIComponent(facebookQuote)}`,
      copyPayload: fullCopyPayload,
      toastMessage: 'Opening Facebook Share (clip link also copied)!',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      color: '#E1306C',
      url: 'https://www.instagram.com/direct/inbox/',
      copyPayload: fullCopyPayload,
      toastMessage: 'Caption & link copied — opening Instagram Direct!',
    },
    {
      id: 'messenger',
      label: 'Messenger',
      color: '#0084FF',
      url: isMobile
        ? `fb-messenger://share/?link=${encodeURIComponent(clipUrl)}`
        : 'https://www.messenger.com/',
      copyPayload: fullCopyPayload,
      toastMessage: 'Clip link copied — opening Messenger to paste in chat!',
    },
  ];
}
