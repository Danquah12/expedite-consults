'use client';

export type RemixCategoryId =
  | 'cinematic_lifestyle'
  | 'ai_animation'
  | 'motivational'
  | 'sports_action'
  | 'business_ads'
  | 'scifi_fantasy'
  | 'educational'
  | 'ai_presenters';

export interface StagedAiRemixPayload {
  sourceVideoId: string;
  sourceTitle: string;
  sourceCreator: string;
  category: RemixCategoryId;
  aspectRatio: '16:9' | '9:16';
  duration: number;
  prompt: string;
  referenceImageUrl?: string;
  stagedAt: string;
}

export const AI_REMIX_STORAGE_KEY = 'vl_ai_studio_remix_payload_v1';

export function inferRemixCategoryFromVideo(video: any): RemixCategoryId {
  const lp = video?.linkedProduct;
  const text = `${video?.caption || ''} ${(video?.hashtags || []).join(' ')} ${lp?.title || ''}`.toLowerCase();
  if (lp?.title || /#shoppable|#commercial|#bazaareat|#spherabazaar|#organicmarket/.test(text)) {
    return 'business_ads';
  }
  if (/animation|animated|cartoon|anime|pixar|3d|sprite|caminandes|bunny|monkaa/.test(text)) {
    return 'ai_animation';
  }
  if (/scifi|space|cyberpunk|nasa|artemis|galaxy|epic|historical|thriller|dragon|sintel|tears of steel/.test(text)) {
    return 'scifi_fantasy';
  }
  if (/presenter|podcast|briefing|interview|anchor|spokesperson/.test(text)) {
    return 'ai_presenters';
  }
  if (/sport|football|soccer|basketball|fitness|workout|dance|concert|stadium|action/.test(text)) {
    return 'sports_action';
  }
  if (/cook|recipe|tutorial|howto|explain|learn|science|setup|desk|architecture/.test(text)) {
    return 'educational';
  }
  if (/motivat|inspir|faith|leader|success|entrepreneur|mindset|wisdom/.test(text)) {
    return 'motivational';
  }
  return 'cinematic_lifestyle';
}

function cleanVideoHeadline(video: any): string {
  if (video?.linkedProduct?.title) {
    return String(video.linkedProduct.title).trim();
  }
  const raw = String(video?.caption || video?.title || 'Cinematic VibeLoop Scene')
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return raw.slice(0, 110) || 'Cinematic VibeLoop Story';
}

/**
 * Stages any video from For You, VL Tube, or /v/[id] into VibeLoop AI Creator Studio
 * so passive viewers become active creators in one tap!
 */
export function stageVideoForAiRemix(video: any): StagedAiRemixPayload {
  const category = inferRemixCategoryFromVideo(video);
  const headline = cleanVideoHeadline(video);
  const handle = String(video?.creatorUsername || video?.authorName || 'vibeloop').replace(/^@/, '');
  const isWide =
    video?.broadcastMode === 'tv_broadcast' ||
    String(video?.id || '').startsWith('vid-tube-') ||
    String(video?.id || '').startsWith('vid-gmov-') ||
    String(video?.id || '').startsWith('vid-omni-') ||
    Number(video?.duration || 0) >= 45;

  const aspectRatio: '16:9' | '9:16' = isWide ? '16:9' : '9:16';
  const duration = category === 'business_ads' ? 30 : 60;

  const prompt =
    category === 'business_ads'
      ? `Create a fresh, high-converting 30-second cinematic commercial variation inspired by "${headline}" — showcase macro craftsmanship, authentic real-world lifestyle use, dynamic camera movement, uplifting studio music, and a poised hero finale.`
      : `Create an original ${duration}-second multi-scene cinematic remix inspired by "${headline}" (from @${handle}): keep the dramatic energy and visual polish while introducing a bold new twist, expressive camera movement, inspiring narration, and a memorable ending.`;

  const refImg = String(video?.linkedProduct?.imageUrl || '').trim();
  const payload: StagedAiRemixPayload = {
    sourceVideoId: String(video?.id || ''),
    sourceTitle: headline,
    sourceCreator: `@${handle}`,
    category,
    aspectRatio,
    duration,
    prompt,
    ...(refImg.startsWith('http') || refImg.startsWith('/') ? { referenceImageUrl: refImg } : {}),
    stagedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(AI_REMIX_STORAGE_KEY, JSON.stringify(payload));
      sessionStorage.setItem('vl_ai_studio_initial_tab', 'ai_video');
      window.dispatchEvent(new CustomEvent('vl:open-ai-remix', { detail: payload }));
      // Also record remix engagement boost for personalized recommendation ranking
      const rawRemixes = JSON.parse(localStorage.getItem('vl_remixed_categories_v1') || '{}');
      rawRemixes[category] = Number(rawRemixes[category] || 0) + 1;
      localStorage.setItem('vl_remixed_categories_v1', JSON.stringify(rawRemixes));
    } catch {}
  }

  return payload;
}

export interface ViralCrossPostLinks {
  sharePageUrl: string;
  remixDeepLink: string;
  viralCaptionText: string;
  whatsappUrl: string;
  xTwitterUrl: string;
  telegramUrl: string;
  facebookUrl: string;
}

export function buildViralCrossPostLinks(params: {
  videoId: string;
  title: string;
  creatorHandle?: string;
  origin?: string;
}): ViralCrossPostLinks {
  const baseOrigin =
    params.origin ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://noctis.social');
  const cleanHandle = String(params.creatorHandle || 'vibeloop').replace(/^@/, '') || 'vibeloop';
  const vid = encodeURIComponent(String(params.videoId || 'studio'));
  const sharePageUrl = `${baseOrigin}/v/${vid}?ref=${encodeURIComponent(cleanHandle)}`;
  const remixDeepLink = `${baseOrigin}/?view=ai_studio&remix=${vid}&ref=${encodeURIComponent(cleanHandle)}`;
  const shortTitle = String(params.title || 'AI Video Creation')
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 95);

  const viralCaptionText = `🎬 "${shortTitle}" — Created with VibeLoop AI Creator Studio (@${cleanHandle}) ✨ Watch or Remix yours free at ${sharePageUrl} #VibeLoopAI #AICreator #ShortFilm`;

  return {
    sharePageUrl,
    remixDeepLink,
    viralCaptionText,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(viralCaptionText)}`,
    xTwitterUrl: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      `🎬 "${shortTitle}" — Made on VibeLoop AI ✨ Watch or Remix yours free:`
    )}&url=${encodeURIComponent(sharePageUrl)}&hashtags=VibeLoopAI,AIVideo`,
    telegramUrl: `https://t.me/share/url?url=${encodeURIComponent(sharePageUrl)}&text=${encodeURIComponent(
      `🎬 "${shortTitle}" — Watch or Remix free on VibeLoop AI!`
    )}`,
    facebookUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(sharePageUrl)}`,
  };
}
