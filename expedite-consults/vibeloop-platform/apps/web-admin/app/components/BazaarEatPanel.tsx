'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface EatDish {
  id: string;
  item: string;
  price: string;
  numPrice: number;
  img: string;
  desc: string;
}

export interface EatKitchen {
  id: string;
  name: string;
  address: string;
  zip: string[];
  cuisine: string;
  type: string;
  rating: number;
  time: string;
  min: string;
  phone: string;
  orderUrl: string;
  img: string;
  verified: boolean;
  zipMatch?: boolean;
  menu: EatDish[];
}

export function BazaarEatPanel({
  onNotify,
  onOrderCreated,
}: {
  onNotify?: (msg: string) => void;
  onOrderCreated?: () => void;
}) {
  const [kitchens, setKitchens] = useState<EatKitchen[]>([]);
  const [totalDishes, setTotalDishes] = useState(0);
  const [zipMatchedCount, setZipMatchedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [zipCode, setZipCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cuisine, setCuisine] = useState<'all' | 'african' | 'caribbean' | 'ethiopian' | 'halal'>('all');

  const [activeKitchenId, setActiveKitchenId] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, { dish: EatDish; qty: number }>>({});

  const [deliveryEmail, setDeliveryEmail] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryAddr, setDeliveryAddr] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState('');

  const [showAddKitchen, setShowAddKitchen] = useState(false);
  const [akName, setAkName] = useState('');
  const [akAddress, setAkAddress] = useState('');
  const [akZips, setAkZips] = useState('');
  const [akCuisine, setAkCuisine] = useState('West African Kitchen');
  const [akType, setAkType] = useState<'african' | 'caribbean' | 'ethiopian'>('african');
  const [akPhone, setAkPhone] = useState('');
  const [akEmail, setAkEmail] = useState('');
  const [akDish1, setAkDish1] = useState('');
  const [akPrice1, setAkPrice1] = useState('16');
  const [akDish2, setAkDish2] = useState('');
  const [akPrice2, setAkPrice2] = useState('18');
  const [akBusy, setAkBusy] = useState(false);
  const [akStatus, setAkStatus] = useState('');

  const fetchKitchens = useCallback(
    async (opts?: { zip?: string; q?: string; cuis?: string }) => {
      setLoading(true);
      setErrorMsg('');
      const qs = new URLSearchParams({ view: 'eats' });
      const z = (opts?.zip ?? zipCode).replace(/\D+/g, '').slice(0, 5);
      const qVal = (opts?.q ?? searchQuery).trim();
      const cVal = opts?.cuis ?? cuisine;
      if (z) qs.set('zip', z);
      if (qVal) qs.set('q', qVal);
      if (cVal && cVal !== 'all') qs.set('cuisine', cVal);

      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || 'Could not load Bazaar Eat partner kitchens.');
        }
        const list: EatKitchen[] = Array.isArray(data.kitchens) ? data.kitchens : [];
        setKitchens(list);
        setTotalDishes(Number(data.total_dishes || 0));
        setZipMatchedCount(Number(data.zip_matched_count || 0));
        if (list.length > 0 && (!activeKitchenId || !list.some((k) => k.id === activeKitchenId))) {
          setActiveKitchenId(list[0].id);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to connect to Bazaar Eat right now.');
      } finally {
        setLoading(false);
      }
    },
    [zipCode, searchQuery, cuisine, activeKitchenId]
  );

  useEffect(() => {
    fetchKitchens();
  }, [cuisine]);

  const activeKitchen = useMemo(
    () => kitchens.find((k) => k.id === activeKitchenId) || kitchens[0] || null,
    [kitchens, activeKitchenId]
  );

  const selectKitchen = (k: EatKitchen) => {
    if (activeKitchenId && activeKitchenId !== k.id && Object.keys(cart).length > 0) {
      setCart({});
    }
    setActiveKitchenId(k.id);
    setCheckoutErr('');
  };

  const updateCartQty = (dish: EatDish, delta: number) => {
    setCart((prev) => {
      const cur = prev[dish.id]?.qty || 0;
      const nextQty = Math.max(0, cur + delta);
      const copy = { ...prev };
      if (nextQty <= 0) {
        delete copy[dish.id];
      } else {
        copy[dish.id] = { dish, qty: nextQty };
      }
      return copy;
    });
  };

  const cartLines = useMemo(() => Object.values(cart).filter((c) => c.qty > 0), [cart]);
  const cartItemCount = useMemo(() => cartLines.reduce((s, c) => s + c.qty, 0), [cartLines]);
  const subtotal = useMemo(
    () => cartLines.reduce((s, c) => s + c.qty * (Number(c.dish.numPrice) || 0), 0),
    [cartLines]
  );
  const deliveryFee = subtotal > 0 ? (subtotal >= 35 ? 0 : 4.99) : 0;
  const grandTotal = subtotal + deliveryFee;

  const handleStripeCheckout = async () => {
    if (!activeKitchen || !cartLines.length) return;
    setCheckoutErr('');
    const em = deliveryEmail.trim();
    const addr = deliveryAddr.trim();
    const ph = deliveryPhone.trim();

    if (!em || !em.includes('@')) {
      setCheckoutErr('Enter a valid email address for your Stripe receipt.');
      return;
    }
    if (!addr) {
      setCheckoutErr('Enter a delivery street address.');
      return;
    }
    if (!ph) {
      setCheckoutErr('Enter a contact phone number for driver handoff.');
      return;
    }

    setCheckoutBusy(true);
    try {
      const res = await fetch('/api/v1/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'eats_checkout',
          kitchenName: activeKitchen.name,
          customerEmail: em,
          shippingAddress: addr,
          customerPhone: ph,
          items: cartLines.map((c) => ({
            id: c.dish.id,
            item: c.dish.item,
            qty: c.qty,
            numPrice: c.dish.numPrice,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Could not start Stripe checkout.');
      }
      if (onOrderCreated) onOrderCreated();
      if (onNotify) onNotify(`Redirecting to Stripe Checkout for ${activeKitchen.name}…`);
      window.location.href = data.url;
    } catch (err: any) {
      setCheckoutErr(err?.message || 'Checkout failed. Please try again.');
    } finally {
      setCheckoutBusy(false);
    }
  };

  const cleanZip = zipCode.replace(/\D+/g, '').slice(0, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Banner */}
      <div
        data-vl-bazaar-eat-banner="true"
        style={{
          padding: '22px 24px',
          borderRadius: 18,
          background: 'linear-gradient(125deg, #1E1B18 0%, #2B2118 55%, #16241F 100%)',
          border: '1px solid rgba(249, 115, 22, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span
              style={{
                background: 'rgba(249, 115, 22, 0.2)',
                border: '1px solid rgba(249, 115, 22, 0.45)',
                color: '#FDBA74',
                fontSize: 10.5,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 999,
                letterSpacing: 0.5,
              }}
            >
              BAZAAR EAT · LIVE LOCAL DELIVERY
            </span>
            <span
              style={{
                background: 'rgba(16, 185, 129, 0.16)',
                color: '#6EE7B7',
                fontSize: 10.5,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 999,
              }}
            >
              FREE DELIVERY OVER $35
            </span>
          </div>
          <h3 style={{ margin: 0, fontSize: 21, fontWeight: 900, color: '#FFFFFF' }}>
            Partner Kitchens &amp; Authentic Meals on VibeLoop
          </h3>
          <p style={{ margin: '5px 0 0', fontSize: 13, color: '#CBD5E1' }}>
            {kitchens.length} verified kitchens · {totalDishes} freshly prepared dishes · Order in 30–45 minutes with Stripe Checkout.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setShowAddKitchen((v) => !v);
              setAkStatus('');
            }}
            style={{
              padding: '10px 15px',
              borderRadius: 11,
              border: '1px solid rgba(16, 185, 129, 0.45)',
              background: showAddKitchen ? '#10B981' : 'rgba(16, 185, 129, 0.16)',
              color: showAddKitchen ? '#042F2E' : '#6EE7B7',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {showAddKitchen ? '✕ Close Form' : '+ Add Your Kitchen'}
          </button>
          <a
            href="https://bazaar-standalone.vercel.app/?view=eats"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '10px 16px',
              borderRadius: 11,
              background: '#F97316',
              color: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 800,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Open Full Bazaar Eat ↗
          </a>
        </div>
      </div>

      {showAddKitchen && (
        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: '#181D2D',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, color: '#FFFFFF' }}>
            Onboard a Partner Kitchen to Bazaar Eat &amp; VibeLoop
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <input value={akName} onChange={(e) => setAkName(e.target.value)} placeholder="Kitchen Name (e.g. Accra Spice)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <input value={akAddress} onChange={(e) => setAkAddress(e.target.value)} placeholder="Street Address, City, State ZIP" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <input value={akZips} onChange={(e) => setAkZips(e.target.value)} placeholder="Delivery ZIPs (e.g. 20910, 20902)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <input value={akCuisine} onChange={(e) => setAkCuisine(e.target.value)} placeholder="Cuisine (e.g. West African)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <select value={akType} onChange={(e) => setAkType(e.target.value as any)} style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}>
              <option value="african">African</option>
              <option value="caribbean">Caribbean</option>
              <option value="ethiopian">Ethiopian</option>
            </select>
            <input value={akPhone} onChange={(e) => setAkPhone(e.target.value)} placeholder="Phone (e.g. 301-555-0199)" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <input type="email" value={akEmail} onChange={(e) => setAkEmail(e.target.value)} placeholder="Contact Email for Order Alerts" style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={akDish1} onChange={(e) => setAkDish1(e.target.value)} placeholder="Signature Dish #1" style={{ flex: 1, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
              <input type="number" value={akPrice1} onChange={(e) => setAkPrice1(e.target.value)} placeholder="$" style={{ width: 68, padding: '9px 9px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={akDish2} onChange={(e) => setAkDish2(e.target.value)} placeholder="Dish #2 (optional)" style={{ flex: 1, padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
              <input type="number" value={akPrice2} onChange={(e) => setAkPrice2(e.target.value)} placeholder="$" style={{ width: 68, padding: '9px 9px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }} />
            </div>
          </div>
          {akStatus && <div style={{ fontSize: 12.5, color: akStatus.startsWith('✓') ? '#6EE7B7' : '#FCA5A5', fontWeight: 700 }}>{akStatus}</div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              disabled={akBusy}
              onClick={async () => {
                setAkStatus('');
                const menu = [
                  akDish1.trim() ? { item: akDish1.trim(), numPrice: Number(akPrice1) || 16 } : null,
                  akDish2.trim() ? { item: akDish2.trim(), numPrice: Number(akPrice2) || 18 } : null,
                ].filter(Boolean);
                if (!akName.trim() || !akAddress.trim() || !akEmail.includes('@') || !menu.length) {
                  setAkStatus('Enter kitchen name, address, contact email, and at least 1 dish.');
                  return;
                }
                setAkBusy(true);
                try {
                  const res = await fetch('/api/v1/market', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'eats_submit_kitchen',
                      name: akName.trim(),
                      address: akAddress.trim(),
                      zip: akZips.trim(),
                      cuisine: akCuisine.trim(),
                      type: akType,
                      phone: akPhone.trim(),
                      contactEmail: akEmail.trim(),
                      menu,
                    }),
                  });
                  const d = await res.json().catch(() => ({}));
                  if (!res.ok || !d?.ok || !d?.kitchen) throw new Error(d?.error || 'Could not add kitchen.');
                  setAkStatus(`✓ ${d.kitchen.name} published live to Bazaar Eat & VibeLoop!`);
                  if (onNotify) onNotify(`Added ${d.kitchen.name} to Bazaar Eat!`);
                  await fetchKitchens();
                  setActiveKitchenId(d.kitchen.id);
                  setTimeout(() => setShowAddKitchen(false), 1200);
                } catch (err: any) {
                  setAkStatus(err?.message || 'Error publishing kitchen.');
                } finally {
                  setAkBusy(false);
                }
              }}
              style={{
                padding: '9px 16px',
                borderRadius: 9,
                border: 'none',
                background: '#10B981',
                color: '#042F2E',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: akBusy ? 'wait' : 'pointer',
              }}
            >
              {akBusy ? 'Publishing…' : 'Publish Kitchen Live →'}
            </button>
          </div>
        </div>
      )}

      {/* Filters & ZIP Finder */}
      <div
        style={{
          padding: 16,
          borderRadius: 16,
          background: '#181D2D',
          border: '1px solid #2A3147',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            value={zipCode}
            maxLength={5}
            onChange={(e) => setZipCode(e.target.value.replace(/\D+/g, '').slice(0, 5))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchKitchens({ zip: zipCode });
            }}
            placeholder="Delivery ZIP (e.g. 20910)"
            style={{
              width: 190,
              padding: '10px 13px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#0F172A',
              color: '#F8FAFC',
              fontSize: 13,
              outline: 'none',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchKitchens({ q: searchQuery });
            }}
            placeholder="Search dish, kitchen, or city (Jollof, Egusi, Suya, Atlanta, DC…)"
            style={{
              flex: 1,
              minWidth: 220,
              padding: '10px 13px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#0F172A',
              color: '#F8FAFC',
              fontSize: 13,
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={() => fetchKitchens({ zip: zipCode, q: searchQuery })}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#10B981',
              color: '#042F2E',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Find Kitchens
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'all', label: 'All Cuisines' },
                { id: 'african', label: 'West & East African' },
                { id: 'caribbean', label: 'Caribbean & Haitian' },
                { id: 'ethiopian', label: 'Ethiopian' },
                { id: 'halal', label: 'Halal Kitchens' },
              ] as const
            ).map((c) => {
              const active = cuisine === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCuisine(c.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: active ? '1px solid #F97316' : '1px solid #334155',
                    background: active ? 'rgba(249, 115, 22, 0.18)' : '#0F172A',
                    color: active ? '#FDBA74' : '#CBD5E1',
                    fontSize: 12,
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: cleanZip.length === 5 && zipMatchedCount === 0 ? '#FBBF24' : '#34D399' }}>
            {cleanZip.length === 5
              ? zipMatchedCount > 0
                ? `✓ ${zipMatchedCount} local courier kitchen${zipMatchedCount === 1 ? '' : 's'} matched in ZIP ${cleanZip}`
                : `No direct courier zone in ${cleanZip} — showing all ${kitchens.length} partner kitchens`
              : `Showing ${kitchens.length} partner kitchens`}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#FCA5A5', fontSize: 13 }}>
          {errorMsg}
        </div>
      )}

      {/* Main Split: Kitchen Cards + Active Menu & Order Checkout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 1fr)', gap: 18, alignItems: 'start' }}>
        {/* Left: Kitchen Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
          {loading ? (
            <div style={{ gridColumn: '1 / -1', padding: 32, textAlign: 'center', color: '#94A3B8', fontSize: 13.5, background: '#181D2D', borderRadius: 16 }}>
              Loading Bazaar Eat kitchens &amp; menus…
            </div>
          ) : kitchens.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', padding: 32, textAlign: 'center', color: '#94A3B8', fontSize: 13.5, background: '#181D2D', borderRadius: 16 }}>
              No partner kitchens matched your search. Clear your search filter to view all kitchens.
            </div>
          ) : (
            kitchens.map((k) => {
              const isSelected = activeKitchen?.id === k.id;
              const heroDishImg = k.menu?.[0]?.img || '';
              return (
                <div
                  key={k.id}
                  onClick={() => selectKitchen(k)}
                  style={{
                    background: '#181D2D',
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: isSelected ? '2px solid #F97316' : '1px solid #2A3147',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.16s ease, border-color 0.16s ease',
                  }}
                >
                  <div style={{ position: 'relative', height: 136, background: '#0F172A' }}>
                    {heroDishImg ? (
                      <img
                        src={heroDishImg}
                        alt={k.name}
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (!el.dataset.vlFallback) {
                            el.dataset.vlFallback = '1';
                            el.src = 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80';
                          }
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>{k.img}</div>
                    )}
                    <div style={{ position: 'absolute', top: 9, left: 9, background: 'rgba(15, 23, 42, 0.84)', color: '#FDE68A', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 999 }}>
                      ★ {k.rating.toFixed(1)} · {k.time}
                    </div>
                    {cleanZip.length === 5 && k.zipMatch && (
                      <div style={{ position: 'absolute', top: 9, right: 9, background: '#10B981', color: '#042F2E', fontSize: 10, fontWeight: 900, padding: '3px 8px', borderRadius: 999 }}>
                        IN ZIP {cleanZip}
                      </div>
                    )}
                  </div>

                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.25 }}>{k.name}</div>
                    <div style={{ fontSize: 11.5, color: '#FDBA74', fontWeight: 700 }}>{k.cuisine}</div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.35 }}>{k.address}</div>
                    <div style={{ fontSize: 11.5, color: '#CBD5E1', marginTop: 2 }}>
                      {k.menu.length} dishes · Top: {k.menu.slice(0, 2).map((m) => m.item).join(', ')}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectKitchen(k);
                      }}
                      style={{
                        marginTop: 'auto',
                        padding: '8px 12px',
                        borderRadius: 9,
                        border: 'none',
                        background: isSelected ? '#F97316' : '#0F172A',
                        color: isSelected ? '#FFFFFF' : '#E2E8F0',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {isSelected ? '✓ Viewing Menu' : 'Order Menu →'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Active Kitchen Menu & Live Cart */}
        <div
          style={{
            background: '#181D2D',
            borderRadius: 16,
            border: '1px solid #2A3147',
            padding: 18,
            position: 'sticky',
            top: 84,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {!activeKitchen ? (
            <div style={{ fontSize: 13, color: '#94A3B8' }}>Select any partner kitchen to view dishes and place an order.</div>
          ) : (
            <>
              <div style={{ borderBottom: '1px solid #2A3147', paddingBottom: 12 }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: '#34D399', letterSpacing: 0.5 }}>ACTIVE KITCHEN MENU</div>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#FFFFFF', marginTop: 3 }}>{activeKitchen.name}</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  {activeKitchen.cuisine} · {activeKitchen.time} · Min {activeKitchen.min}
                </div>
              </div>

              <div style={{ maxHeight: 310, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 2 }}>
                {activeKitchen.menu.map((dish) => {
                  const qty = cart[dish.id]?.qty || 0;
                  return (
                    <div
                      key={dish.id}
                      style={{
                        display: 'flex',
                        gap: 10,
                        alignItems: 'center',
                        background: '#111522',
                        border: '1px solid #262E45',
                        borderRadius: 12,
                        padding: 10,
                      }}
                    >
                      {dish.img ? (
                        <img
                          src={dish.img}
                          alt={dish.item}
                          onError={(e) => {
                            const el = e.currentTarget;
                            if (!el.dataset.vlFallback) {
                              el.dataset.vlFallback = '1';
                              el.src = 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80';
                            }
                          }}
                          style={{ width: 54, height: 54, borderRadius: 9, objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : null}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#F8FAFC' }}>{dish.item}</div>
                        <div style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.3, marginTop: 2 }}>{dish.desc}</div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#34D399', marginTop: 4 }}>{dish.price}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {qty > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateCartQty(dish, -1)}
                              style={{ width: 26, height: 26, borderRadius: 7, border: '1px solid #334155', background: '#181D2D', color: '#F8FAFC', fontWeight: 800, cursor: 'pointer' }}
                            >
                              −
                            </button>
                            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#FFFFFF', minWidth: 16, textAlign: 'center' }}>{qty}</span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => updateCartQty(dish, 1)}
                          style={{
                            padding: qty > 0 ? '4px 9px' : '6px 11px',
                            borderRadius: 7,
                            border: 'none',
                            background: '#F97316',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {qty > 0 ? '+' : '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cart & Checkout Summary */}
              <div style={{ borderTop: '1px solid #2A3147', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#CBD5E1' }}>
                  <span>Food Subtotal ({cartItemCount} item{cartItemCount === 1 ? '' : 's'})</span>
                  <strong>${subtotal.toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#CBD5E1' }}>
                  <span>Local Kitchen Delivery {subtotal >= 35 ? '(Free $35+)' : ''}</span>
                  <strong style={{ color: subtotal >= 35 ? '#34D399' : '#CBD5E1' }}>
                    {subtotal === 0 ? '$0.00' : deliveryFee === 0 ? 'FREE' : `$${deliveryFee.toFixed(2)}`}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                  <span>Total</span>
                  <span>${grandTotal.toFixed(2)}</span>
                </div>

                {cartItemCount > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                    <input
                      type="email"
                      value={deliveryEmail}
                      onChange={(e) => setDeliveryEmail(e.target.value)}
                      placeholder="Receipt email (e.g. diner@example.com)"
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}
                    />
                    <input
                      type="text"
                      value={deliveryAddr}
                      onChange={(e) => setDeliveryAddr(e.target.value)}
                      placeholder="Delivery address (Street, City, State ZIP)"
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}
                    />
                    <input
                      type="tel"
                      value={deliveryPhone}
                      onChange={(e) => setDeliveryPhone(e.target.value)}
                      placeholder="Contact phone for driver"
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}
                    />

                    {checkoutErr && (
                      <div style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 700 }}>{checkoutErr}</div>
                    )}

                    <button
                      type="button"
                      disabled={checkoutBusy}
                      onClick={handleStripeCheckout}
                      style={{
                        padding: '11px 16px',
                        borderRadius: 10,
                        border: 'none',
                        background: '#10B981',
                        color: '#042F2E',
                        fontSize: 13.5,
                        fontWeight: 900,
                        cursor: checkoutBusy ? 'wait' : 'pointer',
                      }}
                    >
                      {checkoutBusy ? 'Redirecting to Stripe…' : `💳 Pay $${grandTotal.toFixed(2)} with Stripe →`}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
