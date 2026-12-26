'use client';

import React from 'react';
import {
  formatAdCtaLabel,
  formatAdPriceLabel,
  pickBalancedContextualAdTrio,
  resolveAdPillar,
  resolveAdPillarBadge,
  type UniversalPlatformAdItem,
} from '@/lib/universal-platform-ad-catalog';

export function VibeLoopThreeProductOutroGrid({
  podItems,
  fallbackProduct,
  supplementalPool,
  contextText,
  stepOffset = 0,
  onSelectProduct,
}: {
  podItems: any[];
  fallbackProduct?: any | null;
  supplementalPool?: UniversalPlatformAdItem[];
  contextText?: string;
  stepOffset?: number;
  onSelectProduct: (prod: any) => void;
}) {
  const products = React.useMemo(() => {
    const out: any[] = [];
    const seen = new Set<string>();
    for (const item of Array.isArray(podItems) ? podItems : []) {
      const lp = item?.linkedProduct || item;
      const key = String(lp?.id || item?.id || '').toLowerCase();
      if (lp?.title && key && !seen.has(key)) {
        seen.add(key);
        out.push({
          ...lp,
          imageUrl: lp.imageUrl || item?.coverUrl || '',
          videoUrl: item?.videoUrl || lp?.videoUrl || '',
          isSimilarProductMatch: Boolean(item?.isSimilarProductMatch || lp?.isSimilarProductMatch),
          buyOursPitch: item?.buyOursPitch || lp?.buyOursPitch,
        });
      }
      if (out.length >= 3) break;
    }
    if (out.length === 0 && fallbackProduct?.title) {
      const fk = String(fallbackProduct.id || fallbackProduct.title).toLowerCase();
      seen.add(fk);
      out.push(fallbackProduct);
    }
    // Spread across Bazaar, Bazaar Eat, and Music & Books so every outro card grid showcases 3 diverse platform offerings!
    if (out.length < 3 && Array.isArray(supplementalPool) && supplementalPool.length > 0) {
      const balanced = pickBalancedContextualAdTrio({
        pool: supplementalPool,
        contextText,
        stepOffset,
        excludeIds: Array.from(seen),
      });
      for (const extra of balanced) {
        if (out.length >= 3) break;
        const lp = extra.linkedProduct;
        const key = String(lp.id || extra.id).toLowerCase();
        if (lp.title && !seen.has(key)) {
          seen.add(key);
          out.push({
            ...lp,
            imageUrl: lp.imageUrl || extra.coverUrl || '',
            videoUrl: extra.videoUrl || '',
            isSimilarProductMatch: Boolean(extra.isSimilarProductMatch),
            buyOursPitch: extra.buyOursPitch,
          });
        }
      }
    }
    return out;
  }, [podItems, fallbackProduct, supplementalPool, contextText, stepOffset]);

  return (
    <div
      className="vl-outro-root"
      data-vl-three-product-outro="true"
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: '38px 14px 24px',
        boxSizing: 'border-box',
        background:
          'radial-gradient(circle at 50% 35%, rgba(16, 185, 129, 0.24), rgba(5, 8, 20, 0.98) 72%)',
        textAlign: 'center',
        overflowY: 'auto',
      }}
    >
      <div
        className="vl-outro-badge"
        style={{
          padding: '4px 12px',
          borderRadius: 999,
          background: 'rgba(16, 185, 129, 0.16)',
          border: '1px solid rgba(52, 211, 153, 0.6)',
          color: '#6EE7B7',
          fontSize: 10.5,
          fontWeight: 900,
          letterSpacing: '0.06em',
          whiteSpace: 'nowrap',
          maxWidth: '100%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        ✨{' '}
        {products.some((p) => p?.isSimilarProductMatch)
          ? 'SIMILAR TO THIS VIDEO · BUY OURS ON SPHERA BAZAAR'
          : products.length === 1
            ? 'FEATURED SPOTLIGHT'
            : `FEATURED ${products.length} SPOTLIGHTS`}
        {!products.some((p) => p?.isSimilarProductMatch) && (
          <span className="vl-ad-break-verbose"> · BAZAAR · BAZAAR EAT · MUSIC &amp; BOOKS</span>
        )}
      </div>

      <div
        className="vl-outro-cards"
        data-vl-outro-count={String(products.length)}
        style={{
          width: '100%',
          maxWidth: products.length === 1 ? 320 : products.length === 2 ? 540 : 760,
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(1, products.length)}, minmax(0, 1fr))`,
          gap: 10,
        }}
      >
        {products.map((prod, idx) => {
          const pillar = resolveAdPillar(prod);
          const badge = prod?.isSimilarProductMatch ? '✨ Similar · Buy Ours' : resolveAdPillarBadge(prod);
          const priceLabel = formatAdPriceLabel(prod);
          const ctaVerb = prod?.isSimilarProductMatch
            ? pillar === 'bazaar_eat'
              ? 'Order Ours'
              : pillar === 'music_books'
                ? formatAdCtaLabel(prod).replace(/\s*→$/, '')
                : 'Buy Ours'
            : formatAdCtaLabel(prod).replace(/\s*→$/, '');
          const ctaBg =
            pillar === 'bazaar_eat'
              ? 'linear-gradient(135deg, #F97316, #EA580C)'
              : pillar === 'music_books'
                ? 'linear-gradient(135deg, #A855F7, #7E22CE)'
                : 'linear-gradient(135deg, #10B981, #059669)';
          const ctaTextCol = pillar === 'bazaar' ? '#03251E' : '#FFFFFF';
          const borderCol =
            pillar === 'bazaar_eat'
              ? '1.5px solid rgba(251, 146, 60, 0.65)'
              : pillar === 'music_books'
                ? '1.5px solid rgba(192, 132, 252, 0.65)'
                : idx === 0
                  ? '1.5px solid rgba(52, 211, 153, 0.65)'
                  : '1px solid rgba(148, 163, 184, 0.28)';

          return (
            <div
              key={`${prod.id || prod.title}-${idx}`}
              className="vl-outro-card"
              onClick={(e) => {
                e.stopPropagation();
                onSelectProduct(prod);
              }}
              style={{
                padding: '10px 10px 11px',
                borderRadius: 14,
                background: 'rgba(13, 19, 36, 0.92)',
                border: borderCol,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 7,
                cursor: 'pointer',
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.5)',
                minWidth: 0,
              }}
            >
              <span
                className="vl-ad-break-verbose"
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  color:
                    pillar === 'bazaar_eat'
                      ? '#FDBA74'
                      : pillar === 'music_books'
                        ? '#E9D5FF'
                        : '#6EE7B7',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {badge}
              </span>

              {prod.videoUrl ? (
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: 98,
                    borderRadius: 11,
                    overflow: 'hidden',
                    background: '#050814',
                    border: '1px solid rgba(52, 211, 153, 0.4)',
                    flexShrink: 0,
                  }}
                >
                  <video
                    src={prod.videoUrl}
                    poster={prod.imageUrl || undefined}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    onCanPlay={(e) => {
                      e.currentTarget.muted = true;
                      e.currentTarget.play().catch(() => {});
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                  {prod.imageUrl && (
                    <img
                      className="vl-outro-img"
                      src={prod.imageUrl}
                      alt={prod.title}
                      style={{
                        position: 'absolute',
                        right: 5,
                        bottom: 5,
                        width: 34,
                        height: 34,
                        borderRadius: 7,
                        objectFit: 'contain',
                        background: '#FFFFFF',
                        padding: 2,
                        border: '1px solid rgba(52, 211, 153, 0.75)',
                      }}
                    />
                  )}
                </div>
              ) : (
                prod.imageUrl && (
                  <img
                    className="vl-outro-img"
                    src={prod.imageUrl}
                    alt={prod.title}
                    style={{
                      width: 82,
                      height: 82,
                      borderRadius: 12,
                      objectFit: pillar === 'bazaar_eat' ? 'cover' : 'contain',
                      background: pillar === 'bazaar' ? '#FFFFFF' : '#0F172A',
                      padding: pillar === 'bazaar' ? 4 : 0,
                      border: '1px solid rgba(148, 163, 184, 0.38)',
                      flexShrink: 0,
                    }}
                  />
                )
              )}

              <div
                className="vl-outro-title"
                style={{
                  width: '100%',
                  fontSize: 12,
                  fontWeight: 800,
                  color: '#F8FAFC',
                  lineHeight: 1.25,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {prod.title}
              </div>

              <div
                className="vl-outro-cta"
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 8,
                  background: ctaBg,
                  color: ctaTextCol,
                  fontSize: 11,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  boxSizing: 'border-box',
                }}
              >
                ⚡ <span className="vl-ad-break-verbose">{ctaVerb} · </span>
                {priceLabel} →
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
