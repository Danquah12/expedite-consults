'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface VoiceNavStep {
  index: number;
  icon: string;
  instruction: string;
  spoken: string;
  road: string;
  distanceMi: number;
  distanceText: string;
  durationMin: number;
  lat: number | null;
  lng: number | null;
}

interface AddressSuggestion {
  label: string;
  primary: string;
  secondary: string;
  lat: number;
  lng: number;
  city: string;
  state: string;
  zip: string;
}

interface DeliveryBooking {
  bookingCode: string;
  orderNumber?: string;
  storeName: string;
  pickupAddress: string;
  pickupPhone?: string;
  items: string;
  customerName: string;
  customerPhone?: string;
  deliveryAddress: string;
  deliveryFee: number;
  status: string;
  paymentStatus: string;
  payoutAuthorized?: boolean;
  driverName?: string;
  driverPhone?: string;
  driverVehicle?: string;
  driverAvatar?: string;
  driverLat?: number | null;
  driverLng?: number | null;
  driverLocationLabel?: string;
  driverUpdatedAt?: string | null;
  etaMinutes?: number | null;
}

interface DeliveryMessage {
  id: string;
  bookingCode: string;
  senderRole: 'customer' | 'driver' | 'system' | string;
  senderName: string;
  body: string;
  createdAt?: string | null;
}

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
  lat?: number;
  lng?: number;
  cuisine: string;
  type: string;
  venueType?: 'restaurant' | 'bar' | 'market' | string;
  isPartner?: boolean;
  distanceMi?: number | null;
  source?: string;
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

interface ZipMeta {
  zip: string;
  city: string;
  state: string;
  lat?: number;
  lng?: number;
}

interface VenueCounts {
  all: number;
  partner: number;
  restaurant: number;
  bar: number;
  market: number;
}

export function BazaarEatPanel({
  onNotify,
  onOrderCreated,
  countryCode = 'US',
  countryName = 'United States',
  formatPrice,
  quickCities,
  useMiles = true,
}: {
  onNotify?: (msg: string) => void;
  onOrderCreated?: () => void;
  countryCode?: string;
  countryName?: string;
  formatPrice?: (usd: number) => string;
  quickCities?: Array<{ q: string; label: string }>;
  useMiles?: boolean;
}) {
  const formatMoney = useCallback(
    (usd: number) => (formatPrice ? formatPrice(usd) : `$${Number(usd).toFixed(2)}`),
    [formatPrice]
  );
  const fmtDist = useCallback(
    (miles: number) => (useMiles !== false ? `${Number(miles).toFixed(1)} mi` : `${(Number(miles) * 1.609344).toFixed(1)} km`),
    [useMiles]
  );
  const [kitchens, setKitchens] = useState<EatKitchen[]>([]);
  const [totalDishes, setTotalDishes] = useState(0);
  const [zipMatchedCount, setZipMatchedCount] = useState(0);
  const [zipMeta, setZipMeta] = useState<ZipMeta | null>(null);
  const [counts, setCounts] = useState<VenueCounts | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
    city?: string;
    state?: string;
    zip?: string;
    label?: string;
    source: 'gps' | 'ip' | 'auto_geo' | 'custom';
  } | null>(null);
  const [customLocInput, setCustomLocInput] = useState('');
  const [customLocLabel, setCustomLocLabel] = useState('');
  const [locBusy, setLocBusy] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [mapMode, setMapMode] = useState<'area' | 'venue' | 'route'>('area');
  const [travelMode, setTravelMode] = useState<'driving' | 'walking' | 'bicycling' | 'transit'>('driving');
  const [mapLayer, setMapLayer] = useState<'m' | 'k'>('m');
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mapTheme, setMapTheme] = useState<'warm' | 'night' | 'classic'>('warm');
  const [loading, setLoading] = useState(true);

  const [vnavOpen, setVnavOpen] = useState(false);
  const [vnavDest, setVnavDest] = useState<{ name: string; address: string; lat?: number; lng?: number } | null>(null);
  const [vnavMode, setVnavMode] = useState<'driving' | 'walking' | 'bicycling'>('driving');
  const [vnavSteps, setVnavSteps] = useState<VoiceNavStep[]>([]);
  const [vnavStepIdx, setVnavStepIdx] = useState(0);
  const [vnavMuted, setVnavMuted] = useState(false);
  const [vnavStatus, setVnavStatus] = useState('📡 Live GPS Guidance');
  const [vnavSummary, setVnavSummary] = useState('Calculating route…');
  const [vnavRemainText, setVnavRemainText] = useState('');
  const [vnavLiveHint, setVnavLiveHint] = useState('📡 Live GPS Tracking · Speaks turns only as you move toward them');
  const [vnavLoading, setVnavLoading] = useState(false);
  const [vnavErr, setVnavErr] = useState('');
  const [vnavGpsFollow, setVnavGpsFollow] = useState(false);

  const vnavReqIdRef = useRef(0);
  const vnavWatchIdRef = useRef<number | null>(null);
  const vnavWakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const vnavUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const vnavSpokenStagesRef = useRef<Record<string, boolean>>({});
  const vnavMinDistRef = useRef<Record<number, number>>({});
  const vnavOffRouteCountRef = useRef(0);
  const vnavLastRerouteRef = useRef(0);
  const vnavStateRef = useRef({
    open: false,
    muted: false,
    mode: 'driving' as 'driving' | 'walking' | 'bicycling',
    dest: null as { name: string; address: string; lat?: number; lng?: number } | null,
    steps: [] as VoiceNavStep[],
    stepIdx: 0,
  });
  vnavStateRef.current = {
    open: vnavOpen,
    muted: vnavMuted,
    mode: vnavMode,
    dest: vnavDest,
    steps: vnavSteps,
    stepIdx: vnavStepIdx,
  };

  useEffect(() => {
    return () => {
      if (vnavWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        try { navigator.geolocation.clearWatch(vnavWatchIdRef.current); } catch (_) {}
      }
      if (vnavWakeLockRef.current) {
        try { vnavWakeLockRef.current.release(); } catch (_) {}
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    };
  }, []);
  const [errorMsg, setErrorMsg] = useState('');

  const [zipCode, setZipCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [venue, setVenue] = useState<'all' | 'restaurant' | 'bar' | 'market' | 'partner'>('all');
  const [cuisine, setCuisine] = useState<'all' | 'african' | 'caribbean' | 'ethiopian' | 'halal'>('all');

  const [activeKitchenId, setActiveKitchenId] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, { dish: EatDish; qty: number }>>({});

  const [deliveryEmail, setDeliveryEmail] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryAddr, setDeliveryAddr] = useState('');
  const [fromSuggs, setFromSuggs] = useState<AddressSuggestion[]>([]);
  const [fromSuggOpen, setFromSuggOpen] = useState(false);
  const [fromSuggIdx, setFromSuggIdx] = useState(0);
  const [addrSuggs, setAddrSuggs] = useState<AddressSuggestion[]>([]);
  const [addrSuggOpen, setAddrSuggOpen] = useState(false);
  const [addrSuggIdx, setAddrSuggIdx] = useState(0);
  const skipFromSuggRef = useRef(false);
  const skipAddrSuggRef = useRef(false);
  const fromSuggReqRef = useRef(0);
  const addrSuggReqRef = useRef(0);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState('');

  const [delivModalOpen, setDelivModalOpen] = useState(false);
  const [delivCode, setDelivCode] = useState('');
  const [delivLookup, setDelivLookup] = useState('');
  const [delivBooking, setDelivBooking] = useState<DeliveryBooking | null>(null);
  const [delivMsgs, setDelivMsgs] = useState<DeliveryMessage[]>([]);
  const [delivChatText, setDelivChatText] = useState('');
  const [delivBusy, setDelivBusy] = useState(false);
  const [delivErr, setDelivErr] = useState('');

  useEffect(() => {
    const q = customLocInput.trim();
    if (skipFromSuggRef.current) {
      skipFromSuggRef.current = false;
      return;
    }
    if (q.length < 3 || /^\d{5}$/.test(q)) {
      setFromSuggs([]);
      setFromSuggOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      const rid = ++fromSuggReqRef.current;
      const qs = new URLSearchParams({ view: 'address_suggest', q });
      if (userCoords?.lat != null && userCoords?.lng != null) {
        qs.set('lat', String(userCoords.lat));
        qs.set('lng', String(userCoords.lng));
      }
      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, { signal: AbortSignal.timeout(6000) });
        const d = await res.json().catch(() => ({}));
        if (rid !== fromSuggReqRef.current) return;
        const list = Array.isArray(d?.suggestions) ? d.suggestions : [];
        setFromSuggs(list);
        setFromSuggIdx(0);
        setFromSuggOpen(list.length > 0);
      } catch (_) {
        if (rid === fromSuggReqRef.current) setFromSuggOpen(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [customLocInput, userCoords]);

  useEffect(() => {
    const q = deliveryAddr.trim();
    if (skipAddrSuggRef.current) {
      skipAddrSuggRef.current = false;
      return;
    }
    if (q.length < 3 || /^\d{5}$/.test(q)) {
      setAddrSuggs([]);
      setAddrSuggOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      const rid = ++addrSuggReqRef.current;
      const qs = new URLSearchParams({ view: 'address_suggest', q });
      if (userCoords?.lat != null && userCoords?.lng != null) {
        qs.set('lat', String(userCoords.lat));
        qs.set('lng', String(userCoords.lng));
      }
      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, { signal: AbortSignal.timeout(6000) });
        const d = await res.json().catch(() => ({}));
        if (rid !== addrSuggReqRef.current) return;
        const list = Array.isArray(d?.suggestions) ? d.suggestions : [];
        setAddrSuggs(list);
        setAddrSuggIdx(0);
        setAddrSuggOpen(list.length > 0);
      } catch (_) {
        if (rid === addrSuggReqRef.current) setAddrSuggOpen(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [deliveryAddr, userCoords]);

  const fetchDeliveryStatus = useCallback(async (codeToFetch?: string) => {
    const target = (codeToFetch || delivCode || '').trim().toUpperCase();
    if (!target) return;
    try {
      const res = await fetch(`/api/v1/market?view=delivery_track&bookingCode=${encodeURIComponent(target)}`, {
        cache: 'no-store',
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d?.ok && d?.booking) {
        setDelivBooking(d.booking);
        setDelivMsgs(Array.isArray(d.messages) ? d.messages : []);
        setDelivErr('');
      } else if (!delivBooking) {
        setDelivErr(d?.error || 'Delivery not found.');
      }
    } catch (_) {}
  }, [delivCode, delivBooking]);

  const handleLookupDelivery = async () => {
    const raw = delivLookup.trim();
    if (!raw) {
      setDelivErr('Enter a Delivery Code (BZR-DEL-...), Order #, Email, or Phone.');
      return;
    }
    setDelivBusy(true);
    setDelivErr('');
    try {
      const up = raw.toUpperCase();
      let url = '';
      if (up.startsWith('BZR-DEL-')) {
        url = `/api/v1/market?view=delivery_track&bookingCode=${encodeURIComponent(up)}`;
      } else if (up.startsWith('BZR-')) {
        url = `/api/v1/market?view=delivery_track&orderNumber=${encodeURIComponent(up)}`;
      } else if (raw.includes('@')) {
        url = `/api/v1/market?view=delivery_track&email=${encodeURIComponent(raw)}`;
      } else if (raw.replace(/\D/g, '').length >= 7) {
        url = `/api/v1/market?view=delivery_track&phone=${encodeURIComponent(raw)}`;
      } else {
        url = `/api/v1/market?view=delivery_track&name=${encodeURIComponent(raw)}`;
      }
      const res = await fetch(url, { cache: 'no-store' });
      const d = await res.json().catch(() => ({}));
      const found: DeliveryBooking | null =
        d?.booking || (Array.isArray(d?.bookings) && d.bookings.length > 0 ? d.bookings[0] : null);
      if (res.ok && d?.ok && found) {
        try { localStorage.setItem('vlBazaarDeliveryCode', found.bookingCode); } catch (_) {}
        setDelivCode(found.bookingCode);
        setDelivBooking(found);
        if (Array.isArray(d.messages)) {
          setDelivMsgs(d.messages);
        } else {
          fetchDeliveryStatus(found.bookingCode);
        }
      } else {
        setDelivBooking(null);
        setDelivMsgs([]);
        setDelivErr(d?.error || `No matching Bazaar Delivery found for "${raw}".`);
      }
    } catch (_) {
      setDelivErr('Network error looking up delivery.');
    } finally {
      setDelivBusy(false);
    }
  };

  const handleSendDeliveryChat = async (preset?: string) => {
    const code = (delivBooking?.bookingCode || delivCode || '').trim().toUpperCase();
    const text = (preset ?? delivChatText).trim();
    if (!code || !text) return;
    if (!preset) setDelivChatText('');
    try {
      const res = await fetch('/api/v1/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delivery_send_message',
          bookingCode: code,
          senderName: delivBooking?.customerName || 'Customer',
          body: text,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d?.ok && Array.isArray(d.messages)) {
        setDelivMsgs(d.messages);
      } else if (onNotify) {
        onNotify(d?.error || 'Could not send message.');
      }
    } catch (_) {
      if (onNotify) onNotify('Network error sending message.');
    }
  };

  useEffect(() => {
    if (!delivModalOpen || !delivCode) return;
    fetchDeliveryStatus(delivCode);
    const id = setInterval(() => {
      fetchDeliveryStatus(delivCode);
    }, 8000);
    return () => clearInterval(id);
  }, [delivModalOpen, delivCode, fetchDeliveryStatus]);

  useEffect(() => {
    try {
      const savedCode = localStorage.getItem('vlBazaarDeliveryCode') || '';
      if (savedCode) {
        setDelivCode(savedCode);
        setDelivLookup(savedCode);
      }
      const sp = new URLSearchParams(window.location.search);
      const coStatus = sp.get('checkout');
      const sid = sp.get('session_id');
      if (coStatus === 'success' && sid && sid.startsWith('cs_')) {
        sp.delete('checkout');
        sp.delete('session_id');
        const nextUrl = window.location.pathname + (sp.toString() ? `?${sp.toString()}` : '') + window.location.hash;
        window.history.replaceState({}, '', nextUrl);
        fetch(`/api/v1/market?view=delivery_verify&session_id=${encodeURIComponent(sid)}`, { cache: 'no-store' })
          .then((r) => r.json().catch(() => ({})))
          .then((d) => {
            if (d?.ok && d?.delivery_booking?.bookingCode) {
              const bk = d.delivery_booking as DeliveryBooking;
              try { localStorage.setItem('vlBazaarDeliveryCode', bk.bookingCode); } catch (_) {}
              setDelivCode(bk.bookingCode);
              setDelivLookup(bk.bookingCode);
              setDelivBooking(bk);
              setDelivModalOpen(true);
              if (onNotify) onNotify(`Payment verified! Bazaar Delivery ${bk.bookingCode} provisioned.`);
            } else if (d?.ok && onNotify) {
              onNotify('Payment verified via Stripe!');
            }
          })
          .catch(() => {});
      }
    } catch (_) {}
  }, [onNotify]);

  const [showAddKitchen, setShowAddKitchen] = useState(false);
  const [akName, setAkName] = useState('');
  const [akAddress, setAkAddress] = useState('');
  const [akZips, setAkZips] = useState('');
  const [akCuisine, setAkCuisine] = useState('Local Restaurant');
  const [akType, setAkType] = useState<'restaurant' | 'bar' | 'market' | 'african' | 'caribbean' | 'ethiopian'>('restaurant');
  const [akPhone, setAkPhone] = useState('');
  const [akEmail, setAkEmail] = useState('');
  const [akDish1, setAkDish1] = useState('');
  const [akPrice1, setAkPrice1] = useState('16');
  const [akDish2, setAkDish2] = useState('');
  const [akPrice2, setAkPrice2] = useState('18');
  const [akBusy, setAkBusy] = useState(false);
  const [akStatus, setAkStatus] = useState('');

  const fetchKitchens = useCallback(
    async (opts?: { zip?: string; q?: string; cuis?: string; ven?: string; preserveRoute?: boolean; lat?: number; lng?: number }) => {
      setLoading(true);
      setErrorMsg('');
      const qs = new URLSearchParams({ view: 'eats' });
      const rawLoc = (opts?.zip ?? zipCode).trim();
      const qVal = (opts?.q ?? searchQuery).trim();
      const cVal = opts?.cuis ?? cuisine;
      const vVal = opts?.ven ?? venue;
      const activeCc = (countryCode || 'US').toUpperCase();
      if (activeCc) qs.set('country', activeCc);
      if (rawLoc) {
        qs.set('location', rawLoc);
        const embZ = (rawLoc.match(/\b(\d{5})(?:-\d{4})?\b/) || [])[1] || '';
        if (embZ) qs.set('zip', embZ);
      }
      const effLat =
        opts?.lat ??
        (userCoords?.source === 'custom' && (!opts?.zip || opts.zip.trim() === zipCode.trim())
          ? userCoords.lat
          : undefined);
      const effLng =
        opts?.lng ??
        (userCoords?.source === 'custom' && (!opts?.zip || opts.zip.trim() === zipCode.trim())
          ? userCoords.lng
          : undefined);
      if (effLat != null && effLng != null) {
        qs.set('lat', String(effLat));
        qs.set('lng', String(effLng));
      }
      if (vVal && vVal !== 'all') qs.set('venue', vVal);
      if (qVal) qs.set('q', qVal);
      if (cVal && cVal !== 'all') qs.set('cuisine', cVal);

      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || 'Could not load Bazaar Eat kitchens & local venues.');
        }
        const list: EatKitchen[] = Array.isArray(data.kitchens) ? data.kitchens : [];
        setKitchens(list);
        setTotalDishes(Number(data.total_dishes || 0));
        setZipMatchedCount(Number(data.zip_matched_count || 0));
        setZipMeta(data.zip_meta || null);
        setCounts(data.counts || null);
        if (rawLoc && !opts?.preserveRoute) {
          setMapMode('area');
        }
        if (list.length > 0 && (!activeKitchenId || !list.some((k) => k.id === activeKitchenId))) {
          setActiveKitchenId(list[0].id);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to connect to Bazaar Eat right now.');
      } finally {
        setLoading(false);
      }
    },
    [zipCode, searchQuery, venue, cuisine, activeKitchenId, countryCode, userCoords]
  );

  const autoDetectViewer = useCallback(async (isCancelled?: () => boolean) => {
    let found: {
      lat: number;
      lng: number;
      city?: string;
      state?: string;
      zip?: string;
      label?: string;
      source: 'auto_geo' | 'ip';
    } | null = null;
    try {
      const r = await fetch('/api/v1/market?view=my_location', {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d?.ok && d.lat !== null && d.lng !== null && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng))) {
        const lbl = d.label || [d.city, d.region, d.zip].filter(Boolean).join(', ');
        found = {
          lat: Number(d.lat),
          lng: Number(d.lng),
          city: d.city || '',
          state: d.region || '',
          zip: d.zip || '',
          label: lbl,
          source: 'auto_geo',
        };
      }
    } catch (_) {}

    if (!found) {
      try {
        const ip = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4500) })
          .then((r) => r.json())
          .catch(() => ({}));
        if (ip && ip.latitude && ip.longitude && Number.isFinite(Number(ip.latitude)) && Number.isFinite(Number(ip.longitude))) {
          const z = String(ip.postal || '').replace(/\D+/g, '').slice(0, 5);
          const st = ip.region_code || ip.region || '';
          found = {
            lat: Number(ip.latitude),
            lng: Number(ip.longitude),
            city: ip.city || '',
            state: st,
            zip: z,
            label: [ip.city, st, z].filter(Boolean).join(', '),
            source: 'ip',
          };
        }
      } catch (_) {}
    }

    if (found && !(isCancelled && isCancelled())) {
      setUserCoords((prev) => (prev === null || prev.source === 'custom' ? found : prev));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    autoDetectViewer(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [autoDetectViewer]);

  useEffect(() => {
    fetchKitchens();
  }, [cuisine, venue, countryCode]);

  const applyCustomLocation = async () => {
    const raw = customLocInput.trim();
    if (!raw) {
      if (onNotify) onNotify('Enter your street address, hotel, landmark, city, or postal code.');
      return;
    }
    setLocBusy(true);
    setCustomLocLabel(raw);
    try {
      let foundLat: number | null = null;
      let foundLng: number | null = null;
      let foundPost = '';
      const activeCc = (countryCode || '').toUpperCase();
      const phQuery = countryName && !raw.toLowerCase().includes(countryName.toLowerCase()) ? `${raw}, ${countryName}` : raw;
      try {
        const phRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(phQuery)}&limit=1`, {
          signal: AbortSignal.timeout(5000),
        });
        if (phRes.ok) {
          const phData = await phRes.json();
          const feat = Array.isArray(phData?.features) ? phData.features[0] : null;
          const coords = feat?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            foundLng = parseFloat(coords[0]);
            foundLat = parseFloat(coords[1]);
            foundPost = String(feat?.properties?.postcode || feat?.properties?.city || '').trim();
          }
        }
      } catch (_) {}

      if (foundLat === null || Number.isNaN(foundLat)) {
        try {
          const ccParam = activeCc ? `&countrycodes=${encodeURIComponent(activeCc.toLowerCase())}` : '';
          const nomRes = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(raw)}${ccParam}&format=json&addressdetails=1&limit=1`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (nomRes.ok) {
            const nomRows = await nomRes.json();
            const hit = Array.isArray(nomRows) ? nomRows[0] : null;
            if (hit && hit.lat && hit.lon) {
              foundLat = parseFloat(hit.lat);
              foundLng = parseFloat(hit.lon);
              foundPost = String(hit.address?.postcode || hit.address?.city || hit.address?.town || '').trim();
            }
          }
        } catch (_) {}
      }

      if (foundLat === null || Number.isNaN(foundLat)) {
        try {
          const cenRes = await fetch(`/api/v1/market?view=address_suggest&q=${encodeURIComponent(raw)}`, {
            signal: AbortSignal.timeout(5000),
          });
          if (cenRes.ok) {
            const cenData = await cenRes.json().catch(() => ({}));
            const hitSugg = Array.isArray(cenData?.suggestions) ? cenData.suggestions[0] : null;
            if (hitSugg && Number.isFinite(Number(hitSugg.lat)) && Number.isFinite(Number(hitSugg.lng))) {
              foundLat = Number(hitSugg.lat);
              foundLng = Number(hitSugg.lng);
              foundPost = String(hitSugg.zip || hitSugg.city || raw).trim();
            }
          }
        } catch (_) {}
      }

      if (foundLat !== null && !Number.isNaN(foundLat) && foundLng !== null && !Number.isNaN(foundLng)) {
        setUserCoords({ lat: foundLat, lng: foundLng, zip: foundPost, label: raw, source: 'custom' });
      }
      const nextLoc = raw || foundPost;

      setMapMode('route');
      setShowMap(true);
      setZipCode(nextLoc);
      if (cuisine !== 'all' && (venue === 'bar' || venue === 'market')) {
        setCuisine('all');
      }
      await fetchKitchens({
        zip: nextLoc,
        cuis: cuisine !== 'all' && (venue === 'bar' || venue === 'market') ? 'all' : cuisine,
        preserveRoute: true,
        lat: foundLat ?? undefined,
        lng: foundLng ?? undefined,
      });
    } finally {
      setLocBusy(false);
    }
  };

  const clearCustomLocation = () => {
    setCustomLocInput('');
    setCustomLocLabel('');
    if (userCoords?.source === 'custom') {
      setUserCoords(null);
      autoDetectViewer();
    }
    setMapMode('area');
  };

  const detectMyZip = async () => {
    setGeoBusy(true);
    try {
      try {
        if (typeof navigator !== 'undefined' && navigator.geolocation) {
          const pos = await new Promise<GeolocationPosition>((res, rej) =>
            navigator.geolocation.getCurrentPosition(res, rej, { timeout: 6000 })
          );
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const rev = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            { signal: AbortSignal.timeout(5000) }
          )
            .then((r) => r.json())
            .catch(() => ({}));
          const post = String(rev?.postcode || '').trim();
          const city = String(rev?.city || rev?.locality || '').trim();
          const st = String(rev?.principalSubdivisionCode || '').replace(/^US-/i, '') || String(rev?.principalSubdivision || '').trim();
          const locStr = city || post;
          const lbl = [city, st, post].filter(Boolean).join(', ');
          setUserCoords({ lat, lng, city, state: st, zip: post, label: lbl, source: 'gps' });
          if (locStr) {
            setZipCode(locStr);
            await fetchKitchens({ zip: locStr, lat, lng });
            return;
          }
          await fetchKitchens({ lat, lng });
          return;
        }
      } catch (_) {}
      try {
        const ip = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4500) })
          .then((r) => r.json())
          .catch(() => ({}));
        const post = String(ip?.postal || ip?.city || '').trim();
        const st = ip?.region_code || ip?.region || '';
        const lbl = [ip?.city, st, post].filter(Boolean).join(', ');
        if (ip && ip.latitude && ip.longitude) {
          setUserCoords({ lat: Number(ip.latitude), lng: Number(ip.longitude), city: ip.city || '', state: st, zip: post, label: lbl, source: 'ip' });
        }
        if (ip?.city || post) {
          const locStr = ip?.city || post;
          setZipCode(locStr);
          await fetchKitchens({ zip: locStr });
          return;
        }
      } catch (_) {}
      if (onNotify) onNotify('Enter any city or postal code above (e.g. Accra, Paris, Tokyo, 20707).');
    } finally {
      setGeoBusy(false);
    }
  };

  const activeKitchen = useMemo(
    () => kitchens.find((k) => k.id === activeKitchenId) || kitchens[0] || null,
    [kitchens, activeKitchenId]
  );

  const selectKitchen = (k: EatKitchen, focusMap = false) => {
    if (activeKitchenId && activeKitchenId !== k.id && Object.keys(cart).length > 0) {
      setCart({});
    }
    setActiveKitchenId(k.id);
    if (focusMap) {
      if (customLocLabel || userCoords) {
        setMapMode('route');
      } else {
        setMapMode('venue');
      }
      setShowMap(true);
    }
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
          pickupAddress: activeKitchen.address || activeKitchen.name,
          pickupPhone: activeKitchen.phone || '',
          pickupLat: activeKitchen.lat,
          pickupLng: activeKitchen.lng,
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

  const cleanZip = zipCode.trim();

  const calcDistanceInfo = useCallback(
    (k: EatKitchen | null): { miles: number; fromUser: boolean } | null => {
      if (!k) return null;
      if (userCoords && k.lat && k.lng) {
        const R = 3958.8;
        const toRad = (d: number) => (d * Math.PI) / 180;
        const dLat = toRad(k.lat - userCoords.lat);
        const dLng = toRad(k.lng - userCoords.lng);
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(toRad(userCoords.lat)) * Math.cos(toRad(k.lat)) * Math.sin(dLng / 2) ** 2;
        return {
          miles: Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1)),
          fromUser: true,
        };
      }
      if (typeof k.distanceMi === 'number' && !Number.isNaN(k.distanceMi)) {
        return { miles: k.distanceMi, fromUser: false };
      }
      return null;
    },
    [userCoords]
  );

  const formatTravel = (miles: number | null, mode: 'driving' | 'walking' | 'bicycling' | 'transit' = travelMode): string => {
    if (miles === null || Number.isNaN(miles)) return '';
    if (mode === 'walking') {
      const mins = Math.max(2, Math.round((miles / 3) * 60));
      if (mins >= 60) {
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        return `~${hrs} hr ${rem} min walk`;
      }
      return `~${mins} min walk`;
    }
    if (mode === 'bicycling') {
      const mins = Math.max(2, Math.round((miles / 11) * 60));
      if (mins >= 60) {
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        return `~${hrs} hr ${rem} min bike`;
      }
      return `~${mins} min bike`;
    }
    if (mode === 'transit') {
      const mins = Math.max(4, Math.round((miles / 18) * 60));
      if (mins >= 60) {
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        return `~${hrs} hr ${rem} min transit`;
      }
      return `~${mins} min transit`;
    }
    const speed = miles > 60 ? 58 : 26;
    const driveMin = Math.max(2, Math.round((miles / speed) * 60));
    if (miles > 60) {
      const hrs = Math.floor(driveMin / 60);
      const rem = driveMin % 60;
      return `~${hrs} hr ${rem} min drive · Far from your location`;
    }
    if (driveMin >= 60) {
      const hrs = Math.floor(driveMin / 60);
      const rem = driveMin % 60;
      return `~${hrs} hr ${rem} min drive`;
    }
    if (miles <= 2.5) {
      const walkMin = Math.max(2, Math.round((miles / 3) * 60));
      return `~${driveMin} min drive · ~${walkMin} min walk`;
    }
    return `~${driveMin} min drive`;
  };

  const originStr = useMemo(() => {
    if (customLocLabel) return customLocLabel;
    if (userCoords) return `${userCoords.lat.toFixed(6)},${userCoords.lng.toFixed(6)}`;
    return '';
  }, [customLocLabel, userCoords]);

  const originDisplayLabel = useMemo(() => {
    if (customLocLabel) return customLocLabel;
    if (!userCoords) return '';
    if (userCoords.label) return userCoords.label;
    return userCoords.source === 'gps' ? 'Your live GPS' : 'Your detected location';
  }, [customLocLabel, userCoords]);

  const directionsUrlFor = useCallback(
    (k: EatKitchen | null): string => {
      const dest = k ? `${k.name}${k.address ? `, ${k.address}` : ''}` : 'United States';
      return `https://www.google.com/maps/dir/?api=1${originStr ? `&origin=${encodeURIComponent(originStr)}` : ''}&destination=${encodeURIComponent(dest)}&travelmode=${encodeURIComponent(travelMode)}`;
    },
    [originStr, travelMode]
  );

  const haversineMi = useCallback((lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 3958.8;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, []);

  const speakVnavText = useCallback((text: string) => {
    if (vnavStateRef.current.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setVnavStatus('🔇 Audio speech unavailable in this browser — follow steps below');
      return;
    }
    try { window.speechSynthesis.cancel(); } catch (_) {}
    const utt = new SpeechSynthesisUtterance(String(text || '').slice(0, 600));
    vnavUtteranceRef.current = utt;
    const voices = window.speechSynthesis.getVoices() || [];
    const preferred = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Samantha'];
    const matchVoice =
      preferred.map((nm) => voices.find((v) => String(v.name || '').includes(nm))).find(Boolean) ||
      voices.find((v) => /^en-US/i.test(v.lang || '')) ||
      voices.find((v) => /^en/i.test(v.lang || '')) ||
      voices[0];
    if (matchVoice) utt.voice = matchVoice;
    utt.rate = 0.98;
    utt.pitch = 1.0;
    utt.onstart = () => {
      if (vnavStateRef.current.open && !vnavSpokenStagesRef.current.arrived) {
        setVnavStatus('🔊 Speaking Turn Instruction…');
      }
    };
    utt.onend = () => {
      if (vnavStateRef.current.open && !vnavSpokenStagesRef.current.arrived && !vnavStateRef.current.muted) {
        setVnavStatus(vnavWatchIdRef.current !== null ? '📡 Live GPS Guidance' : '📍 Ready — Move or Tap Step');
      }
    };
    try { window.speechSynthesis.speak(utt); } catch (_) {}
  }, []);

  const speakSingleVnavStep = useCallback(
    (stepsList: VoiceNavStep[], idx: number, prefixText = '') => {
      if (!stepsList.length) return;
      const safeIdx = Math.max(0, Math.min(stepsList.length - 1, idx));
      setVnavStepIdx(safeIdx);
      const s = stepsList[safeIdx];
      const msg = `${prefixText ? `${prefixText} ` : ''}${s.spoken || s.instruction}`;
      speakVnavText(msg);
    },
    [speakVnavText]
  );

  const rerouteVnav = useCallback(
    async (lat: number, lng: number) => {
      const curDest = vnavStateRef.current.dest;
      const curMode = vnavStateRef.current.mode;
      if (!curDest) return;
      const reqId = ++vnavReqIdRef.current;
      vnavLastRerouteRef.current = Date.now();
      vnavOffRouteCountRef.current = 0;
      setVnavLiveHint('🔄 Off route — recalculating directions from your location…');
      speakVnavText('Off route. Recalculating directions.');

      const qs = new URLSearchParams({
        view: 'route_steps',
        originLat: String(lat),
        originLng: String(lng),
        destination: curDest.address,
        destName: curDest.name,
        mode: curMode,
      });
      if (typeof curDest.lat === 'number' && typeof curDest.lng === 'number' && !Number.isNaN(curDest.lat) && !Number.isNaN(curDest.lng)) {
        qs.set('destLat', String(curDest.lat));
        qs.set('destLng', String(curDest.lng));
      }
      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(12000),
        });
        const data = await res.json().catch(() => ({}));
        if (reqId !== vnavReqIdRef.current || !vnavStateRef.current.open) return;
        if (res.ok && data?.ok && Array.isArray(data.steps) && data.steps.length) {
          const loadedSteps: VoiceNavStep[] = data.steps;
          vnavSpokenStagesRef.current = {};
          vnavMinDistRef.current = {};
          setVnavSteps(loadedSteps);
          setVnavStepIdx(0);
          if (data.distanceMi != null && data.durationMin != null) {
            setVnavSummary(`${data.distanceMi} mi · ~${data.durationMin} min (${curMode})`);
          }
          speakVnavText(loadedSteps[0].spoken || loadedSteps[0].instruction);
        }
      } catch (_) {}
    },
    [speakVnavText]
  );

  const handleVnavGpsPosition = useCallback(
    (pos: GeolocationPosition) => {
      const st = vnavStateRef.current;
      if (!st.open || !st.steps.length) return;
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const lastStep = st.steps[st.steps.length - 1];
      const dLat = st.dest?.lat ?? lastStep?.lat ?? null;
      const dLng = st.dest?.lng ?? lastStep?.lng ?? null;

      let remMi: number | null = null;
      if (dLat !== null && dLng !== null) {
        remMi = haversineMi(lat, lng, dLat, dLng);
        setVnavRemainText(`${remMi.toFixed(1)} mi left`);
      }

      if (remMi !== null && remMi <= 0.04 && !vnavSpokenStagesRef.current.arrived) {
        vnavSpokenStagesRef.current.arrived = true;
        const arrIdx = st.steps.length - 1;
        setVnavStepIdx(arrIdx);
        const destLabel = st.dest?.name || 'your destination';
        setVnavStatus(`🏁 Arrived at ${destLabel}`);
        setVnavLiveHint(`🏁 You have arrived at ${destLabel}`);
        if (vnavWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
          try { navigator.geolocation.clearWatch(vnavWatchIdRef.current); } catch (_) {}
          vnavWatchIdRef.current = null;
          setVnavGpsFollow(false);
        }
        speakVnavText(lastStep?.spoken || `You have arrived at ${destLabel}.`);
        return;
      }

      if (st.stepIdx >= st.steps.length - 1) return;
      const curStep = st.steps[st.stepIdx];
      const nextIdx = st.stepIdx + 1;
      const nextStep = st.steps[nextIdx];
      if (!nextStep || nextStep.lat === null || nextStep.lng === null) return;

      const distToNextMi = haversineMi(lat, lng, nextStep.lat, nextStep.lng);
      if (distToNextMi < 0.2) {
        const ft = Math.max(50, Math.round((distToNextMi * 5280) / 50) * 50);
        setVnavLiveHint(`📡 In ${ft} ft · ${nextStep.instruction}`);
      } else {
        setVnavLiveHint(`📡 In ${distToNextMi.toFixed(1)} mi · ${nextStep.instruction}`);
      }

      const isWalkBike = st.mode === 'walking' || st.mode === 'bicycling';
      const prepMi = isWalkBike ? 0.09 : 0.25;
      const nowMi = isWalkBike ? 0.03 : 0.07;
      const passMi = isWalkBike ? 0.02 : 0.045;
      const offRouteMi = isWalkBike ? 0.12 : 0.22;

      if (distToNextMi <= prepMi && distToNextMi > nowMi && !vnavSpokenStagesRef.current[`${nextIdx}:prep`]) {
        vnavSpokenStagesRef.current[`${nextIdx}:prep`] = true;
        const dTxt =
          distToNextMi < 0.15
            ? `${Math.max(100, Math.round((distToNextMi * 5280) / 50) * 50)} feet`
            : `${distToNextMi.toFixed(1)} miles`;
        speakVnavText(`In ${dTxt}, ${nextStep.spoken || nextStep.instruction}`);
      }

      if (distToNextMi <= nowMi && !vnavSpokenStagesRef.current[`${nextIdx}:now`]) {
        vnavSpokenStagesRef.current[`${nextIdx}:now`] = true;
        const ft = Math.max(50, Math.round((distToNextMi * 5280) / 50) * 50);
        const cue =
          distToNextMi < 0.025
            ? `Now, ${nextStep.spoken || nextStep.instruction}`
            : `In ${ft} feet, ${nextStep.spoken || nextStep.instruction}`;
        speakVnavText(cue);
      }

      const prevMin = vnavMinDistRef.current[nextIdx] ?? 999;
      vnavMinDistRef.current[nextIdx] = Math.min(prevMin, distToNextMi);
      const stepAfter = st.steps[nextIdx + 1];
      const distToAfter = stepAfter && stepAfter.lat !== null && stepAfter.lng !== null
        ? haversineMi(lat, lng, stepAfter.lat, stepAfter.lng)
        : null;
      const passedTurn =
        (prevMin <= passMi && distToNextMi > prevMin + 0.015) ||
        (prevMin <= passMi * 2 && distToAfter !== null && distToAfter + 0.01 < distToNextMi);

      if (passedTurn) {
        vnavOffRouteCountRef.current = 0;
        setVnavStepIdx(nextIdx);
        return;
      }

      const distToCur = curStep && curStep.lat !== null && curStep.lng !== null
        ? haversineMi(lat, lng, curStep.lat, curStep.lng)
        : null;
      if (distToCur !== null && distToCur > offRouteMi && distToNextMi > Number(curStep.distanceMi || 0.3) + offRouteMi) {
        vnavOffRouteCountRef.current += 1;
        if (vnavOffRouteCountRef.current >= 2 && Date.now() - vnavLastRerouteRef.current > 15000) {
          rerouteVnav(lat, lng);
        }
      } else {
        vnavOffRouteCountRef.current = 0;
      }
    },
    [haversineMi, speakVnavText, rerouteVnav]
  );

  const startVnavLiveGps = useCallback(() => {
    if (vnavWatchIdRef.current !== null) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setVnavLiveHint('📍 GPS unavailable — tap steps below as you travel');
      return;
    }
    setVnavGpsFollow(true);
    vnavWatchIdRef.current = navigator.geolocation.watchPosition(
      handleVnavGpsPosition,
      () => {
        setVnavLiveHint('📍 Enable location access for live turn-by-turn callouts');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
  }, [handleVnavGpsPosition]);

  const toggleVnavGpsFollow = useCallback(() => {
    if (vnavWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(vnavWatchIdRef.current); } catch (_) {}
      vnavWatchIdRef.current = null;
      setVnavGpsFollow(false);
      setVnavLiveHint('⏸ Live GPS paused — tap to resume tracking');
      return;
    }
    startVnavLiveGps();
  }, [startVnavLiveGps]);

  const toggleVnavMute = useCallback(() => {
    setVnavMuted((prev) => {
      const next = !prev;
      vnavStateRef.current.muted = next;
      if (next) {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try { window.speechSynthesis.cancel(); } catch (_) {}
        }
        setVnavStatus('🔇 Voice Muted — Live GPS Visual');
      } else {
        const curStep = vnavStateRef.current.steps[vnavStateRef.current.stepIdx];
        if (curStep) speakVnavText(curStep.spoken || curStep.instruction);
      }
      return next;
    });
  }, [speakVnavText]);

  const closeVoiceNav = useCallback(() => {
    vnavReqIdRef.current += 1;
    setVnavOpen(false);
    setVnavGpsFollow(false);
    if (vnavWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(vnavWatchIdRef.current); } catch (_) {}
      vnavWatchIdRef.current = null;
    }
    if (vnavWakeLockRef.current) {
      try { vnavWakeLockRef.current.release(); } catch (_) {}
      vnavWakeLockRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }, []);

  const startVoiceNav = useCallback(
    async (
      target: { name: string; address: string; lat?: number; lng?: number } | null,
      overrideMode?: 'driving' | 'walking' | 'bicycling'
    ) => {
      if (!target) {
        if (onNotify) onNotify('Select a venue first to start voice directions.');
        return;
      }
      const reqId = ++vnavReqIdRef.current;
      vnavSpokenStagesRef.current = {};
      vnavMinDistRef.current = {};
      vnavOffRouteCountRef.current = 0;

      const resolvedMode: 'driving' | 'walking' | 'bicycling' =
        overrideMode || (travelMode === 'walking' || travelMode === 'bicycling' ? travelMode : 'driving');
      const dName = String(target.name || target.address || 'Destination').trim();
      const dAddr = String(target.address || dName).trim();

      setVnavOpen(true);
      setVnavDest({ name: dName, address: dAddr, lat: target.lat, lng: target.lng });
      setVnavMode(resolvedMode);
      setVnavSteps([]);
      setVnavStepIdx(0);
      setVnavLoading(true);
      setVnavErr('');
      setVnavSummary('Calculating route…');
      setVnavRemainText('');
      setVnavLiveHint('📡 Live GPS Tracking · Starting navigation from your location…');
      setVnavStatus('📡 Live GPS Guidance');

      startVnavLiveGps();
      if (typeof navigator !== 'undefined' && (navigator as any).wakeLock && !vnavWakeLockRef.current) {
        try {
          (navigator as any).wakeLock.request('screen').then((wl: any) => {
            if (vnavStateRef.current.open) vnavWakeLockRef.current = wl;
            else wl.release().catch(() => {});
          }).catch(() => {});
        } catch (_) {}
      }

      // Synchronously prime Web Speech audio inside user click gesture (no reading ahead)
      speakVnavText(`Starting live navigation to ${dName}.`);

      const qs = new URLSearchParams({
        view: 'route_steps',
        destination: dAddr,
        destName: dName,
        mode: resolvedMode,
      });
      if (typeof target.lat === 'number' && typeof target.lng === 'number' && !Number.isNaN(target.lat) && !Number.isNaN(target.lng)) {
        qs.set('destLat', String(target.lat));
        qs.set('destLng', String(target.lng));
      }
      if (customLocLabel) {
        qs.set('origin', customLocLabel);
      }
      if (userCoords) {
        qs.set('originLat', String(userCoords.lat));
        qs.set('originLng', String(userCoords.lng));
        if (!qs.get('origin') && userCoords.label) qs.set('origin', userCoords.label);
      }

      try {
        const res = await fetch(`/api/v1/market?${qs.toString()}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(14000),
        });
        const data = await res.json().catch(() => ({}));
        if (reqId !== vnavReqIdRef.current || !vnavStateRef.current.open) return;
        if (!res.ok || !data?.ok || !Array.isArray(data.steps) || !data.steps.length) {
          throw new Error(data?.error || 'Could not compute turn-by-turn steps.');
        }
        const loadedSteps: VoiceNavStep[] = data.steps;
        if (data.destination?.lat != null && data.destination?.lng != null) {
          setVnavDest({
            name: dName,
            address: dAddr,
            lat: Number(data.destination.lat),
            lng: Number(data.destination.lng),
          });
        }
        setVnavSteps(loadedSteps);
        setVnavLoading(false);
        setVnavSummary(
          data.distanceMi != null && data.durationMin != null
            ? `${data.distanceMi} mi · ~${data.durationMin} min (${resolvedMode})`
            : `${loadedSteps.length} steps`
        );
        const intro =
          data.distanceMi != null && data.durationMin != null
            ? `Route ready to ${dName}. ${data.distanceMi} miles, about ${data.durationMin} minutes.`
            : `Route ready to ${dName}.`;
        // Speak ONLY Step 1 departure cue — wait silently for GPS movement for upcoming turns
        speakSingleVnavStep(loadedSteps, 0, intro);
      } catch (err: any) {
        if (reqId !== vnavReqIdRef.current || !vnavStateRef.current.open) return;
        setVnavLoading(false);
        setVnavErr(err?.message || 'Unable to load detailed steps right now. Use Open in Google Maps below.');
        speakVnavText('Unable to load detailed steps right now. Please tap Open in Google Maps below.');
      }
    },
    [travelMode, customLocLabel, userCoords, onNotify, speakVnavText, speakSingleVnavStep, startVnavLiveGps]
  );

  const mapQueryAndZoom = useMemo(() => {
    const dirflgMap = { driving: 'd', walking: 'w', bicycling: 'b', transit: 'r' } as const;
    const dirflg = dirflgMap[travelMode];
    if (mapMode === 'route' && activeKitchen && originStr) {
      const dest = `${activeKitchen.name}${activeKitchen.address ? `, ${activeKitchen.address}` : ''}`;
      return {
        embedUrl: `https://maps.google.com/maps?saddr=${encodeURIComponent(originStr)}&daddr=${encodeURIComponent(dest)}&dirflg=${dirflg}&t=${mapLayer}&output=embed`,
        openUrl: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(originStr)}&destination=${encodeURIComponent(dest)}&travelmode=${encodeURIComponent(travelMode)}`,
        title: `🛣️ Route: ${originDisplayLabel || 'Your Location'} → ${activeKitchen.name}`,
        caption: `Showing ${travelMode} route from ${originDisplayLabel || 'your location'} to ${activeKitchen.name}. Zoom or drag inside map.`,
      };
    }
    if (mapMode === 'venue' && activeKitchen) {
      const qStr = `${activeKitchen.name}${activeKitchen.address ? `, ${activeKitchen.address}` : ''}`;
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(qStr)}&z=16&t=${mapLayer}&output=embed`,
        openUrl: `https://maps.google.com/?q=${encodeURIComponent(qStr)}`,
        title: `📍 Pinned Venue: ${activeKitchen.name}`,
        caption: `Zoomed to street level around ${activeKitchen.name}. Click Route above to draw directions from you.`,
      };
    }
    if (zipMeta?.city) {
      const venueWord =
        venue === 'bar'
          ? 'bars'
          : venue === 'market'
            ? 'grocery markets'
            : venue === 'restaurant'
              ? 'restaurants'
              : 'restaurants bars markets';
      const qStr = `${venueWord} near ${zipMeta.city}, ${zipMeta.state} ${zipMeta.zip}`;
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(qStr)}&z=13&t=${mapLayer}&output=embed`,
        openUrl: `https://maps.google.com/?q=${encodeURIComponent(qStr)}`,
        title: `🏙️ Area Map: ${zipMeta.city}, ${zipMeta.state} (${zipMeta.zip})`,
        caption: `Showing ${venueWord} in ${zipMeta.city}, ${zipMeta.state}. Click 📍 Map on any card or pick from TO dropdown to route.`,
      };
    }
    if (cleanZip.length === 5) {
      const qStr = `restaurants bars markets in ${cleanZip}`;
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(qStr)}&z=13&t=${mapLayer}&output=embed`,
        openUrl: `https://maps.google.com/?q=${encodeURIComponent(qStr)}`,
        title: `🏙️ Area Map: ZIP ${cleanZip}`,
        caption: `Showing local food places in ZIP ${cleanZip}.`,
      };
    }
    if (activeKitchen) {
      if (originStr) {
        const dest = `${activeKitchen.name}${activeKitchen.address ? `, ${activeKitchen.address}` : ''}`;
        return {
          embedUrl: `https://maps.google.com/maps?saddr=${encodeURIComponent(originStr)}&daddr=${encodeURIComponent(dest)}&dirflg=${dirflg}&t=${mapLayer}&output=embed`,
          openUrl: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(originStr)}&destination=${encodeURIComponent(dest)}&travelmode=${encodeURIComponent(travelMode)}`,
          title: `🛣️ Route: ${originDisplayLabel || 'Your Location'} → ${activeKitchen.name}`,
          caption: `Showing ${travelMode} route from ${originDisplayLabel || 'your location'} to ${activeKitchen.name}.`,
        };
      }
      const qStr = `${activeKitchen.name}${activeKitchen.address ? `, ${activeKitchen.address}` : ''}`;
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(qStr)}&z=13&t=${mapLayer}&output=embed`,
        openUrl: `https://maps.google.com/?q=${encodeURIComponent(qStr)}`,
        title: `📍 Partner Map: ${activeKitchen.name}`,
        caption: `Centered on ${activeKitchen.name}. Use GPS or enter your starting point on the left to route.`,
      };
    }
    return {
      embedUrl: `https://maps.google.com/maps?q=United+States+restaurants&z=4&t=${mapLayer}&output=embed`,
      openUrl: 'https://maps.google.com/?q=United+States+restaurants',
      title: '🗺️ Live US Google Map',
      caption: 'Enter any 5-digit US ZIP or tap Use My Location to explore.',
    };
  }, [mapMode, travelMode, mapLayer, activeKitchen, originStr, originDisplayLabel, zipMeta, venue, cleanZip]);

  const mapEmbedUrl = mapQueryAndZoom.embedUrl;
  const mapOpenUrl = mapQueryAndZoom.openUrl;
  const activeDistInfo = calcDistanceInfo(activeKitchen);
  const activeTravelText = formatTravel(activeDistInfo ? activeDistInfo.miles : null, travelMode);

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
            All US ZIP Codes · Restaurants, Local Eateries, Bars &amp; Markets
          </h3>
          <p style={{ margin: '5px 0 0', fontSize: 13, color: '#CBD5E1' }}>
            {zipMeta?.city
              ? `📍 ${zipMeta.city}, ${zipMeta.state} (${zipMeta.zip}) · ${counts?.restaurant || 0} restaurants · ${counts?.bar || 0} bars · ${counts?.market || 0} markets (${totalDishes} items).`
              : `${kitchens.length} verified partner kitchens · ${totalDishes} dishes · Enter any 5-digit US ZIP below for local restaurants, bars & markets.`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              let saved = delivCode;
              if (!saved) {
                try { saved = localStorage.getItem('vlBazaarDeliveryCode') || ''; } catch (_) {}
              }
              if (saved) {
                setDelivCode(saved);
                setDelivLookup(saved);
              }
              setDelivModalOpen(true);
              if (saved) fetchDeliveryStatus(saved);
            }}
            style={{
              padding: '10px 14px',
              borderRadius: 11,
              border: '1px solid rgba(245, 158, 11, 0.45)',
              background: 'rgba(156, 67, 40, 0.24)',
              color: '#FDE68A',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            🛵 Track Delivery
          </button>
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
            {showAddKitchen ? '✕ Close Form' : '+ Add Your Place / Kitchen'}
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
              <option value="restaurant">Local Restaurant</option>
              <option value="bar">Bar / Lounge</option>
              <option value="market">Local Market / Grocery</option>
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
            onChange={(e) => {
              const next = e.target.value;
              setZipCode(next);
              if (next.trim().length === 0) fetchKitchens({ zip: '' });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (userCoords?.source === 'custom') setUserCoords(null);
                fetchKitchens({ zip: zipCode });
              }
            }}
            placeholder={`Any city or postal code (${countryCode === 'US' ? 'e.g. 20707, Austin' : `e.g. ${(quickCities?.[0]?.q || countryName)}`})`}
            style={{
              width: 245,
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
            disabled={geoBusy}
            onClick={detectMyZip}
            style={{
              padding: '10px 13px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#0F172A',
              color: '#E2E8F0',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: geoBusy ? 'wait' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {geoBusy ? 'Locating…' : '📍 Use My Location'}
          </button>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchKitchens({ q: searchQuery });
            }}
            placeholder="Search restaurant, bar, market, dish, or city…"
            style={{
              flex: 1,
              minWidth: 200,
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
            onClick={() => {
              if (userCoords?.source === 'custom' && zipCode.trim() !== customLocLabel.trim()) {
                setUserCoords(null);
              }
              fetchKitchens({ zip: zipCode, q: searchQuery });
            }}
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
            Find Local
          </button>
        </div>

        {/* Dynamic Quick-Try Local Cities for Active Country */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.4 }}>
            {countryName} Cities:
          </span>
          {(quickCities && quickCities.length > 0
            ? quickCities
            : [
                { q: '10001', label: '10001 · NYC' },
                { q: '20707', label: '20707 · Laurel MD' },
                { q: '30345', label: '30345 · Atlanta' },
                { q: '60611', label: '60611 · Chicago' },
              ]
          ).map((item) => {
            const activeZipPill = cleanZip.toLowerCase() === item.q.toLowerCase();
            return (
              <button
                key={item.q}
                type="button"
                onClick={() => {
                  if (userCoords?.source === 'custom') setUserCoords(null);
                  setZipCode(item.q);
                  fetchKitchens({ zip: item.q });
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: activeZipPill ? '1px solid #10B981' : '1px solid #334155',
                  background: activeZipPill ? 'rgba(16, 185, 129, 0.18)' : '#0F172A',
                  color: activeZipPill ? '#6EE7B7' : '#CBD5E1',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            );
          })}
          {cleanZip && (
            <button
              type="button"
              onClick={() => {
                setZipCode('');
                setSearchQuery('');
                setVenue('all');
                setCuisine('all');
                fetchKitchens({ zip: '', q: '', ven: 'all', cuis: 'all' });
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid #475569',
                background: 'transparent',
                color: '#FDBA74',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Clear Location
            </button>
          )}
        </div>

        {/* Venue Type Filter Pills */}
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.4 }}>
            Place Type:
          </span>
          {(
            [
              { id: 'all', label: 'All Places' },
              { id: 'restaurant', label: '🍽️ Restaurants' },
              { id: 'bar', label: '🍸 Bars & Lounges' },
              { id: 'market', label: '🛒 Markets' },
              { id: 'partner', label: '⭐ Partner Kitchens' },
            ] as const
          ).map((v) => {
            const active = venue === v.id;
            const cNum = counts ? counts[v.id] : null;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  if ((v.id === 'bar' || v.id === 'market') && cuisine !== 'all') {
                    setCuisine('all');
                  }
                  setVenue(v.id);
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: active ? '1px solid #10B981' : '1px solid #334155',
                  background: active ? 'rgba(16, 185, 129, 0.2)' : '#0F172A',
                  color: active ? '#6EE7B7' : '#CBD5E1',
                  fontSize: 12,
                  fontWeight: active ? 800 : 600,
                  cursor: 'pointer',
                }}
              >
                {v.label}{typeof cNum === 'number' && cleanZip.length >= 3 ? ` (${cNum})` : ''}
              </button>
            );
          })}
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
                  onClick={() => {
                    if (c.id !== 'all' && (venue === 'bar' || venue === 'market')) {
                      setVenue('all');
                    }
                    setCuisine(c.id);
                  }}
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

          <div style={{ fontSize: 12, fontWeight: 700, color: (cleanZip || countryCode !== 'US') && zipMatchedCount === 0 ? '#FBBF24' : '#34D399' }}>
            {(cleanZip || countryCode !== 'US')
              ? zipMeta?.city
                ? `📍 ${zipMeta.city}${zipMeta.state ? `, ${zipMeta.state}` : ''} · ${counts?.restaurant || 0} Restaurants · ${counts?.bar || 0} Bars · ${counts?.market || 0} Markets`
                : zipMatchedCount > 0
                  ? `✓ ${zipMatchedCount} local venues matched`
                  : `Showing ${kitchens.length} nearest partner kitchens`
              : `Showing ${kitchens.length} verified partner kitchens`}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#FCA5A5', fontSize: 13 }}>
          {errorMsg}
        </div>
      )}

      {/* Interactive Bazaar Custom Logo Google Map Studio + Visit Physically vs. Bazaar Delivery */}
      <div
        style={{
          padding: 16,
          borderRadius: 18,
          background:
            'radial-gradient(circle at 10% 0%, rgba(156, 67, 40, 0.25), transparent 44%), radial-gradient(circle at 92% 100%, rgba(242, 237, 227, 0.08), transparent 42%), linear-gradient(145deg, #171512 0%, #201c17 55%, #161411 100%)',
          border: '1px solid rgba(242, 237, 227, 0.14)',
          borderTop: '3px solid #9c4328',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <style>{`.vl-eat-map-split{display:grid;grid-template-columns:340px minmax(0,1fr);gap:14px;align-items:stretch;}@media(max-width:920px){.vl-eat-map-split{grid-template-columns:1fr;}}`}</style>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingBottom: 10, borderBottom: '1px solid rgba(242, 237, 227, 0.10)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
            <img
              src="/brand/bazaar-logo.svg"
              alt="Bazaar Logo"
              style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid rgba(245, 158, 11, 0.38)', display: 'block' }}
            />
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#F5F0E6', lineHeight: 1.1, letterSpacing: '0.04em' }}>BAZAAR</div>
              <div style={{ width: 24, height: 2.5, background: '#9c4328', borderRadius: 999, marginTop: 2 }} />
            </div>
            <span
              style={{
                padding: '2px 9px',
                borderRadius: 999,
                background: 'rgba(156, 67, 40, 0.26)',
                border: '1px solid rgba(212, 137, 94, 0.42)',
                color: '#F6E7D8',
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 0.6,
              }}
            >
              BAZAAR MAPS
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, fontWeight: 900, color: '#F5F0E6' }}>{mapQueryAndZoom.title}</span>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                background: originDisplayLabel ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255, 252, 246, 0.08)',
                border: originDisplayLabel ? '1px solid rgba(110, 231, 183, 0.35)' : '1px solid rgba(242, 237, 227, 0.18)',
                color: originDisplayLabel ? '#6EE7B7' : '#E7DFD2',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {originDisplayLabel
                ? `📍 You are in: ${originDisplayLabel}`
                : cleanZip.length === 5
                  ? `Searching ZIP ${cleanZip} — tap 🎯 Use GPS for exact distance`
                  : '📍 Tap 🎯 Use GPS or enter your location'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                if (!originStr) {
                  if (onNotify) onNotify('Specify your location on the left or tap Use GPS first.');
                  return;
                }
                setMapMode('route');
                setShowMap(true);
              }}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: mapMode === 'route' ? '1px solid #38BDF8' : '1px solid #334155',
                background: mapMode === 'route' ? 'rgba(56, 189, 248, 0.2)' : '#0F172A',
                color: mapMode === 'route' ? '#7DD3FC' : '#CBD5E1',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🛣️ Route
            </button>
            <button
              type="button"
              onClick={() => {
                setMapMode('venue');
                setShowMap(true);
              }}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: mapMode === 'venue' ? '1px solid #F97316' : '1px solid #334155',
                background: mapMode === 'venue' ? 'rgba(249, 115, 22, 0.18)' : '#0F172A',
                color: mapMode === 'venue' ? '#FDBA74' : '#CBD5E1',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              📍 Pin
            </button>
            <button
              type="button"
              onClick={() => {
                setMapMode('area');
                setShowMap(true);
              }}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: mapMode === 'area' ? '1px solid #10B981' : '1px solid #334155',
                background: mapMode === 'area' ? 'rgba(16, 185, 129, 0.18)' : '#0F172A',
                color: mapMode === 'area' ? '#6EE7B7' : '#CBD5E1',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🏙️ Area
            </button>
            <button
              type="button"
              onClick={() => setMapTheme((t) => (t === 'warm' ? 'night' : t === 'night' ? 'classic' : 'warm'))}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid rgba(242, 237, 227, 0.2)',
                background: 'rgba(255, 252, 246, 0.08)',
                color: '#F2EDE3',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {mapTheme === 'night' ? '🌙 Night' : mapTheme === 'classic' ? '☀️ Classic' : '🎨 Warm'}
            </button>
            <button
              type="button"
              onClick={() => setMapLayer((l) => (l === 'k' ? 'm' : 'k'))}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#E2E8F0',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {mapLayer === 'k' ? '🗺️ Map' : '🛰️ Satellite'}
            </button>
            <button
              type="button"
              onClick={() => setMapExpanded((e) => !e)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#E2E8F0',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {mapExpanded ? '⤡ Compact' : '⤢ Expand'}
            </button>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: '#0F172A',
                color: '#E2E8F0',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
            <a
              href={mapOpenUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '6px 11px',
                borderRadius: 8,
                background: '#F97316',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Open Google Maps ↗
            </a>
          </div>

        {showMap && (
          <div className="vl-eat-map-split">
            {/* Left Route & Decision Sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Visual ○ From -> 📍 To Route Card */}
              <div style={{ padding: 12, borderRadius: 12, background: '#111522', border: '1px solid #262E45' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 16, paddingBottom: 18 }}>
                    <span style={{ width: 12, height: 12, borderRadius: '50%', border: '3px solid #38BDF8', background: '#0F172A', flexShrink: 0 }} />
                    <span style={{ width: 2, flex: 1, borderLeft: '2px dotted #475569', margin: '4px 0' }} />
                    <span style={{ fontSize: 14, lineHeight: 1, color: '#F97316', flexShrink: 0 }}>📍</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5, marginBottom: 4 }}>FROM (YOUR STARTING POINT)</div>
                      <div style={{ position: 'relative', width: '100%' }}>
                        <input
                          type="text"
                          autoComplete="off"
                          value={customLocInput}
                          onChange={(e) => setCustomLocInput(e.target.value)}
                          onBlur={() => setTimeout(() => setFromSuggOpen(false), 180)}
                          onKeyDown={(e) => {
                            if (fromSuggOpen && fromSuggs.length > 0) {
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setFromSuggIdx((idx) => (idx + 1) % fromSuggs.length);
                                return;
                              }
                              if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setFromSuggIdx((idx) => (idx - 1 + fromSuggs.length) % fromSuggs.length);
                                return;
                              }
                              if (e.key === 'Escape') {
                                setFromSuggOpen(false);
                                return;
                              }
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const picked = fromSuggs[fromSuggIdx] || fromSuggs[0];
                                if (picked) {
                                  skipFromSuggRef.current = true;
                                  setCustomLocInput(picked.label);
                                  setCustomLocLabel(picked.label);
                                  setUserCoords({
                                    lat: picked.lat,
                                    lng: picked.lng,
                                    city: picked.city,
                                    state: picked.state,
                                    zip: picked.zip,
                                    label: picked.label,
                                    source: 'custom',
                                  });
                                  setFromSuggOpen(false);
                                  setMapMode('route');
                                  setShowMap(true);
                                  setZipCode(picked.label);
                                  const nextCuis = cuisine !== 'all' && (venue === 'bar' || venue === 'market') ? 'all' : cuisine;
                                  if (nextCuis !== cuisine) setCuisine('all');
                                  fetchKitchens({
                                    zip: picked.label,
                                    cuis: nextCuis,
                                    preserveRoute: true,
                                    lat: picked.lat,
                                    lng: picked.lng,
                                  });
                                }
                                return;
                              }
                            }
                            if (e.key === 'Enter') applyCustomLocation();
                          }}
                          placeholder={originDisplayLabel ? `Detected: ${originDisplayLabel} (or type address)` : 'Type street address, landmark, or ZIP'}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '7px 10px',
                            borderRadius: 8,
                            border: '1px solid #334155',
                            background: '#0F172A',
                            color: '#F8FAFC',
                            fontSize: 12,
                            outline: 'none',
                          }}
                        />
                        {fromSuggOpen && fromSuggs.length > 0 && (
                          <div
                            style={{
                              position: 'absolute',
                              top: '100%',
                              left: 0,
                              right: 0,
                              marginTop: 4,
                              zIndex: 10120,
                              borderRadius: 10,
                              overflow: 'hidden',
                              maxHeight: 230,
                              overflowY: 'auto',
                              background: '#171512',
                              border: '1px solid rgba(212, 137, 94, 0.45)',
                              boxShadow: '0 14px 32px rgba(0,0,0,0.48)',
                            }}
                          >
                            {fromSuggs.map((s, idx) => (
                              <div
                                key={`${s.label}_${idx}`}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  skipFromSuggRef.current = true;
                                  setCustomLocInput(s.label);
                                  setCustomLocLabel(s.label);
                                  setUserCoords({
                                    lat: s.lat,
                                    lng: s.lng,
                                    city: s.city,
                                    state: s.state,
                                    zip: s.zip,
                                    label: s.label,
                                    source: 'custom',
                                  });
                                  setFromSuggOpen(false);
                                  setMapMode('route');
                                  setShowMap(true);
                                  setZipCode(s.label);
                                  const nextCuis = cuisine !== 'all' && (venue === 'bar' || venue === 'market') ? 'all' : cuisine;
                                  if (nextCuis !== cuisine) setCuisine('all');
                                  fetchKitchens({
                                    zip: s.label,
                                    cuis: nextCuis,
                                    preserveRoute: true,
                                    lat: s.lat,
                                    lng: s.lng,
                                  });
                                }}
                                style={{
                                  padding: '8px 10px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 8,
                                  borderBottom: idx < fromSuggs.length - 1 ? '1px solid rgba(148,163,184,0.14)' : 'none',
                                  background: idx === fromSuggIdx ? 'rgba(156, 67, 40, 0.34)' : 'transparent',
                                }}
                              >
                                <span style={{ fontSize: 12 }}>📍</span>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: 12, fontWeight: 700, color: '#F5F0E6' }}>{s.primary}</div>
                                  {s.secondary && <div style={{ fontSize: 10.5, color: '#CBD5E1' }}>{s.secondary}</div>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={locBusy}
                          onClick={applyCustomLocation}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 7,
                            border: 'none',
                            background: '#38BDF8',
                            color: '#082F49',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: locBusy ? 'wait' : 'pointer',
                          }}
                        >
                          {locBusy ? 'Locating…' : 'Set'}
                        </button>
                        <button
                          type="button"
                          disabled={geoBusy}
                          onClick={detectMyZip}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 7,
                            border: '1px solid rgba(56, 189, 248, 0.35)',
                            background: 'rgba(56, 189, 248, 0.12)',
                            color: '#7DD3FC',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: geoBusy ? 'wait' : 'pointer',
                          }}
                        >
                          🎯 Use GPS
                        </button>
                        {customLocLabel && (
                          <button
                            type="button"
                            onClick={clearCustomLocation}
                            style={{
                              padding: '5px 9px',
                              borderRadius: 7,
                              border: '1px solid #334155',
                              background: 'transparent',
                              color: '#94A3B8',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid #1E293B', paddingTop: 9 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5, marginBottom: 4 }}>TO (SELECTED FOOD PLACE)</div>
                      <select
                        value={activeKitchen?.id || ''}
                        onChange={(e) => {
                          const found = kitchens.find((item) => item.id === e.target.value);
                          if (found) selectKitchen(found, true);
                        }}
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          padding: '7px 10px',
                          borderRadius: 8,
                          border: '1px solid #334155',
                          background: '#0F172A',
                          color: '#F8FAFC',
                          fontSize: 12,
                          fontWeight: 700,
                          outline: 'none',
                        }}
                      >
                        {kitchens.length === 0 ? (
                          <option value="">No venues loaded</option>
                        ) : (
                          kitchens.slice(0, 40).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))
                        )}
                      </select>
                      <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, lineHeight: 1.35 }}>
                        {activeKitchen ? activeKitchen.address : 'Select any restaurant, bar, or market'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Travel Mode Strip */}
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    { id: 'driving', label: '🚗 Drive' },
                    { id: 'walking', label: '🚶 Walk' },
                    { id: 'bicycling', label: '🚴 Bike' },
                    { id: 'transit', label: '🚌 Transit' },
                  ] as const
                ).map((m) => {
                  const active = travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setTravelMode(m.id);
                        if (originStr && activeKitchen) setMapMode('route');
                      }}
                      style={{
                        flex: 1,
                        padding: '6px 4px',
                        borderRadius: 8,
                        border: active ? '1px solid #38BDF8' : '1px solid #334155',
                        background: active ? 'rgba(56, 189, 248, 0.16)' : '#0F172A',
                        color: active ? '#7DD3FC' : '#CBD5E1',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Big Distance & Time Card */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: activeDistInfo?.fromUser && activeDistInfo.miles > 45 ? 'rgba(245, 158, 11, 0.10)' : '#111522',
                  border: activeDistInfo?.fromUser && activeDistInfo.miles > 45 ? '1px solid rgba(245, 158, 11, 0.45)' : '1px solid #262E45',
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5 }}>DISTANCE &amp; TRAVEL ESTIMATE</div>
                <div style={{ fontSize: 17.5, fontWeight: 900, color: '#FFFFFF', marginTop: 3, lineHeight: 1.25 }}>
                  {activeDistInfo
                    ? `${fmtDist(activeDistInfo.miles)} · ${activeTravelText.split(' · ')[0]}`
                    : activeKitchen?.name || 'Select a venue'}
                </div>
                <div style={{ fontSize: 11.5, color: '#CBD5E1', marginTop: 4, lineHeight: 1.4 }}>
                  {activeDistInfo && activeDistInfo.fromUser
                    ? `From your location (${originDisplayLabel || 'detected'})${activeTravelText ? ` · ${activeTravelText}` : ''}`
                    : activeDistInfo
                      ? `From ${cleanZip || 'area'} center — enable GPS or enter address for exact distance`
                      : activeKitchen?.address || ''}
                </div>
                {activeDistInfo?.fromUser && activeDistInfo.miles > 45 && (
                  <div
                    style={{
                      display: 'inline-block',
                      marginTop: 7,
                      padding: '4px 8px',
                      borderRadius: 8,
                      background: 'rgba(245, 158, 11, 0.2)',
                      border: '1px solid rgba(245, 158, 11, 0.5)',
                      color: '#FCD34D',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    ⚠️ Far from your current location
                  </div>
                )}
              </div>

              {activeKitchen && (
                <>
                  <button
                    type="button"
                    onClick={() => startVoiceNav(activeKitchen)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'center',
                      padding: '10px 14px',
                      borderRadius: 11,
                      border: 'none',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🔊🚗 Visit Physically — Voice Directions
                  </button>

                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 11,
                      background: 'rgba(16, 185, 129, 0.10)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>🛵 ORDER BAZAAR DELIVERY</div>
                    <div style={{ fontSize: 11.5, color: '#E2E8F0', marginTop: 2, lineHeight: 1.35 }}>
                      {activeKitchen.time} · Free delivery $35+ · Pay via Stripe in menu panel
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Full-Height Branded Google Map Canvas */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  position: 'relative',
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: '1.5px solid rgba(242, 237, 227, 0.18)',
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35)',
                  background: '#141210',
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    zIndex: 4,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '5px 11px 5px 6px',
                    borderRadius: 999,
                    background: 'rgba(23, 21, 18, 0.90)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(212, 137, 94, 0.48)',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.38)',
                    color: '#F5F0E6',
                    fontSize: 10.5,
                    fontWeight: 800,
                    letterSpacing: 0.5,
                  }}
                >
                  <img
                    src="/brand/bazaar-logo.svg"
                    alt="Bazaar"
                    style={{ width: 20, height: 20, borderRadius: 5, display: 'block' }}
                  />
                  <span>BAZAAR</span>
                  <span style={{ width: 2, height: 11, background: '#9c4328', borderRadius: 999 }} />
                  <span style={{ color: '#F59E0B', fontSize: 9.5 }}>LIVE MAP</span>
                </div>
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    zIndex: 4,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 10px',
                    borderRadius: 999,
                    background: 'rgba(23, 21, 18, 0.88)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(110, 231, 183, 0.35)',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
                    color: '#6EE7B7',
                    fontSize: 10.5,
                    fontWeight: 800,
                    letterSpacing: 0.4,
                  }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                  <span>🧭 Bazaar Geo · Live</span>
                </div>
                <div
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    left: 10,
                    zIndex: 4,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 11px 5px 8px',
                    borderRadius: 999,
                    background: 'rgba(23, 21, 18, 0.88)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(242, 237, 227, 0.22)',
                    color: '#F2EDE3',
                    fontSize: 10,
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                  }}
                >
                  <img
                    src="/brand/bazaar-logo.svg"
                    alt=""
                    style={{ width: 15, height: 15, borderRadius: 4, display: 'block' }}
                  />
                  <span>Bazaar Verified Route · Turn-by-Turn &amp; Delivery</span>
                </div>
                <iframe
                  src={mapEmbedUrl}
                  title="Bazaar Eat Google Map"
                  style={{
                    width: '100%',
                    height: mapExpanded ? 680 : 480,
                    minHeight: 420,
                    border: 0,
                    background: '#141210',
                    flex: 1,
                    filter:
                      mapTheme === 'night'
                        ? 'invert(90%) hue-rotate(180deg) saturate(85%) contrast(96%)'
                        : mapTheme === 'warm'
                          ? 'sepia(15%) saturate(92%) contrast(103%) brightness(98%)'
                          : 'none',
                  }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div style={{ fontSize: 11, color: '#B8AFA0', marginTop: 6 }}>{mapQueryAndZoom.caption}</div>
            </div>
          </div>
        )}
      </div>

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
              const cardDist = calcDistanceInfo(k);
              const isCardFar = Boolean(cardDist && cardDist.fromUser && cardDist.miles > 45);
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
                    <div
                      style={{
                        position: 'absolute',
                        top: 9,
                        left: 9,
                        background: isCardFar ? 'rgba(146, 64, 14, 0.92)' : 'rgba(15, 23, 42, 0.84)',
                        color: '#FDE68A',
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: 999,
                      }}
                    >
                      ★ {k.rating.toFixed(1)} · {k.time}
                      {cardDist !== null
                        ? ` · ${fmtDist(cardDist.miles)} ${cardDist.fromUser ? 'from you' : 'from area'}`
                        : ''}
                    </div>
                    <div
                      style={{
                        position: 'absolute',
                        top: 9,
                        right: 9,
                        background: k.isPartner ? '#10B981' : k.venueType === 'bar' ? '#7C3AED' : k.venueType === 'market' ? '#0D9488' : '#EA580C',
                        color: k.isPartner ? '#042F2E' : '#FFFFFF',
                        fontSize: 10,
                        fontWeight: 900,
                        padding: '3px 8px',
                        borderRadius: 999,
                      }}
                    >
                      {k.isPartner ? '✓ PARTNER' : k.venueType === 'bar' ? '🍸 BAR' : k.venueType === 'market' ? '🛒 MARKET' : '🍽️ LOCAL'}
                    </div>
                  </div>

                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.25 }}>{k.name}</div>
                    <div style={{ fontSize: 11.5, color: '#FDBA74', fontWeight: 700 }}>{k.cuisine}</div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.35 }}>{k.address}</div>
                    <div style={{ fontSize: 11.5, color: '#CBD5E1', marginTop: 2 }}>
                      {k.menu.length} items · Top: {k.menu.slice(0, 2).map((m) => m.item).join(', ')}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 'auto', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectKitchen(k, true);
                        }}
                        style={{
                          padding: '8px 9px',
                          borderRadius: 9,
                          border: '1px solid #334155',
                          background: '#0F172A',
                          color: '#CBD5E1',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                        title="Pin on Google Map"
                      >
                        📍 Map
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startVoiceNav(k);
                        }}
                        style={{
                          padding: '8px 9px',
                          borderRadius: 9,
                          border: '1px solid #334155',
                          background: '#0F172A',
                          color: '#FDE68A',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                        title="Audible step-by-step voice directions"
                      >
                        🔊🚗 Go
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectKitchen(k);
                        }}
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: 'none',
                          background: isSelected ? '#F97316' : '#0F172A',
                          color: isSelected ? '#FFFFFF' : '#E2E8F0',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {isSelected ? '✓ Menu' : 'Order →'}
                      </button>
                      {k.orderUrl && /^https?:\/\//i.test(k.orderUrl) && (
                        <a
                          href={k.orderUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            padding: '8px 9px',
                            borderRadius: 9,
                            border: '1px solid #334155',
                            background: '#0F172A',
                            color: '#94A3B8',
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          ↗
                        </a>
                      )}
                    </div>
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#34D399', letterSpacing: 0.5 }}>ACTIVE KITCHEN MENU</div>
                  {activeDistInfo !== null && (
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: '#FDE68A' }}>
                      📍 {fmtDist(activeDistInfo.miles)} {activeDistInfo.fromUser ? 'from you' : 'from area'} ({activeTravelText})
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#FFFFFF', marginTop: 3 }}>{activeKitchen.name}</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  {activeKitchen.cuisine} · {activeKitchen.time} · Min {activeKitchen.min}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => startVoiceNav(activeKitchen)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0F172A',
                      color: '#FDE68A',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🔊🚗 Voice Directions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapMode('venue');
                      setShowMap(true);
                    }}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0F172A',
                      color: '#6EE7B7',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    📍 Pin on Map
                  </button>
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
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#34D399', marginTop: 4 }}>{formatMoney(Number(dish.numPrice) || 0)}</div>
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
                  <strong>{formatMoney(subtotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#CBD5E1' }}>
                  <span>Local Kitchen Delivery {subtotal >= 35 ? '(Free)' : ''}</span>
                  <strong style={{ color: subtotal >= 35 ? '#34D399' : '#CBD5E1' }}>
                    {subtotal === 0 ? formatMoney(0) : deliveryFee === 0 ? 'FREE' : formatMoney(deliveryFee)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
                  <span>Total</span>
                  <span>{formatMoney(grandTotal)}</span>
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
                    <div style={{ position: 'relative', width: '100%' }}>
                      <input
                        type="text"
                        autoComplete="off"
                        value={deliveryAddr}
                        onChange={(e) => setDeliveryAddr(e.target.value)}
                        onBlur={() => setTimeout(() => setAddrSuggOpen(false), 180)}
                        onKeyDown={(e) => {
                          if (addrSuggOpen && addrSuggs.length > 0) {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setAddrSuggIdx((idx) => (idx + 1) % addrSuggs.length);
                              return;
                            }
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setAddrSuggIdx((idx) => (idx - 1 + addrSuggs.length) % addrSuggs.length);
                              return;
                            }
                            if (e.key === 'Escape') {
                              setAddrSuggOpen(false);
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const picked = addrSuggs[addrSuggIdx] || addrSuggs[0];
                              if (picked) {
                                skipAddrSuggRef.current = true;
                                setDeliveryAddr(picked.label);
                                setAddrSuggOpen(false);
                              }
                            }
                          }
                        }}
                        placeholder="Delivery address (start typing to select)"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}
                      />
                      {addrSuggOpen && addrSuggs.length > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            marginTop: 4,
                            zIndex: 10120,
                            borderRadius: 10,
                            overflow: 'hidden',
                            maxHeight: 220,
                            overflowY: 'auto',
                            background: '#171512',
                            border: '1px solid rgba(212, 137, 94, 0.45)',
                            boxShadow: '0 14px 32px rgba(0,0,0,0.48)',
                          }}
                        >
                          {addrSuggs.map((s, idx) => (
                            <div
                              key={`${s.label}_${idx}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                skipAddrSuggRef.current = true;
                                setDeliveryAddr(s.label);
                                setAddrSuggOpen(false);
                              }}
                              style={{
                                padding: '8px 10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 8,
                                borderBottom: idx < addrSuggs.length - 1 ? '1px solid rgba(148,163,184,0.14)' : 'none',
                                background: idx === addrSuggIdx ? 'rgba(156, 67, 40, 0.34)' : 'transparent',
                              }}
                            >
                              <span style={{ fontSize: 12 }}>📍</span>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#F5F0E6' }}>{s.primary}</div>
                                {s.secondary && <div style={{ fontSize: 10.5, color: '#CBD5E1' }}>{s.secondary}</div>}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <input
                      type="tel"
                      value={deliveryPhone}
                      onChange={(e) => setDeliveryPhone(e.target.value)}
                      placeholder="Contact phone for driver"
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12.5 }}
                    />

                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: 'rgba(16, 185, 129, 0.10)',
                        border: '1px solid rgba(16, 185, 129, 0.28)',
                        color: '#6EE7B7',
                        fontSize: 11.5,
                        lineHeight: 1.35,
                      }}
                    >
                      🛵 <strong>Bazaar Delivery Included:</strong> Auto-dispatches after Stripe payment with live driver GPS map, chat &amp; calling.
                    </div>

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

      {/* Audible Turn-by-Turn Voice Navigation Modal */}
      {vnavOpen && vnavDest && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeVoiceNav();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10090,
            background: 'rgba(10, 14, 26, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: 580,
              maxWidth: '96vw',
              maxHeight: '92vh',
              borderRadius: 18,
              background: '#181D2D',
              border: '1px solid #334155',
              color: '#F8FAFC',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 24px 70px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* Bazaar Standalone Header */}
            <div style={{ padding: '16px 18px', background: 'linear-gradient(135deg, #171512, #25201a)', borderBottom: '2px solid #9c4328' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <img
                      src="/brand/bazaar-logo.svg"
                      alt="Bazaar Logo"
                      style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid rgba(245, 158, 11, 0.35)' }}
                    />
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        letterSpacing: 0.6,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(156, 67, 40, 0.28)',
                        border: '1px solid rgba(212, 137, 94, 0.45)',
                        color: '#F6E7D8',
                      }}
                    >
                      BAZAAR VOICE NAV
                    </span>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                    <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.6, color: '#6EE7B7', textTransform: 'uppercase' }}>
                      {vnavStatus}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.10)',
                        color: '#FDE68A',
                      }}
                    >
                      {vnavSummary}
                    </span>
                    {vnavRemainText && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 9px',
                          borderRadius: 999,
                          background: 'rgba(16, 185, 129, 0.18)',
                          border: '1px solid rgba(110, 231, 183, 0.3)',
                          color: '#6EE7B7',
                        }}
                      >
                        {vnavRemainText}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>{vnavDest.name}</div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{vnavDest.address}</div>
                </div>
                <button
                  type="button"
                  onClick={closeVoiceNav}
                  aria-label="Close voice navigation"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#1E293B',
                    color: '#F8FAFC',
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {(
                  [
                    { id: 'driving', label: '🚗 Drive' },
                    { id: 'walking', label: '🚶 Walk' },
                    { id: 'bicycling', label: '🚴 Bike' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => startVoiceNav(vnavDest, m.id)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 8,
                      border: vnavMode === m.id ? '1px solid #38BDF8' : '1px solid #334155',
                      background: vnavMode === m.id ? '#38BDF8' : '#181D2D',
                      color: vnavMode === m.id ? '#082F49' : '#CBD5E1',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Step Highlight */}
            <div style={{ padding: '14px 18px', background: '#111522', borderBottom: '1px solid #262E45' }}>
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(110, 231, 183, 0.35)',
                  color: '#6EE7B7',
                  borderRadius: 9,
                  padding: '6px 10px',
                  fontSize: 11.5,
                  fontWeight: 800,
                  marginBottom: 10,
                }}
              >
                {vnavLiveHint}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: 'rgba(56, 189, 248, 0.16)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 28,
                    flexShrink: 0,
                  }}
                >
                  {vnavSteps[vnavStepIdx]?.icon || '⬆️'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#38BDF8', letterSpacing: 0.6 }}>
                    {vnavSteps.length ? `STEP ${vnavStepIdx + 1} OF ${vnavSteps.length}` : 'PREPARING ROUTE'}
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 800, color: '#FFFFFF', marginTop: 3, lineHeight: 1.3 }}>
                    {vnavSteps[vnavStepIdx]?.instruction || `Calculating turn-by-turn directions to ${vnavDest.name}…`}
                  </div>
                  {vnavSteps[vnavStepIdx]?.distanceText && (
                    <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 3 }}>
                      {vnavSteps[vnavStepIdx].distanceText} · ~{vnavSteps[vnavStepIdx].durationMin} min
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
                <button
                  type="button"
                  disabled={!vnavSteps.length || vnavStepIdx === 0}
                  onClick={() => speakSingleVnavStep(vnavSteps, Math.max(0, vnavStepIdx - 1), '')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#0F172A',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⏮ Prev
                </button>
                <button
                  type="button"
                  disabled={!vnavSteps.length}
                  onClick={() => speakSingleVnavStep(vnavSteps, vnavStepIdx, '')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#0F172A',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🔊 Repeat
                </button>
                <button
                  type="button"
                  onClick={toggleVnavMute}
                  style={{
                    padding: '6px 11px',
                    borderRadius: 8,
                    border: 'none',
                    background: vnavMuted ? '#475569' : '#38BDF8',
                    color: vnavMuted ? '#F8FAFC' : '#082F49',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {vnavMuted ? '🔇 Voice Muted' : '🔊 Voice: ON'}
                </button>
                <button
                  type="button"
                  disabled={!vnavSteps.length || vnavStepIdx >= vnavSteps.length - 1}
                  onClick={() => speakSingleVnavStep(vnavSteps, Math.min(vnavSteps.length - 1, vnavStepIdx + 1), '')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#0F172A',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⏭ Next
                </button>
                <button
                  type="button"
                  onClick={toggleVnavGpsFollow}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: vnavGpsFollow ? '1px solid #10B981' : '1px solid #334155',
                    background: vnavGpsFollow ? 'rgba(16, 185, 129, 0.16)' : '#0F172A',
                    color: vnavGpsFollow ? '#6EE7B7' : '#CBD5E1',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {vnavGpsFollow ? '📡 Live GPS: ON' : '📡 Resume GPS'}
                </button>
              </div>
            </div>

            {/* Step List */}
            <div style={{ padding: '12px 18px', overflowY: 'auto', maxHeight: 240, display: 'flex', flexDirection: 'column', gap: 7, background: '#0F172A' }}>
              {vnavLoading ? (
                <div style={{ fontSize: 12.5, color: '#94A3B8', padding: '12px 0', textAlign: 'center' }}>
                  Calculating turn-by-turn road steps…
                </div>
              ) : vnavErr ? (
                <div style={{ fontSize: 12, color: '#FCA5A5', padding: '12px 0', textAlign: 'center' }}>{vnavErr}</div>
              ) : (
                vnavSteps.map((s, idx) => {
                  const active = idx === vnavStepIdx;
                  return (
                    <button
                      key={s.index}
                      type="button"
                      onClick={() => speakSingleVnavStep(vnavSteps, idx, '')}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '9px 11px',
                        borderRadius: 10,
                        border: active ? '1px solid #38BDF8' : '1px solid #262E45',
                        background: active ? 'rgba(56, 189, 248, 0.14)' : '#181D2D',
                        color: '#F8FAFC',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ fontSize: 17, lineHeight: 1.1 }}>{s.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                          {s.index}. {s.instruction}
                        </div>
                        {s.distanceText && (
                          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{s.distanceText}</div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '12px 18px', background: '#181D2D', borderTop: '1px solid #262E45', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <a
                href={`https://www.google.com/maps/dir/?api=1${originStr ? `&origin=${encodeURIComponent(originStr)}` : ''}&destination=${encodeURIComponent(
                  vnavDest.address !== vnavDest.name ? `${vnavDest.name}, ${vnavDest.address}` : vnavDest.name
                )}&travelmode=${encodeURIComponent(vnavMode)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '8px 13px',
                  borderRadius: 9,
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                🗺️ Open in Google Maps ↗
              </a>
              <button
                type="button"
                onClick={closeVoiceNav}
                style={{
                  padding: '8px 14px',
                  borderRadius: 9,
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  background: 'rgba(239, 68, 68, 0.18)',
                  color: '#FCA5A5',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🔇 Stop Voice &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Bazaar Delivery Tracker, Messaging & Calling Modal */}
      {delivModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDelivModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10095,
            background: 'rgba(10, 12, 18, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: 960,
              maxWidth: '97vw',
              maxHeight: '92vh',
              borderRadius: 18,
              background: '#181D2D',
              border: '1px solid rgba(212, 137, 94, 0.42)',
              color: '#F8FAFC',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 26px 75px rgba(0, 0, 0, 0.55)',
            }}
          >
            {/* Standalone Bazaar Logo Header */}
            <div
              style={{
                padding: '14px 18px',
                background: 'linear-gradient(135deg, #171512, #25201a)',
                borderBottom: '2px solid #9c4328',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src="/brand/bazaar-logo.svg"
                  alt="Bazaar Logo"
                  style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid rgba(245, 158, 11, 0.38)' }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        letterSpacing: 0.7,
                        padding: '2px 9px',
                        borderRadius: 999,
                        background: 'rgba(156, 67, 40, 0.32)',
                        border: '1px solid rgba(212, 137, 94, 0.45)',
                        color: '#F6E7D8',
                      }}
                    >
                      BAZAAR DELIVERY LIVE TRACKER
                    </span>
                    {delivBooking?.bookingCode && (
                      <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 800, color: '#FDE68A' }}>
                        {delivBooking.bookingCode}
                      </span>
                    )}
                    {delivBooking?.status && (
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(16, 185, 129, 0.18)',
                          color: '#6EE7B7',
                          textTransform: 'uppercase',
                        }}
                      >
                        {delivBooking.status.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                    {delivBooking
                      ? `${delivBooking.storeName} → ${delivBooking.deliveryAddress}`
                      : 'Track live Bazaar driver status, chat & call'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {delivCode && (
                  <button
                    type="button"
                    onClick={() => fetchDeliveryStatus(delivCode)}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0F172A',
                      color: '#E2E8F0',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ↻ Refresh
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDelivModalOpen(false)}
                  aria-label="Close delivery tracker"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#1E293B',
                    color: '#F8FAFC',
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Lookup Bar */}
            <div style={{ padding: '10px 18px', background: '#111522', borderBottom: '1px solid #262E45', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={delivLookup}
                onChange={(e) => setDelivLookup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLookupDelivery();
                }}
                placeholder="Booking Code (BZR-DEL-...), Order #, Email, or Phone"
                style={{
                  flex: 1,
                  minWidth: 210,
                  padding: '8px 11px',
                  borderRadius: 9,
                  border: '1px solid #334155',
                  background: '#0F172A',
                  color: '#F8FAFC',
                  fontSize: 12.5,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                disabled={delivBusy}
                onClick={handleLookupDelivery}
                style={{
                  padding: '8px 15px',
                  borderRadius: 9,
                  border: 'none',
                  background: '#9c4328',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: delivBusy ? 'wait' : 'pointer',
                }}
              >
                {delivBusy ? 'Searching…' : 'Find Delivery'}
              </button>
            </div>

            <div style={{ overflowY: 'auto', padding: '16px 18px', flex: 1 }}>
              {delivErr && (
                <div style={{ marginBottom: 12, padding: '9px 12px', borderRadius: 10, background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#FCA5A5', fontSize: 12.5 }}>
                  {delivErr}
                </div>
              )}

              {delivBooking ? (
                <>
                  {/* 5-step progress */}
                  <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
                    {[
                      { k: 'pending', label: '1. Paid & Dispatching' },
                      { k: 'assigned', label: '2. Driver Assigned' },
                      { k: 'picked_up', label: '3. Picked Up' },
                      { k: 'in_transit', label: '4. En Route' },
                      { k: 'delivered', label: '5. Delivered' },
                    ].map((stItem, idx) => {
                      const orderArr = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'];
                      const curIdx = Math.max(0, orderArr.indexOf(delivBooking.status || 'pending'));
                      const isDone = delivBooking.status === 'delivered' || idx < curIdx;
                      const isActive = idx === curIdx && delivBooking.status !== 'delivered';
                      return (
                        <div
                          key={stItem.k}
                          style={{
                            flex: 1,
                            minWidth: 110,
                            padding: '7px 10px',
                            borderRadius: 9,
                            border: isActive ? '1px solid #F59E0B' : isDone ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid #262E45',
                            background: isActive ? 'rgba(245, 158, 11, 0.16)' : isDone ? 'rgba(16, 185, 129, 0.15)' : '#111522',
                            color: isActive ? '#FDE68A' : isDone ? '#6EE7B7' : '#94A3B8',
                            fontSize: 11,
                            fontWeight: 800,
                            textAlign: 'center',
                          }}
                        >
                          {isDone ? '✓ ' : ''}
                          {stItem.label}
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14, alignItems: 'start' }}>
                    {/* Left: Map + Driver + Calling */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(212, 137, 94, 0.4)', background: '#0F172A' }}>
                        <div
                          style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            zIndex: 3,
                            padding: '4px 9px',
                            borderRadius: 999,
                            background: 'rgba(23, 21, 18, 0.90)',
                            border: '1px solid rgba(212, 137, 94, 0.45)',
                            color: '#F5F0E6',
                            fontSize: 10,
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            pointerEvents: 'none',
                          }}
                        >
                          <img src="/brand/bazaar-logo.svg" alt="" style={{ width: 15, height: 15, borderRadius: 4 }} />
                          <span>BAZAAR DELIVERY</span>
                        </div>
                        <iframe
                          title="Bazaar Delivery Live Driver Map"
                          src={`https://maps.google.com/maps?saddr=${encodeURIComponent(
                            delivBooking.driverLat != null && delivBooking.driverLng != null
                              ? `${delivBooking.driverLat},${delivBooking.driverLng}`
                              : delivBooking.pickupAddress || delivBooking.storeName
                          )}&daddr=${encodeURIComponent(
                            delivBooking.status === 'assigned' && delivBooking.driverLat != null
                              ? delivBooking.pickupAddress || delivBooking.storeName
                              : delivBooking.deliveryAddress
                          )}&dirflg=d&output=embed`}
                          style={{ width: '100%', height: 250, border: 0, display: 'block' }}
                          loading="lazy"
                        />
                      </div>

                      <div style={{ padding: 12, borderRadius: 12, background: '#111522', border: '1px solid #262E45', fontSize: 12, color: '#CBD5E1', lineHeight: 1.45 }}>
                        <div><strong>🍽️ Pickup:</strong> {delivBooking.storeName} — {delivBooking.pickupAddress}</div>
                        <div style={{ marginTop: 3 }}><strong>📍 Dropoff:</strong> {delivBooking.deliveryAddress}</div>
                        <div style={{ marginTop: 3 }}><strong>🥡 Items:</strong> {delivBooking.items}</div>
                        {delivBooking.etaMinutes && (
                          <div style={{ marginTop: 4, color: '#6EE7B7', fontWeight: 800 }}>
                            🛵 ~{delivBooking.etaMinutes} min ETA {delivBooking.driverLocationLabel ? `· ${delivBooking.driverLocationLabel}` : ''}
                          </div>
                        )}
                      </div>

                      <div style={{ padding: 12, borderRadius: 12, background: '#111522', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 800, color: '#FFFFFF' }}>
                            {delivBooking.driverName || 'Matching Bazaar Courier…'}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>
                            {delivBooking.driverVehicle || 'Verified Bazaar Delivery'} {delivBooking.driverPhone ? `· ${delivBooking.driverPhone}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                          {delivBooking.driverPhone && delivBooking.driverPhone.replace(/[^0-9+]/g, '').length >= 7 && (
                            <a
                              href={`tel:${delivBooking.driverPhone.replace(/[^0-9+]/g, '')}`}
                              style={{ padding: '7px 12px', borderRadius: 9, background: '#10B981', color: '#042F2E', fontSize: 12, fontWeight: 800, textDecoration: 'none' }}
                            >
                              📞 Call Driver
                            </a>
                          )}
                          {delivBooking.pickupPhone && delivBooking.pickupPhone.replace(/[^0-9+]/g, '').length >= 7 && (
                            <a
                              href={`tel:${delivBooking.pickupPhone.replace(/[^0-9+]/g, '')}`}
                              style={{ padding: '7px 12px', borderRadius: 9, border: '1px solid #334155', background: '#181D2D', color: '#E2E8F0', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
                            >
                              📞 Call Kitchen
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Customer <-> Driver Messaging */}
                    <div style={{ borderRadius: 12, background: '#111522', border: '1px solid #262E45', display: 'flex', flexDirection: 'column', height: 410, overflow: 'hidden' }}>
                      <div style={{ padding: '10px 13px', borderBottom: '1px solid #262E45', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 13 }}>💬 Message Your Driver</strong>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6EE7B7' }}>Live Thread</span>
                      </div>
                      <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {delivMsgs.length ? (
                          delivMsgs.map((m) => (
                            <div
                              key={m.id}
                              style={{
                                alignSelf: m.senderRole === 'customer' ? 'flex-end' : m.senderRole === 'driver' ? 'flex-start' : 'stretch',
                                maxWidth: m.senderRole === 'system' ? '100%' : '86%',
                                padding: '8px 11px',
                                borderRadius: 10,
                                background: m.senderRole === 'customer' ? '#9c4328' : m.senderRole === 'driver' ? '#1E293B' : 'rgba(255,255,255,0.05)',
                                color: '#F8FAFC',
                                fontSize: 12,
                                textAlign: m.senderRole === 'system' ? 'center' : 'left',
                              }}
                            >
                              {m.senderRole !== 'system' && (
                                <div style={{ fontSize: 10, fontWeight: 800, opacity: 0.78, marginBottom: 2 }}>{m.senderName}</div>
                              )}
                              <div>{m.body}</div>
                            </div>
                          ))
                        ) : (
                          <div style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', marginTop: 40 }}>
                            Message your Bazaar Delivery courier here.
                          </div>
                        )}
                      </div>
                      <div style={{ padding: '6px 10px', borderTop: '1px solid #262E45', display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {["I'm outside", 'Leave at door', 'Call on arrival'].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleSendDeliveryChat(chip)}
                            style={{ padding: '3px 9px', borderRadius: 999, border: '1px solid #334155', background: '#181D2D', color: '#E2E8F0', fontSize: 10.5, fontWeight: 600, cursor: 'pointer' }}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <div style={{ padding: '8px 10px', borderTop: '1px solid #262E45', display: 'flex', gap: 7 }}>
                        <input
                          type="text"
                          value={delivChatText}
                          onChange={(e) => setDelivChatText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSendDeliveryChat();
                          }}
                          placeholder="Message driver (gate code, notes…)"
                          style={{ flex: 1, padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 12, outline: 'none' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendDeliveryChat()}
                          style={{ padding: '8px 14px', borderRadius: 9, border: 'none', background: '#9c4328', color: '#FFFFFF', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ padding: '34px 16px', textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
                  Enter your Bazaar Delivery booking code (`BZR-DEL-...`), order number, email, or phone above — or place a Bazaar Eat order to automatically provision live Bazaar Delivery!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
