import { NextRequest, NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import {
  ensureSessionAccount,
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type StudioCategoryId =
  | 'cinematic_lifestyle'
  | 'ai_animation'
  | 'motivational'
  | 'sports_action'
  | 'business_ads'
  | 'scifi_fantasy'
  | 'educational'
  | 'ai_presenters';

export interface CreatorMarketplaceTemplate {
  id: string;
  title: string;
  authorUsername: string;
  category: StudioCategoryId;
  aspectRatio: '16:9' | '9:16';
  duration: number;
  priceCredits: number;
  usesCount: number;
  previewVideoUrl: string;
  coverUrl: string;
  prompt: string;
  voicePresetId?: string;
  visualEffect?: string;
  createdAt: string;
}

export interface AiInfluencerChannel {
  id: string;
  name: string;
  handle: string;
  ownerUsername: string;
  niche: string;
  category: StudioCategoryId;
  voicePresetId: string;
  avatarUrl: string;
  bio: string;
  signaturePrompt: string;
  followersCount: number;
  episodesCount: number;
  tipsEarnedCoins: number;
  createdAt: string;
}

const FLAGSHIP_MARKETPLACE_TEMPLATES: CreatorMarketplaceTemplate[] = [
  {
    id: 'tpl-sunrise-founder-60s',
    title: '🌅 60s Founder Sunrise & Breakthrough Cinema',
    authorUsername: 'alex_builds',
    category: 'motivational',
    aspectRatio: '9:16',
    duration: 60,
    priceCredits: 0,
    usesCount: 318,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_04_psychology_audiobooks.mp4',
    coverUrl: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=800&q=85',
    prompt:
      'Create a 60-second motivational film about overcoming adversity. Show a determined entrepreneur walking across a quiet city bridge at sunrise, sketching a product blueprint late at night, and stepping into warm golden light with inspiring narration and emotional piano-and-strings score.',
    voicePresetId: 'fenrir_motivational',
    visualEffect: 'golden_hour',
    createdAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 'tpl-luxury-product-ad-30s',
    title: '🛍️ High-Converting 30s Travertine Hero Product Ad',
    authorUsername: 'studio_nora',
    category: 'business_ads',
    aspectRatio: '16:9',
    duration: 30,
    priceCredits: 0,
    usesCount: 412,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-my1oseu9-m07s.mp4',
    coverUrl: '/brand/dept/dept-sweater-model.jpg',
    prompt:
      'Create a studio-grade 30-second luxury product commercial on warm travertine stone with golden rim lighting: macro craftsmanship reveal in Act 1, authentic sunlit lifestyle showcase in Act 2, and a poised hero finale with confident brand voiceover.',
    voicePresetId: 'aoede_host',
    visualEffect: 'cinema_anamorphic',
    createdAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'tpl-3d-pixar-sky-adventure',
    title: '🎨 3D Animated Clockwork Sky-Library Adventure',
    authorUsername: 'maya_motion',
    category: 'ai_animation',
    aspectRatio: '16:9',
    duration: 45,
    priceCredits: 40,
    usesCount: 194,
    previewVideoUrl: 'https://archive.org/download/wing-it-blender-open-movie/wing_it_1080p.mp4',
    coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=85',
    prompt:
      'Feature-film 3D animated adventure of a curious young inventor and a glowing brass owl launching an airship through a sunlit floating sky-library filled with spinning celestial globes and warm orchestral music.',
    voicePresetId: 'puck_animation',
    visualEffect: 'crisp_4k',
    createdAt: '2026-12-21T10:00:00.000Z',
  },
  {
    id: 'tpl-ai-tech-news-anchor',
    title: '🎙️ Twilight Glass Studio AI News & Tech Briefing',
    authorUsername: 'alex_builds',
    category: 'ai_presenters',
    aspectRatio: '9:16',
    duration: 30,
    priceCredits: 0,
    usesCount: 276,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-my1os94n-1q0f.mp4',
    coverUrl: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&q=85',
    prompt:
      'Charismatic on-camera digital presenter in a modern glass broadcast studio overlooking a twilight city skyline delivering three clear, energetic daily tech and AI insights directly to camera with crisp studio audio.',
    voicePresetId: 'aoede_host',
    visualEffect: 'crisp_4k',
    createdAt: '2026-12-21T12:00:00.000Z',
  },
  {
    id: 'tpl-afrobeats-rooftop-music',
    title: '🎵 Afrobeats Sunset Rooftop Music Video Pack',
    authorUsername: 'maya_motion',
    category: 'sports_action',
    aspectRatio: '16:9',
    duration: 45,
    priceCredits: 50,
    usesCount: 229,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-mxvasgt2-3i8h.mp4',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=85',
    prompt:
      'Golden-hour Afrobeats and Afro-house rooftop performance overlooking a coastal skyline: expressive dance choreography, warm anamorphic lens flare, sweeping crane camera moves, and rich log-drum rhythm.',
    voicePresetId: 'kore_storyteller',
    visualEffect: 'golden_hour',
    createdAt: '2026-12-22T14:00:00.000Z',
  },
  {
    id: 'tpl-culinary-jollof-chef',
    title: '🍳 Gourmet Chef Step-by-Step Culinary Commercial',
    authorUsername: 'kenji_cook',
    category: 'educational',
    aspectRatio: '9:16',
    duration: 30,
    priceCredits: 0,
    usesCount: 305,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_03_hunger_tamer_jollof.mp4',
    coverUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_03_hunger_tamer_jollof.jpg',
    prompt:
      'Crisp step-by-step culinary showcase in a sunlit chef kitchen preparing smoky West African Party Jollof rice: sizzling spiced tomato reduction, aromatic steam in warm backlight, and artful plating with golden plantains.',
    voicePresetId: 'kore_storyteller',
    visualEffect: 'golden_hour',
    createdAt: '2026-12-22T16:00:00.000Z',
  },
  {
    id: 'tpl-scifi-orbital-trailer',
    title: '🚀 IMAX 60s Deep-Space Europa Discovery Trailer',
    authorUsername: 'studio_nora',
    category: 'scifi_fantasy',
    aspectRatio: '16:9',
    duration: 60,
    priceCredits: 60,
    usesCount: 187,
    previewVideoUrl: 'https://archive.org/download/charge-blender-open-movie/charge_1080p.mp4',
    coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=85',
    prompt:
      'IMAX 60-second sci-fi short movie aboard an orbital observation deck above ringed ocean moon Europa as two explorers launch a deep-ice shuttle into bioluminescent clouds with deep orchestral brass and synth score.',
    voicePresetId: 'charon_cinema',
    visualEffect: 'cyberpunk_neon',
    createdAt: '2026-12-23T11:00:00.000Z',
  },
  {
    id: 'tpl-mediterranean-villa-escape',
    title: '✨ Coastal Infinity Villa & Editorial Fashion Film',
    authorUsername: 'studio_nora',
    category: 'cinematic_lifestyle',
    aspectRatio: '16:9',
    duration: 45,
    priceCredits: 35,
    usesCount: 241,
    previewVideoUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_01_plaid_shacket.mp4',
    coverUrl:
      'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_01_plaid_shacket.jpg',
    prompt:
      'Sweeping cinematic luxury travel and editorial fashion film moving from a cliffside infinity terrace above turquoise water to a candlelit travertine courtyard at sunset with smooth gimbal motion and acoustic guitar.',
    voicePresetId: 'kore_storyteller',
    visualEffect: 'cinema_anamorphic',
    createdAt: '2026-12-23T15:00:00.000Z',
  },
];

const SIGNATURE_AI_INFLUENCERS: AiInfluencerChannel[] = [
  {
    id: 'inf-nova-tech',
    name: 'Nova Mensah · AI & Cloud Anchor',
    handle: '@nova.tech.ai',
    ownerUsername: 'alex_builds',
    niche: 'Daily AI, Cybersecurity & Cloud Briefings',
    category: 'ai_presenters',
    voicePresetId: 'aoede_host',
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=90',
    bio: 'Multilingual virtual tech journalist breaking down AI, cloud architecture, and creator tools in 30 seconds.',
    signaturePrompt:
      'Charismatic on-camera tech host Nova in a sleek twilight skyline broadcast studio explaining today’s breakthrough AI workflow clearly to camera with poised gestures and studio lighting.',
    followersCount: 14820,
    episodesCount: 28,
    tipsEarnedCoins: 4650,
    createdAt: '2026-12-18T10:00:00.000Z',
  },
  {
    id: 'inf-coach-kofi',
    name: 'Coach Kofi · Sunrise Mindset & Faith',
    handle: '@coach.kofi.ai',
    ownerUsername: 'alex_builds',
    niche: 'Morning Leadership, Entrepreneurship & Faith',
    category: 'motivational',
    voicePresetId: 'fenrir_motivational',
    avatarUrl:
      'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=90',
    bio: 'Daily 60-second sunrise wisdom for founders, builders, and resilient leaders.',
    signaturePrompt:
      'Inspiring 60-second sunrise motivational film led by Coach Kofi walking across a sunlit city terrace at dawn, sharing calm, powerful wisdom on patience, faith, and disciplined execution with warm piano.',
    followersCount: 19340,
    episodesCount: 34,
    tipsEarnedCoins: 7200,
    createdAt: '2026-12-18T11:00:00.000Z',
  },
  {
    id: 'inf-amara-luxe',
    name: 'Amara Luxe · Editorial Style & Travel',
    handle: '@amara.luxe.ai',
    ownerUsername: 'studio_nora',
    niche: 'Luxury Fashion, Architecture & Bazaar Style Picks',
    category: 'cinematic_lifestyle',
    voicePresetId: 'kore_storyteller',
    avatarUrl:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=90',
    bio: 'Virtual fashion curator showcasing Bazaar Dept seasonal collections & world architecture.',
    signaturePrompt:
      'Editorial golden-hour fashion showcase featuring Amara walking across a sunlit travertine gallery terrace in tailored resort wear, smooth gimbal tracking and warm lounge soundtrack.',
    followersCount: 12490,
    episodesCount: 22,
    tipsEarnedCoins: 3890,
    createdAt: '2026-12-19T09:00:00.000Z',
  },
  {
    id: 'inf-chef-zuri',
    name: 'Chef Zuri · Global Culinary & Bazaar Eat',
    handle: '@chef.zuri.ai',
    ownerUsername: 'kenji_cook',
    niche: 'West African, Ethiopian & Global Kitchen Secrets',
    category: 'educational',
    voicePresetId: 'kore_storyteller',
    avatarUrl:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=facearea&facepad=2.0&w=400&h=400&q=90',
    bio: 'Culinary host turning Bazaar Eat signature dishes into mouth-watering 30s kitchen stories.',
    signaturePrompt:
      'Warm sunlit gourmet kitchen showcase as Chef Zuri presents freshly simmered West African Party Jollof and spiced grilled chicken with aromatic steam, macro plating shots, and friendly narration.',
    followersCount: 16110,
    episodesCount: 26,
    tipsEarnedCoins: 5120,
    createdAt: '2026-12-19T14:00:00.000Z',
  },
];

const ACTIVE_BRAND_CAMPAIGNS = [
  {
    id: 'camp-bazaar-dept-knitwear',
    brand: 'SPHERA BAZAAR DEPT',
    title: '30s Autumn Knitwear & Outerwear Commercial Bounty',
    rewardCredits: 180,
    affiliateCommissionPct: 15,
    productTitle: 'Heritage Brushed Plaid Shirt-Jacket',
    productPriceUsd: 39.99,
    category: 'business_ads' as StudioCategoryId,
    briefPrompt:
      'Create a 30-second autumn fashion commercial for the Heritage Brushed Plaid Flannel Shirt-Jacket ($39.99 on Sphera Bazaar): golden-hour city terrace walk, macro brushed wool texture, and confident shoppable finale.',
  },
  {
    id: 'camp-bazaar-eat-jollof',
    brand: 'BAZAAR EAT RESTAURANTS',
    title: '30s Smokey Party Jollof & Doro Wot Foodie Reel',
    rewardCredits: 150,
    affiliateCommissionPct: 12,
    productTitle: 'Smokey Party Jollof Rice Feast',
    productPriceUsd: 15.0,
    category: 'business_ads' as StudioCategoryId,
    briefPrompt:
      'Create an irresistible 30-second culinary commercial for Bazaar Eat’s Smokey Party Jollof Rice ($15): sizzling cast-iron spice reduction, rising aromatic steam, caramelized plantains, and warm order-now close.',
  },
  {
    id: 'camp-vibeloop-music-books',
    brand: 'VIBELOOP MUSIC & BOOKS',
    title: '30s Spoken Audiobooks & Afrobeats Radio Promo',
    rewardCredits: 120,
    affiliateCommissionPct: 20,
    productTitle: 'Psychology & Peak Focus Spoken Audiobooks',
    productPriceUsd: 0,
    category: 'motivational' as StudioCategoryId,
    briefPrompt:
      'Create an inspiring 30-second promo for VibeLoop Music & Books Spoken Audiobooks: focused founder listening on studio headphones at sunrise over a city skyline with uplifting piano and clear narration.',
  },
  {
    id: 'camp-organic-wellness',
    brand: 'BAZAAR CERTIFIED ORGANIC',
    title: '30s USDA Organic Wellness & Manuka Honey Spot',
    rewardCredits: 160,
    affiliateCommissionPct: 15,
    productTitle: 'USDA Certified Organic Wellness Bundle',
    productPriceUsd: 34.95,
    category: 'business_ads' as StudioCategoryId,
    briefPrompt:
      'Create a sunlit botanical studio commercial for Bazaar Certified Organic Wellness & Manuka Honey ($34.95): golden honey drizzle in slow motion, sunlit meadow botanicals, and clean natural living finale.',
  },
];

export async function GET(req: NextRequest) {
  const db: any = await readDbAsync();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const hydrated = session ? ensureSessionAccount(db, session) : null;
  const profile: any = hydrated?.profile || null;
  const username = String(profile?.username || session?.username || 'guest_creator');

  const customTemplates: CreatorMarketplaceTemplate[] = Array.isArray(
    db.creatorMarketplaceTemplates
  )
    ? db.creatorMarketplaceTemplates
    : [];
  const customInfluencers: AiInfluencerChannel[] = Array.isArray(db.aiInfluencerChannels)
    ? db.aiInfluencerChannels
    : [];

  const allTemplates = [...customTemplates, ...FLAGSHIP_MARKETPLACE_TEMPLATES];
  const allInfluencers = [...customInfluencers, ...SIGNATURE_AI_INFLUENCERS];

  const myTemplates = allTemplates.filter(
    (t) => t.authorUsername.toLowerCase() === username.toLowerCase()
  );
  const myInfluencers = allInfluencers.filter(
    (inf) => inf.ownerUsername.toLowerCase() === username.toLowerCase()
  );

  const royaltyCredits = Number(profile?.marketplaceRoyaltyCredits || 0);
  const walletCredits = Number(profile?.studioWalletCredits ?? profile?.coinBalance ?? 0);

  return NextResponse.json({
    ok: true,
    templates: allTemplates,
    aiInfluencers: allInfluencers,
    brandCampaigns: ACTIVE_BRAND_CAMPAIGNS,
    earningsSummary: {
      username,
      authenticated: Boolean(session),
      creatorSharePct: 90,
      royaltyCreditsEarned: royaltyCredits,
      walletCredits,
      estimatedUsdValue: Number(((royaltyCredits + walletCredits) * 0.008).toFixed(2)),
      publishedTemplatesCount: myTemplates.length,
      ownedInfluencersCount: myInfluencers.length,
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const db: any = await readDbAsync();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const hydrated = session ? ensureSessionAccount(db, session) : null;
  const profile: any = hydrated?.profile || null;
  const username = String(profile?.username || session?.username || 'creator_studio');

  if (!Array.isArray(db.creatorMarketplaceTemplates)) {
    db.creatorMarketplaceTemplates = [];
  }
  if (!Array.isArray(db.aiInfluencerChannels)) {
    db.aiInfluencerChannels = [];
  }

  // 1. PUBLISH A CREATOR TEMPLATE TO THE MARKETPLACE (Earn 90% Royalty Credits!)
  if (action === 'publish_template') {
    const title = String(body.title || '').trim().slice(0, 90);
    const prompt = String(body.prompt || '').trim().slice(0, 1400);
    if (title.length < 4 || prompt.length < 10) {
      return NextResponse.json(
        { ok: false, error: 'Provide a template title and screenplay prompt (10+ characters).' },
        { status: 400 }
      );
    }
    const priceCredits = Math.max(0, Math.min(250, Math.round(Number(body.priceCredits || 0))));
    const category = (body.category || 'cinematic_lifestyle') as StudioCategoryId;
    const aspectRatio: '16:9' | '9:16' = body.aspectRatio === '16:9' ? '16:9' : '9:16';
    const duration = Math.max(10, Math.min(60, Number(body.duration || 30)));

    const newTpl: CreatorMarketplaceTemplate = {
      id: `tpl-user-${randomUUID().slice(0, 8)}`,
      title,
      authorUsername: username,
      category,
      aspectRatio,
      duration,
      priceCredits,
      usesCount: 1,
      previewVideoUrl:
        String(body.previewVideoUrl || '').startsWith('http')
          ? String(body.previewVideoUrl)
          : FLAGSHIP_MARKETPLACE_TEMPLATES[0].previewVideoUrl,
      coverUrl:
        String(body.coverUrl || '').trim() || FLAGSHIP_MARKETPLACE_TEMPLATES[0].coverUrl,
      prompt,
      voicePresetId: body.voicePresetId ? String(body.voicePresetId) : 'kore_storyteller',
      visualEffect: body.visualEffect ? String(body.visualEffect) : 'cinema_anamorphic',
      createdAt: new Date().toISOString(),
    };

    db.creatorMarketplaceTemplates.unshift(newTpl);
    await writeDbAsync(db);
    metric('creator_marketplace.template_published', 1, { category });

    return NextResponse.json({
      ok: true,
      template: newTpl,
    });
  }

  // 2. LICENSE / REMIX A MARKETPLACE TEMPLATE (90% Creator Royalty Split)
  if (action === 'use_template') {
    const templateId = String(body.templateId || '');
    const customHit = db.creatorMarketplaceTemplates.find(
      (t: CreatorMarketplaceTemplate) => t.id === templateId
    );
    const flagshipHit = FLAGSHIP_MARKETPLACE_TEMPLATES.find((t) => t.id === templateId);
    const target: CreatorMarketplaceTemplate | undefined = customHit || flagshipHit;

    if (!target) {
      return NextResponse.json({ ok: false, error: 'Template not found.' }, { status: 404 });
    }

    const price = Number(target.priceCredits || 0);
    const isOwn = target.authorUsername.toLowerCase() === username.toLowerCase();

    if (price > 0 && !isOwn && profile) {
      const curBal = Math.max(
        0,
        Number(profile.studioWalletCredits ?? profile.coinBalance ?? 0)
      );
      if (curBal >= price) {
        profile.studioWalletCredits = Math.max(0, curBal - price);
        const royalty = Math.round(price * 0.9);
        const authorProf = (db.profiles || []).find(
          (p: any) =>
            String(p.username || '').toLowerCase() === target.authorUsername.toLowerCase()
        );
        if (authorProf) {
          authorProf.marketplaceRoyaltyCredits =
            Number(authorProf.marketplaceRoyaltyCredits || 0) + royalty;
          authorProf.studioWalletCredits =
            Number(authorProf.studioWalletCredits ?? authorProf.coinBalance ?? 0) + royalty;
          authorProf.coinBalance = Number(authorProf.coinBalance || 0) + royalty;
        }
      }
    }

    if (customHit) {
      customHit.usesCount = Number(customHit.usesCount || 0) + 1;
      await writeDbAsync(db);
    } else if (price > 0 && profile) {
      await writeDbAsync(db);
    }

    metric('creator_marketplace.template_used', 1, {
      paid: price > 0 ? 'true' : 'false',
    });

    return NextResponse.json({
      ok: true,
      template: target,
    });
  }

  // 3. CREATE A PERSISTENT AI INFLUENCER CHANNEL PERSONA
  if (action === 'create_influencer') {
    const name = String(body.name || '').trim().slice(0, 60);
    const rawHandle = String(body.handle || name)
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, 24);
    const niche = String(body.niche || 'AI Creator & Storyteller').trim().slice(0, 80);
    const signaturePrompt = String(body.signaturePrompt || '').trim().slice(0, 1200);

    if (name.length < 2 || signaturePrompt.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Enter your AI Influencer name and signature episode prompt.',
        },
        { status: 400 }
      );
    }

    const category = (body.category || 'ai_presenters') as StudioCategoryId;
    const newInf: AiInfluencerChannel = {
      id: `inf-user-${randomUUID().slice(0, 8)}`,
      name,
      handle: `@${rawHandle || 'ai.creator'}`,
      ownerUsername: username,
      niche,
      category,
      voicePresetId: String(body.voicePresetId || 'aoede_host'),
      avatarUrl:
        String(body.avatarUrl || '').startsWith('http') ||
        String(body.avatarUrl || '').startsWith('data:image/')
          ? String(body.avatarUrl)
          : SIGNATURE_AI_INFLUENCERS[0].avatarUrl,
      bio:
        String(body.bio || '').trim().slice(0, 180) ||
        `${name} — Virtual AI Influencer Channel on VibeLoop covering ${niche}.`,
      signaturePrompt,
      followersCount: 1,
      episodesCount: 1,
      tipsEarnedCoins: 0,
      createdAt: new Date().toISOString(),
    };

    db.aiInfluencerChannels.unshift(newInf);
    await writeDbAsync(db);
    metric('creator_marketplace.influencer_created', 1, { category });

    return NextResponse.json({
      ok: true,
      influencer: newInf,
    });
  }

  return NextResponse.json({ ok: false, error: `Unsupported action: ${action}` }, { status: 400 });
}
