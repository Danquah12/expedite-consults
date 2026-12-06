'use client';

import React, { useState } from 'react';

interface ImageCandidate {
  url: string;
  title: string;
  source: string;
  sourceLabel: string;
}

export function DescribeAndSellPanel({
  onNotify,
  onPublished,
}: {
  onNotify?: (msg: string) => void;
  onPublished?: (vlItem: any) => void;
}) {
  const [description, setDescription] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('tech');
  const [condition, setCondition] = useState('Like New');
  const [price, setPrice] = useState('49.99');
  const [quantity, setQuantity] = useState('1');
  const [selectedUrl, setSelectedUrl] = useState('');
  const [selectedSource, setSelectedSource] = useState('auto');
  const [candidates, setCandidates] = useState<ImageCandidate[]>([]);

  const [sellerName, setSellerName] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('bank_ach');
  const [payoutHandle, setPayoutHandle] = useState('');

  const [finding, setFinding] = useState(false);
  const [findStatus, setFindStatus] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [pubStatus, setPubStatus] = useState('');

  const numericPrice = Math.max(0, parseFloat(price || '0') || 0);
  const feeUsd = numericPrice * 0.13;
  const payoutUsd = numericPrice - feeUsd;

  const handleFindImages = async (generateAi: boolean) => {
    const cleanDesc = description.trim();
    const cleanTitle = title.trim();
    if (cleanDesc.length < 3 && cleanTitle.length < 3) {
      setFindStatus('Describe your product first so Bazaar can match a photo.');
      return;
    }
    setFinding(true);
    setFindStatus(
      generateAi
        ? '✨ Generating AI studio product photo & scanning catalog matches…'
        : '🔍 Searching Bazaar catalog & verified product photos…'
    );
    try {
      const res = await fetch('/api/v1/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bazaar_find_image',
          description: cleanDesc,
          title: cleanTitle,
          category,
          generateAi,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Could not match product images.');

      const sug = d.suggestions || {};
      if (!cleanTitle && sug.title) setTitle(String(sug.title));
      if (sug.category) setCategory(String(sug.category));
      if (sug.condition) setCondition(String(sug.condition));
      if (sug.suggestedPrice) setPrice(Number(sug.suggestedPrice).toFixed(2));

      const imgs: ImageCandidate[] = Array.isArray(d.images) ? d.images : [];
      setCandidates(imgs);
      if (imgs.length > 0) {
        setSelectedUrl(imgs[0].url);
        setSelectedSource(imgs[0].source || 'auto');
        setFindStatus(`✓ Found ${imgs.length} product photos and auto-filled your details!`);
      } else {
        setFindStatus('Auto-filled details. Try "Generate AI Studio Photo" or paste a custom photo URL.');
      }
    } catch (err: any) {
      setFindStatus(err?.message || 'Error finding images.');
    } finally {
      setFinding(false);
    }
  };

  const handlePublish = async () => {
    setPubStatus('');
    if (description.trim().length < 3 && title.trim().length < 3) {
      setPubStatus('Enter a product description or title.');
      return;
    }
    if (numericPrice < 1) {
      setPubStatus('Enter an asking price of at least $1.');
      return;
    }
    if (!sellerEmail.trim().includes('@')) {
      setPubStatus('Enter your email for order & prepaid shipping label alerts.');
      return;
    }

    setPublishing(true);
    setPubStatus('⏳ Publishing live to Bazaar Storefront & VibeLoop Market…');
    try {
      const res = await fetch('/api/v1/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bazaar_create_listing',
          title: title.trim(),
          description: description.trim() || title.trim(),
          category,
          condition,
          price: numericPrice,
          quantity: parseInt(quantity, 10) || 1,
          imageUrl: selectedUrl.trim(),
          imageSource: selectedSource,
          gallery: candidates.map((c) => c.url),
          sellerName: sellerName.trim(),
          sellerEmail: sellerEmail.trim(),
          payoutMethod,
          payoutHandle: (payoutHandle || sellerEmail).trim(),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok || !d?.listing) {
        throw new Error(d?.error || 'Could not publish listing.');
      }
      if (onPublished && d.vlItem) onPublished(d.vlItem);
      if (onNotify) onNotify(`✅ "${d.listing.title}" is now live on Bazaar & VibeLoop!`);
      setPubStatus(`✓ Published "${d.listing.title}" (${d.listing.price}) — live on Bazaar & VibeLoop! Your 87% payout: $${payoutUsd.toFixed(2)}`);
      setDescription('');
      setTitle('');
      setCandidates([]);
      setSelectedUrl('');
    } catch (err: any) {
      setPubStatus(err?.message || 'Publish failed. Please retry.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        style={{
          padding: '22px 24px',
          borderRadius: 18,
          background: 'linear-gradient(125deg, #064E3B 0%, #0F172A 62%, #1E293B 100%)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              background: 'rgba(16, 185, 129, 0.2)',
              color: '#6EE7B7',
              fontSize: 10.5,
              fontWeight: 800,
              padding: '3px 9px',
              borderRadius: 999,
              marginBottom: 6,
            }}
          >
            BAZAAR CONSIGNMENT · AUTO PHOTO &amp; PAYOUT
          </span>
          <h3 style={{ margin: 0, fontSize: 21, fontWeight: 900, color: '#FFFFFF' }}>
            Describe Your Item — Bazaar Finds the Image &amp; Sells It For You
          </h3>
          <p style={{ margin: '5px 0 0', fontSize: 13, color: '#CBD5E1' }}>
            Describe anything you want to sell. Bazaar matches the photo, publishes on both VibeLoop Market &amp; Bazaar Storefront, handles Stripe Checkout, and pays out 87%.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(290px, 1fr)', gap: 18, alignItems: 'start' }}>
        <div
          style={{
            background: '#181D2D',
            borderRadius: 16,
            border: '1px solid #2A3147',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 13,
          }}
        >
          <label style={{ fontSize: 11.5, fontWeight: 800, color: '#E2E8F0' }}>
            1 · DESCRIBE YOUR PRODUCT IN PLAIN ENGLISH
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Barely used matte black wireless noise-canceling headphones with hard travel case and USB-C cable"
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 11,
              border: '1px solid #334155',
              background: '#0F172A',
              color: '#F8FAFC',
              fontSize: 13,
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={finding}
              onClick={() => handleFindImages(false)}
              style={{
                padding: '10px 16px',
                borderRadius: 10,
                border: 'none',
                background: '#10B981',
                color: '#042F2E',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: finding ? 'wait' : 'pointer',
              }}
            >
              🔍 Find Product Image &amp; Auto-Fill
            </button>
            <button
              type="button"
              disabled={finding}
              onClick={() => handleFindImages(true)}
              style={{
                padding: '10px 15px',
                borderRadius: 10,
                border: '1px solid #475569',
                background: '#1E293B',
                color: '#F8FAFC',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: finding ? 'wait' : 'pointer',
              }}
            >
              ✨ Generate AI Studio Photo
            </button>
          </div>

          {findStatus && (
            <div style={{ fontSize: 12.5, fontWeight: 700, color: findStatus.startsWith('✓') ? '#6EE7B7' : '#FDBA74' }}>
              {findStatus}
            </div>
          )}

          {candidates.length > 0 && (
            <div style={{ background: '#111522', borderRadius: 12, padding: 12, border: '1px solid #262E45' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#CBD5E1', marginBottom: 8 }}>
                PICK MATCHED PHOTO
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 9 }}>
                {candidates.map((im) => {
                  const active = selectedUrl === im.url;
                  return (
                    <div
                      key={im.url}
                      onClick={() => {
                        setSelectedUrl(im.url);
                        setSelectedSource(im.source || 'auto');
                      }}
                      style={{
                        position: 'relative',
                        borderRadius: 10,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        border: active ? '2.5px solid #10B981' : '1px solid #334155',
                        background: '#0F172A',
                      }}
                    >
                      <img src={im.url} alt={im.title} style={{ width: '100%', height: 92, objectFit: 'cover', display: 'block' }} />
                      <div style={{ fontSize: 10, color: '#CBD5E1', padding: '5px 7px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {im.sourceLabel || 'Match'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>LISTING TITLE</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Auto-filled from description…" style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>DEPARTMENT</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }}>
                <option value="tech">TechVault</option>
                <option value="threads">Threads &amp; Fits</option>
                <option value="home">HomeBase</option>
                <option value="beauty">Glow Up</option>
                <option value="garage">The Garage</option>
                <option value="arena">The Arena</option>
                <option value="vault">The Vault</option>
                <option value="books">Books &amp; Media</option>
                <option value="vitalroot">VitalRoot</option>
                <option value="pantry">Global Roots</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>CONDITION</label>
              <select value={condition} onChange={(e) => setCondition(e.target.value)} style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }}>
                <option value="Like New">Like New</option>
                <option value="New">New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>ASKING PRICE ($)</label>
              <input type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>QUANTITY</label>
              <input type="number" min="1" max="500" value={quantity} onChange={(e) => setQuantity(e.target.value)} style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>IMAGE URL (AUTO-SELECTED OR CUSTOM)</label>
              <input value={selectedUrl} onChange={(e) => setSelectedUrl(e.target.value)} placeholder="https://..." style={{ width: '100%', marginTop: 4, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5, boxSizing: 'border-box' }} />
            </div>
          </div>
        </div>

        {/* Right Column: Live Preview & Seller Payout */}
        <div
          style={{
            background: '#181D2D',
            borderRadius: 16,
            border: '1px solid #2A3147',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 13,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#6EE7B7' }}>2 · SELLER PAYOUT &amp; PUBLISH</div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#111522', padding: 12, borderRadius: 12, border: '1px solid #262E45' }}>
            {selectedUrl ? (
              <img src={selectedUrl} alt="" style={{ width: 68, height: 68, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
            ) : (
              <div style={{ width: 68, height: 68, borderRadius: 10, background: '#1E293B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>📦</div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#F8FAFC' }}>{title.trim() || 'Your Listed Product'}</div>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#34D399', marginTop: 2 }}>${numericPrice.toFixed(2)}</div>
              <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{category.toUpperCase()} · {condition}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, background: '#111522', padding: 12, borderRadius: 12, textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#F8FAFC' }}>${numericPrice.toFixed(2)}</div>
              <div style={{ fontSize: 10.5, color: '#94A3B8' }}>Buyer Pays</div>
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#FDBA74' }}>${feeUsd.toFixed(2)}</div>
              <div style={{ fontSize: 10.5, color: '#94A3B8' }}>13% Fee</div>
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#34D399' }}>${payoutUsd.toFixed(2)}</div>
              <div style={{ fontSize: 10.5, color: '#34D399', fontWeight: 800 }}>Your 87%</div>
            </div>
          </div>

          <input value={sellerName} onChange={(e) => setSellerName(e.target.value)} placeholder="Your Name or Display Shop" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }} />
          <input type="email" value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} placeholder="Seller Email (for order & shipping alerts)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }} />
          <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }}>
            <option value="bank_ach">Bank Direct Deposit (ACH)</option>
            <option value="paypal">PayPal Instant Payout</option>
            <option value="zelle">Zelle Transfer</option>
            <option value="bazaar_credit">Bazaar Store Credit</option>
          </select>
          <input value={payoutHandle} onChange={(e) => setPayoutHandle(e.target.value)} placeholder="Payout handle / email / tag (optional)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 13 }} />

          {pubStatus && (
            <div style={{ fontSize: 12.5, fontWeight: 700, color: pubStatus.startsWith('✓') ? '#6EE7B7' : pubStatus.startsWith('⏳') ? '#5EEAD4' : '#FCA5A5' }}>
              {pubStatus}
            </div>
          )}

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            style={{
              padding: '12px 16px',
              borderRadius: 11,
              border: 'none',
              background: '#10B981',
              color: '#042F2E',
              fontSize: 13.5,
              fontWeight: 900,
              cursor: publishing ? 'wait' : 'pointer',
            }}
          >
            {publishing ? 'Publishing…' : '🚀 Publish to Bazaar & VibeLoop'}
          </button>
        </div>
      </div>
    </div>
  );
}
