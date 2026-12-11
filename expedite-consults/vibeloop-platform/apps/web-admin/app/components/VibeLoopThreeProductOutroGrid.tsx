'use client';

import React from 'react';

export function VibeLoopThreeProductOutroGrid({
  podItems,
  fallbackProduct,
  onSelectProduct,
}: {
  podItems: any[];
  fallbackProduct?: any | null;
  onSelectProduct: (prod: any) => void;
}) {
  const products = React.useMemo(() => {
    const out: any[] = [];
    const seen = new Set<string>();
    for (const item of Array.isArray(podItems) ? podItems : []) {
      const lp = item?.linkedProduct || item;
      const key = String(lp?.id || item?.id || '');
      if (lp?.title && key && !seen.has(key)) {
        seen.add(key);
        out.push({
          ...lp,
          imageUrl: lp.imageUrl || item?.coverUrl || '',
          videoUrl: item?.videoUrl || lp?.videoUrl || '',
        });
      }
      if (out.length >= 3) break;
    }
    if (out.length === 0 && fallbackProduct?.title) {
      out.push(fallbackProduct);
    }
    return out;
  }, [podItems, fallbackProduct]);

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
        🛍️ {products.length === 1 ? 'FEATURED DEAL' : `FEATURED ${products.length} DEALS`}
        <span className="vl-ad-break-verbose"> · AVAILABLE ON VIBELOOP &amp; SPHERA BAZAAR</span>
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
        {products.map((prod, idx) => (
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
              border:
                idx === 0
                  ? '1.5px solid rgba(52, 211, 153, 0.65)'
                  : '1px solid rgba(148, 163, 184, 0.25)',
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
            {prod.videoUrl ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 104,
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
                    width: 78,
                    height: 78,
                    borderRadius: 12,
                    objectFit: 'contain',
                    background: '#FFFFFF',
                    padding: 4,
                    border: '1px solid rgba(52, 211, 153, 0.4)',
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
                background: 'linear-gradient(135deg, #10B981, #059669)',
                color: '#03251E',
                fontSize: 11,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                boxSizing: 'border-box',
              }}
            >
              ⚡ <span className="vl-ad-break-verbose">Shop · </span>${Number(prod.priceUsd || 29.99).toFixed(2)} →
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
