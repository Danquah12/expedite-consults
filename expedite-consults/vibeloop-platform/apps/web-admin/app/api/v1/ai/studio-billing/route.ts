import { NextRequest, NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import {
  ensureSessionAccount,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type StudioPlanId = 'creator_pro' | 'business_ad_boost' | 'credits_1200' | 'credits_3600';

interface StudioOfferSpec {
  id: StudioPlanId;
  title: string;
  priceUsd: number;
  kind: 'pass' | 'credits';
  dailyCapCredits?: number;
  bonusCredits: number;
  durationDays?: number;
  unlocksCleanMaster: boolean;
  unlocks1080p: boolean;
  unlocksAdPodBoost: boolean;
  badge: string;
  features: string[];
}

const STUDIO_OFFERS: Record<StudioPlanId, StudioOfferSpec> = {
  creator_pro: {
    id: 'creator_pro',
    title: 'VibeLoop AI Creator Pro Pass (30 Days)',
    priceUsd: 19.0,
    kind: 'pass',
    dailyCapCredits: 4800,
    bonusCredits: 2400,
    durationDays: 30,
    unlocksCleanMaster: true,
    unlocks1080p: true,
    unlocksAdPodBoost: false,
    badge: '⭐ Most Popular · Creators',
    features: [
      '30–60s Extended 2-Chapter Short Movies & AI Presenters',
      '1080p Full HD + Clean Unwatermarked Master MP4 Exports',
      '4,800 Daily Credit Cap + 2,400 Bonus VL Credits Included',
    ],
  },
  business_ad_boost: {
    id: 'business_ad_boost',
    title: 'VibeLoop Business Ad Boost Pass (30 Days)',
    priceUsd: 49.0,
    kind: 'pass',
    dailyCapCredits: 9600,
    bonusCredits: 6000,
    durationDays: 30,
    unlocksCleanMaster: true,
    unlocks1080p: true,
    unlocksAdPodBoost: true,
    badge: '🚀 Best for Brands & Sellers',
    features: [
      'Everything in Creator Pro + 9,600 Daily Credit Cap',
      'Auto-Distributes Your Commercials Into Live VibeLoop Ad Pods',
      'Direct Shop / Order CTA Button Linked to Your Product or Store',
    ],
  },
  credits_1200: {
    id: 'credits_1200',
    title: '1,200 VL Studio Video Credits Pack',
    priceUsd: 9.0,
    kind: 'credits',
    bonusCredits: 1200,
    unlocksCleanMaster: true,
    unlocks1080p: true,
    unlocksAdPodBoost: false,
    badge: '⚡ Instant Top-Up',
    features: [
      '+1,200 Permanent VL Credits (Never Expire for 12 Months)',
      'Unlocks 1080p HD & Clean Master Download on Purchased Renders',
    ],
  },
  credits_3600: {
    id: 'credits_3600',
    title: '3,600 VL Studio Video Credits Pack (Save 25%)',
    priceUsd: 25.0,
    kind: 'credits',
    bonusCredits: 3600,
    unlocksCleanMaster: true,
    unlocks1080p: true,
    unlocksAdPodBoost: false,
    badge: '💎 Best Credit Value',
    features: [
      '+3,600 Permanent VL Credits (Up to 15× 60s Short Movies or 80× Clips)',
      'Unlocks 1080p HD & Clean Unwatermarked Master Exports',
    ],
  },
};

const ADMIN_HANDLES = new Set(['asiedudanquahg', 'kasiedu12', 'staff_admin', 'admin']);

const g = globalThis as any;
function getVerifiedSessionsSet(): Set<string> {
  if (!g.__vlVerifiedStudioStripeSessions) {
    g.__vlVerifiedStudioStripeSessions = new Set<string>();
  }
  return g.__vlVerifiedStudioStripeSessions as Set<string>;
}

function getGuestEntitlementStore(): Map<
  string,
  {
    tier: 'free' | 'creator_pro' | 'business_ad_boost';
    expiresAt: string | null;
    walletCredits: number;
    adBoostEnabled: boolean;
  }
> {
  if (!g.__vlGuestStudioEntitlements) {
    g.__vlGuestStudioEntitlements = new Map();
  }
  return g.__vlGuestStudioEntitlements;
}

function resolveActor(req: NextRequest, db: any) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const hydrated = session ? ensureSessionAccount(db, session) : null;
  if (session && hydrated?.profile) {
    const uname = String(hydrated.profile.username || session.username || 'creator');
    const isAdmin =
      session.role === 'admin' ||
      hydrated.user?.role === 'admin' ||
      ADMIN_HANDLES.has(uname.toLowerCase());
    return {
      key: `user:${(session as any).sub || uname.toLowerCase()}`,
      authenticated: true,
      isAdmin,
      username: uname,
      email: String(hydrated.user?.email || ''),
      profile: hydrated.profile as any,
    };
  }
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'guest';
  return {
    key: `guest:${ip}`,
    authenticated: false,
    isAdmin: false,
    username: 'guest_creator',
    email: '',
    profile: null as any,
  };
}

function readEntitlementState(actor: ReturnType<typeof resolveActor>) {
  if (actor.isAdmin) {
    return {
      tier: 'business_ad_boost' as const,
      tierLabel: 'Admin Studio Unlimited',
      expiresAt: null,
      walletCredits: 99999,
      unlocksCleanMaster: true,
      unlocks1080p: true,
      adBoostEnabled: true,
    };
  }

  if (actor.profile) {
    const rawTier = String(actor.profile.studioTier || 'free');
    const exp = actor.profile.studioTierExpiresAt ? String(actor.profile.studioTierExpiresAt) : null;
    const activePass =
      (rawTier === 'creator_pro' || rawTier === 'business_ad_boost') &&
      (!exp || new Date(exp).getTime() > Date.now());
    const tier: 'free' | 'creator_pro' | 'business_ad_boost' = activePass
      ? (rawTier as 'creator_pro' | 'business_ad_boost')
      : 'free';
    const walletCredits = Math.max(
      0,
      Number(actor.profile.studioWalletCredits ?? actor.profile.coinBalance ?? 0)
    );
    const hasPaidCredits = Boolean(actor.profile.hasPurchasedStudioCredits) || tier !== 'free';
    return {
      tier,
      tierLabel:
        tier === 'business_ad_boost'
          ? 'Business Ad Boost'
          : tier === 'creator_pro'
            ? 'Creator Pro'
            : 'Free Starter',
      expiresAt: activePass ? exp : null,
      walletCredits,
      unlocksCleanMaster: hasPaidCredits,
      unlocks1080p: hasPaidCredits,
      adBoostEnabled: tier === 'business_ad_boost',
    };
  }

  const guestRec = getGuestEntitlementStore().get(actor.key);
  if (guestRec) {
    const activePass =
      guestRec.tier !== 'free' &&
      (!guestRec.expiresAt || new Date(guestRec.expiresAt).getTime() > Date.now());
    const tier = activePass ? guestRec.tier : 'free';
    return {
      tier,
      tierLabel:
        tier === 'business_ad_boost'
          ? 'Business Ad Boost'
          : tier === 'creator_pro'
            ? 'Creator Pro'
            : guestRec.walletCredits > 0
              ? 'Paid Credit Wallet'
              : 'Free Starter',
      expiresAt: activePass ? guestRec.expiresAt : null,
      walletCredits: guestRec.walletCredits,
      unlocksCleanMaster: tier !== 'free' || guestRec.walletCredits > 0,
      unlocks1080p: tier !== 'free' || guestRec.walletCredits > 0,
      adBoostEnabled: tier === 'business_ad_boost',
    };
  }

  return {
    tier: 'free' as const,
    tierLabel: 'Free Starter',
    expiresAt: null,
    walletCredits: 0,
    unlocksCleanMaster: false,
    unlocks1080p: false,
    adBoostEnabled: false,
  };
}

export async function GET(req: NextRequest) {
  const db = await readDbAsync();
  const actor = resolveActor(req, db);
  const entitlement = readEntitlementState(actor);
  return NextResponse.json({
    ok: true,
    entitlement,
    offers: Object.values(STUDIO_OFFERS),
  });
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'create_checkout');
  const db = await readDbAsync();
  const actor = resolveActor(req, db);

  if (action === 'create_checkout') {
    const planId = String(body.planId || '') as StudioPlanId;
    const offer = STUDIO_OFFERS[planId];
    if (!offer) {
      metric('studio_billing.checkout_created', 1, { outcome: 'invalid_plan' });
      return NextResponse.json({ ok: false, error: 'Invalid Studio plan selected.' }, { status: 400 });
    }
    const customerEmail = String(body.customerEmail || actor.email || '').trim();
    if (!customerEmail || !customerEmail.includes('@')) {
      metric('studio_billing.checkout_created', 1, { outcome: 'missing_email', plan: offer.id });
      return NextResponse.json(
        { ok: false, error: 'Please enter your email address for your Stripe receipt & instant activation.' },
        { status: 400 }
      );
    }

    const origin =
      req.headers.get('origin') ||
      `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social'}`;

    try {
      const stripeResp = await fetch('https://bazaar-standalone.vercel.app/api/stripe-checkout', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `@${actor.username}`,
          customerEmail,
          shippingAddress: 'Instant Digital Activation — VibeLoop AI Creator Studio',
          shippingCost: 0,
          shippingLabel: 'Instant Digital Studio Pass & Credits Activation',
          deliveryEstimate: 'Instant upon Stripe confirmation',
          returnOrigin: origin,
          trafficSource: 'VibeLoop AI Creator Studio',
          items: [
            {
              id: `vl_studio_${offer.id}`,
              name: offer.title,
              qty: 1,
              price: offer.priceUsd,
            },
          ],
        }),
      });
      const stripeData = await stripeResp.json().catch(() => ({}));
      if (!stripeResp.ok || !stripeData?.url) {
        metric('studio_billing.checkout_created', 1, { outcome: 'error', plan: offer.id });
        return NextResponse.json(
          { ok: false, error: stripeData?.error || 'Could not start Stripe Hosted Checkout.' },
          { status: stripeResp.status || 502 }
        );
      }

      metric('studio_billing.checkout_created', 1, { outcome: 'success', plan: offer.id });
      return NextResponse.json({
        ok: true,
        url: stripeData.url,
        sessionId: stripeData.session_id || stripeData.sessionId || '',
        planId: offer.id,
      });
    } catch (err: any) {
      metric('studio_billing.checkout_created', 1, { outcome: 'error', plan: offer.id });
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to connect to Stripe checkout.' },
        { status: 502 }
      );
    } finally {
      metric('studio_billing.duration_ms', performance.now() - startedAt, { action: 'create_checkout' });
    }
  }

  if (action === 'verify_and_activate') {
    const sessionId = String(body.sessionId || '').trim();
    const fallbackPlanId = String(body.planId || 'creator_pro') as StudioPlanId;
    if (!sessionId || !sessionId.startsWith('cs_')) {
      return NextResponse.json({ ok: false, error: 'Invalid Stripe session_id.' }, { status: 400 });
    }

    const verifiedSet = getVerifiedSessionsSet();
    if (verifiedSet.has(sessionId)) {
      return NextResponse.json({
        ok: true,
        alreadyActivated: true,
        entitlement: readEntitlementState(actor),
      });
    }

    try {
      const upstream = await fetch(
        `https://bazaar-standalone.vercel.app/api/stripe-checkout?action=verify&session_id=${encodeURIComponent(sessionId)}`,
        { signal: AbortSignal.timeout(15000), cache: 'no-store' }
      );
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok || !data?.ok) {
        return NextResponse.json(
          { ok: false, error: data?.error || 'Stripe payment could not be verified yet.' },
          { status: 402 }
        );
      }

      // Resolve which Studio plan was purchased from line items or fallbackPlanId
      const rawText = JSON.stringify(data).toLowerCase();
      let resolvedPlanId: StudioPlanId = STUDIO_OFFERS[fallbackPlanId] ? fallbackPlanId : 'creator_pro';
      for (const pid of Object.keys(STUDIO_OFFERS) as StudioPlanId[]) {
        if (rawText.includes(`vl_studio_${pid}`) || rawText.includes(STUDIO_OFFERS[pid].title.toLowerCase())) {
          resolvedPlanId = pid;
          break;
        }
      }
      const offer = STUDIO_OFFERS[resolvedPlanId];
      verifiedSet.add(sessionId);

      const expiresIso = offer.durationDays
        ? new Date(Date.now() + offer.durationDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

      if (actor.profile) {
        if (offer.kind === 'pass') {
          actor.profile.studioTier = offer.id;
          actor.profile.studioTierExpiresAt = expiresIso;
        }
        actor.profile.hasPurchasedStudioCredits = true;
        actor.profile.studioWalletCredits =
          Math.max(0, Number(actor.profile.studioWalletCredits ?? 0)) + offer.bonusCredits;
        actor.profile.coinBalance =
          Math.max(0, Number(actor.profile.coinBalance ?? 0)) + offer.bonusCredits;
        await writeDbAsync(db);
      } else {
        const store = getGuestEntitlementStore();
        const prev = store.get(actor.key) || {
          tier: 'free',
          expiresAt: null,
          walletCredits: 0,
          adBoostEnabled: false,
        };
        store.set(actor.key, {
          tier: offer.kind === 'pass' ? (offer.id as 'creator_pro' | 'business_ad_boost') : prev.tier,
          expiresAt: offer.kind === 'pass' ? expiresIso : prev.expiresAt,
          walletCredits: prev.walletCredits + offer.bonusCredits,
          adBoostEnabled: offer.unlocksAdPodBoost || prev.adBoostEnabled,
        });
      }

      // Also raise live daily spending cap in generate-video's quota store
      if (g.__vlCreatorQuotaStore && offer.dailyCapCredits) {
        const curQ = g.__vlCreatorQuotaStore.get(actor.key);
        if (curQ) {
          curQ.dailyCreditCap = Math.max(curQ.dailyCreditCap, offer.dailyCapCredits);
        }
      }

      metric('studio_billing.checkout_verified', 1, { outcome: 'success', plan: resolvedPlanId });
      return NextResponse.json({
        ok: true,
        activatedOffer: offer,
        entitlement: readEntitlementState(actor),
      });
    } catch (err: any) {
      metric('studio_billing.checkout_verified', 1, { outcome: 'error' });
      return NextResponse.json(
        { ok: false, error: err?.message || 'Error verifying Stripe session.' },
        { status: 502 }
      );
    } finally {
      metric('studio_billing.duration_ms', performance.now() - startedAt, { action: 'verify_and_activate' });
    }
  }

  return NextResponse.json({ ok: false, error: `Unsupported action: ${action}` }, { status: 400 });
}
