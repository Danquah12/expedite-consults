// Bazaar eBay-Style Delivery Date & Customs Policy Engine
// Calculates origin -> destination transit using business-day calendar (cutoff + weekends + federal holidays),
// USPS Zones 1-9 (via 5-digit ZIP coordinates + 3-digit prefix fallback), international shipping lanes,
// customs clearance buffers, and category/hazard policies.

const Stripe = require('stripe');
const courier = require('./_lib/courier');
const emailLib = require('./_lib/email');
const { _test: { hashPassword, verifyPassword, signSessionToken, verifySessionToken } } = require('./auth');
const { GLOBAL_CITY_HUBS, resolveGlobalPlace } = require('./_lib/global-places');

const _zipGeoCache = new Map();
const DRIVER_COOKIE_NAME = 'bzr_driver_session';
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COURIER_TIME_SURCHARGES = { asap: 5, '1hr': 3, '2hr': 2, sameday: 1, nextday: 0 };

// Representative US 3-digit ZIP prefix coordinates fallback when offline/timeout
const US_ZIP3_CENTROIDS = {
  '00': [18.47, -66.11, 'PR'], '01': [42.36, -71.06, 'MA'], '02': [42.36, -71.06, 'MA'],
  '03': [43.00, -71.50, 'NH'], '04': [43.66, -70.26, 'ME'], '05': [44.26, -72.58, 'VT'],
  '06': [41.76, -72.68, 'CT'], '07': [40.73, -74.17, 'NJ'], '08': [40.22, -74.76, 'NJ'],
  '10': [40.75, -73.99, 'NY'], '11': [40.68, -73.94, 'NY'], '12': [42.65, -73.76, 'NY'],
  '13': [43.05, -76.15, 'NY'], '14': [42.89, -78.88, 'NY'], '15': [40.44, -80.00, 'PA'],
  '17': [40.27, -76.89, 'PA'], '19': [39.95, -75.16, 'PA'], '20': [38.91, -77.04, 'DC/MD'],
  '21': [39.29, -76.61, 'MD'], '22': [38.80, -77.05, 'VA'], '23': [37.54, -77.44, 'VA'],
  '24': [37.27, -79.94, 'VA'], '27': [36.07, -79.79, 'NC'], '28': [35.23, -80.84, 'NC'],
  '29': [34.00, -81.03, 'SC'], '30': [33.75, -84.39, 'GA'], '31': [32.08, -81.10, 'GA'],
  '32': [30.33, -81.66, 'FL'], '33': [25.76, -80.19, 'FL'], '34': [27.95, -82.46, 'FL'],
  '35': [33.52, -86.80, 'AL'], '37': [36.16, -86.78, 'TN'], '38': [35.15, -90.05, 'TN'],
  '40': [38.25, -85.76, 'KY'], '43': [39.96, -83.00, 'OH'], '44': [41.50, -81.69, 'OH'],
  '46': [39.77, -86.16, 'IN'], '48': [42.33, -83.05, 'MI'], '50': [41.59, -93.62, 'IA'],
  '53': [43.04, -87.91, 'WI'], '55': [44.98, -93.27, 'MN'], '60': [41.88, -87.63, 'IL'],
  '63': [38.63, -90.20, 'MO'], '64': [39.10, -94.58, 'MO'], '70': [29.95, -90.07, 'LA'],
  '72': [34.75, -92.29, 'AR'], '73': [35.47, -97.52, 'OK'], '75': [32.78, -96.80, 'TX'],
  '77': [29.76, -95.37, 'TX'], '78': [29.42, -98.49, 'TX'], '80': [39.74, -104.99, 'CO'],
  '84': [40.76, -111.89, 'UT'], '85': [33.45, -112.07, 'AZ'], '89': [36.17, -115.14, 'NV'],
  '90': [34.05, -118.24, 'CA'], '91': [34.14, -118.14, 'CA'], '92': [32.72, -117.16, 'CA'],
  '94': [37.77, -122.42, 'CA'], '95': [38.58, -121.49, 'CA'], '96': [21.31, -157.86, 'HI'],
  '97': [45.52, -122.68, 'OR'], '98': [47.61, -122.33, 'WA'], '99': [61.22, -149.90, 'AK']
};

const DEST_COUNTRY_META = {
  US: { name: 'United States', region: 'NA', customsRequired: false },
  CA: { name: 'Canada', region: 'NA', customsDays: [1, 3], transitStd: [3, 5], transitExp: [1, 3], incoterm: 'DDU', dutyNote: 'Cross-border clearance (GST/HST & duty assessed at import)' },
  MX: { name: 'Mexico', region: 'NA', customsDays: [2, 4], transitStd: [4, 6], transitExp: [2, 3], incoterm: 'DDU', dutyNote: 'Mexican customs IVA & import clearance required' },
  GB: { name: 'United Kingdom', region: 'EU', customsDays: [0, 0], transitStd: [1, 3], transitExp: [1, 2], incoterm: 'DOMESTIC', dutyNote: 'UK Domestic London Hub dispatch — zero import delay' },
  AU: { name: 'Australia', region: 'APAC', customsDays: [0, 0], transitStd: [2, 4], transitExp: [1, 2], incoterm: 'DOMESTIC', dutyNote: 'Sydney APAC Hub dispatch — fast domestic transit' },
  GH: { name: 'Ghana', region: 'AF', customsDays: [0, 0], transitStd: [1, 3], transitExp: [1, 2], incoterm: 'DOMESTIC', dutyNote: 'Accra West Africa Hub dispatch — local courier & pickup' },
  NG: { name: 'Nigeria', region: 'AF', customsDays: [0, 0], transitStd: [1, 3], transitExp: [1, 2], incoterm: 'DOMESTIC', dutyNote: 'Lagos West Africa Hub dispatch — local courier & pickup' },
  INTL: { name: 'International', region: 'INTL', customsDays: [3, 5], transitStd: [6, 12], transitExp: [3, 6], incoterm: 'DDU', dutyNote: 'Destination country customs inspection & import fees apply' }
};

for (const [cc, h] of Object.entries(GLOBAL_CITY_HUBS)) {
  if (!DEST_COUNTRY_META[cc]) {
    DEST_COUNTRY_META[cc] = {
      name: h.name,
      region: h.region,
      customsDays: [0, 0],
      transitStd: [2, 4],
      transitExp: [1, 2],
      incoterm: 'DOMESTIC',
      dutyNote: `Regional ${h.region} Hub fulfillment (${h.primaryCity})`
    };
  }
}

const REGIONAL_HUB_ORIGINS = {
  EU: {
    dept: { hubLabel: 'Bazaar Europe Flagship Hub — Paris, FR', originCity: 'Paris, FR', originZip: '75009', originCountry: 'FR', regionCode: 'EU', lat: 48.8566, lng: 2.3522 },
    vitalroot: { hubLabel: 'Bazaar VitalRoot Europe Hub — London, UK', originCity: 'London, UK', originZip: 'W1F 8TE', originCountry: 'GB', regionCode: 'EU', lat: 51.5072, lng: -0.1276 },
    pantry: { hubLabel: 'Bazaar Global Roots Europe Hub — Paris, FR', originCity: 'Paris, FR', originZip: '75018', originCountry: 'FR', regionCode: 'EU', lat: 48.8919, lng: 2.3490 }
  },
  AF: {
    dept: { hubLabel: 'Bazaar Africa Flagship Hub — Accra, GH', originCity: 'Accra, GH', originZip: 'GA-183', originCountry: 'GH', regionCode: 'AF', lat: 5.6037, lng: -0.1870 },
    vitalroot: { hubLabel: 'Bazaar VitalRoot Africa Botanical Hub — Accra, GH', originCity: 'Accra, GH', originZip: 'GA-183', originCountry: 'GH', regionCode: 'AF', lat: 5.5600, lng: -0.1800 },
    pantry: { hubLabel: 'Bazaar Global Roots Africa Hub — Lagos, NG', originCity: 'Lagos, NG', originZip: '101241', originCountry: 'NG', regionCode: 'AF', lat: 6.5244, lng: 3.3792 }
  },
  ME: {
    dept: { hubLabel: 'Bazaar Middle East Hub — Dubai, AE', originCity: 'Dubai, AE', originZip: '00000', originCountry: 'AE', regionCode: 'ME', lat: 25.2048, lng: 55.2708 },
    vitalroot: { hubLabel: 'Bazaar VitalRoot Middle East Hub — Dubai, AE', originCity: 'Dubai, AE', originZip: '00000', originCountry: 'AE', regionCode: 'ME', lat: 25.2048, lng: 55.2708 },
    pantry: { hubLabel: 'Bazaar Global Roots Middle East Hub — Dubai, AE', originCity: 'Dubai, AE', originZip: '00000', originCountry: 'AE', regionCode: 'ME', lat: 25.2048, lng: 55.2708 }
  },
  APAC: {
    dept: { hubLabel: 'Bazaar Asia-Pacific Hub — Tokyo, JP', originCity: 'Tokyo, JP', originZip: '150-0002', originCountry: 'JP', regionCode: 'APAC', lat: 35.6762, lng: 139.6503 },
    vitalroot: { hubLabel: 'Bazaar VitalRoot APAC Hub — Singapore, SG', originCity: 'Singapore, SG', originZip: '238861', originCountry: 'SG', regionCode: 'APAC', lat: 1.3521, lng: 103.8198 },
    pantry: { hubLabel: 'Bazaar Global Roots APAC Hub — Tokyo, JP', originCity: 'Tokyo, JP', originZip: '169-0073', originCountry: 'JP', regionCode: 'APAC', lat: 35.7013, lng: 139.7003 }
  },
  LATAM: {
    dept: { hubLabel: 'Bazaar Latin America Hub — São Paulo, BR', originCity: 'São Paulo, BR', originZip: '01310-100', originCountry: 'BR', regionCode: 'LATAM', lat: -23.5505, lng: -46.6333 },
    vitalroot: { hubLabel: 'Bazaar VitalRoot LATAM Hub — São Paulo, BR', originCity: 'São Paulo, BR', originZip: '01310-100', originCountry: 'BR', regionCode: 'LATAM', lat: -23.5505, lng: -46.6333 },
    pantry: { hubLabel: 'Bazaar Global Roots LATAM Hub — Bogotá, CO', originCity: 'Bogotá, CO', originZip: '110221', originCountry: 'CO', regionCode: 'LATAM', lat: 4.7110, lng: -74.0721 }
  }
};

function resolveOriginProfile({ productId = '', cat = '', name = '', originCountry = '', originZip = '', destCountry = 'US' }) {
  const id = String(productId || '').toLowerCase();
  const c = String(cat || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  const dCc = String(destCountry || 'US').trim().toUpperCase();
  const dHub = GLOBAL_CITY_HUBS[dCc];
  const dReg = dHub?.region || 'NA';

  if (!originCountry && dCc !== 'US' && dHub) {
    if (dCc === 'CA') {
      return {
        hubLabel: `Bazaar Canada Hub — ${dHub.primaryCity}`,
        originCity: `${dHub.primaryCity}, CA`,
        originZip: dHub.postalSample,
        originCountry: 'CA',
        regionCode: 'NA',
        lat: dHub.lat,
        lng: dHub.lng,
        handlingDays: [1, 2],
        isMadeToOrder: false,
        shippingNote: 'Regional Canadian domestic warehouse'
      };
    }
    if (dCc === 'MX') {
      return {
        hubLabel: `Bazaar Mexico Hub — ${dHub.primaryCity}`,
        originCity: `${dHub.primaryCity}, MX`,
        originZip: dHub.postalSample,
        originCountry: 'MX',
        regionCode: 'NA',
        lat: dHub.lat,
        lng: dHub.lng,
        handlingDays: [1, 2],
        isMadeToOrder: false,
        shippingNote: 'Regional Mexico City warehouse'
      };
    }
    const regPack = REGIONAL_HUB_ORIGINS[dReg];
    if (regPack) {
      const slot = (id.startsWith('vr_') || c === 'vitalroot')
        ? regPack.vitalroot
        : ((id.startsWith('gr_') || c === 'pantry') ? regPack.pantry : regPack.dept);
      return {
        ...slot,
        handlingDays: [1, 2],
        isMadeToOrder: false,
        shippingNote: `Regional ${dReg} local fulfillment hub`
      };
    }
  }

  let profile = {
    hubLabel: 'Bazaar Mid-Atlantic Hub — Laurel, MD',
    originCity: 'Laurel, MD',
    originZip: '20707',
    originCountry: 'US',
    lat: 39.0993,
    lng: -76.8483,
    handlingDays: [1, 2],
    isMadeToOrder: false,
    shippingNote: 'In-stock fulfillment warehouse'
  };

  if (id.startsWith('st_keychron_') || id.startsWith('st_sharge_')) {
    profile = {
      hubLabel: 'Bazaar International Tech Hub — Hong Kong (HK)',
      originCity: 'Hong Kong',
      originZip: 'HKG',
      originCountry: 'HK',
      lat: 22.3193,
      lng: 114.1694,
      handlingDays: [2, 3],
      isMadeToOrder: false,
      shippingNote: 'Direct international tech fulfillment'
    };
  } else if (id.startsWith('st_satechi_') || id.startsWith('st_moft_') || id.startsWith('st_barefootdreams_')) {
    profile = {
      hubLabel: 'Bazaar West Coast Hub — San Diego, CA',
      originCity: 'San Diego, CA',
      originZip: '92101',
      originCountry: 'US',
      lat: 32.7157,
      lng: -117.1611,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'West Coast fulfillment center'
    };
  } else if (id.startsWith('st_skullcandy_') || id.startsWith('st_cotopaxi_')) {
    profile = {
      hubLabel: 'Bazaar Mountain Hub — Salt Lake City, UT',
      originCity: 'Salt Lake City, UT',
      originZip: '84101',
      originCountry: 'US',
      lat: 40.7608,
      lng: -111.8910,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Mountain region fulfillment hub'
    };
  } else if (id.startsWith('st_twinkly_') || id.startsWith('st_brooklinen_') || id.startsWith('st_homesick_')) {
    profile = {
      hubLabel: 'Bazaar Northeast Hub — New York, NY',
      originCity: 'New York, NY',
      originZip: '10001',
      originCountry: 'US',
      lat: 40.7506,
      lng: -73.9971,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Northeast fulfillment center'
    };
  } else if (id.startsWith('st_kingofchristmas_') || id.startsWith('st_thechristmaspalace_')) {
    profile = {
      hubLabel: 'Bazaar Central Holiday Hub — Dallas, TX',
      originCity: 'Dallas, TX',
      originZip: '75201',
      originCountry: 'US',
      lat: 32.7876,
      lng: -96.7985,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Seasonal central US hub'
    };
  } else if (id.startsWith('st_oldworldchristmas_') || id.startsWith('st_rumpl_') || id.startsWith('st_sundayafternoons_')) {
    profile = {
      hubLabel: 'Bazaar Pacific Northwest Hub — Portland, OR',
      originCity: 'Portland, OR',
      originZip: '97201',
      originCountry: 'US',
      lat: 45.5051,
      lng: -122.6750,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Pacific Northwest fulfillment hub'
    };
  } else if (id.startsWith('st_ororo_')) {
    profile = {
      hubLabel: 'Bazaar Midwest Hub — Kansas City, MO',
      originCity: 'Kansas City, MO',
      originZip: '64106',
      originCountry: 'US',
      lat: 39.0997,
      lng: -94.5786,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Central US winter gear hub'
    };
  } else if (id.startsWith('vr_') || c === 'vitalroot') {
    profile = {
      hubLabel: 'Bazaar Wellness Hub — Brevard, NC',
      originCity: 'Brevard, NC',
      originZip: '28712',
      originCountry: 'US',
      lat: 35.2334,
      lng: -82.7343,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Climate-controlled botanical warehouse'
    };
  } else if (id.startsWith('gr_') || c === 'pantry') {
    profile = {
      hubLabel: 'Bazaar Pantry Hub — Atlanta, GA',
      originCity: 'Atlanta, GA',
      originZip: '30340',
      originCountry: 'US',
      lat: 33.9025,
      lng: -84.2610,
      handlingDays: [1, 2],
      isMadeToOrder: false,
      shippingNote: 'Specialty food & spice warehouse'
    };
  } else if (id.startsWith('pf_live_') || id.startsWith('imppf')) {
    profile = {
      hubLabel: 'Bazaar Production Facility — Charlotte, NC',
      originCity: 'Charlotte, NC',
      originZip: '28208',
      originCountry: 'US',
      lat: 35.2271,
      lng: -80.8431,
      handlingDays: [2, 4],
      isMadeToOrder: true,
      shippingNote: 'Custom made-to-order production + quality inspection'
    };
  } else if (/keyboard|qmk/i.test(n) && c === 'tech') {
    profile = {
      hubLabel: 'Bazaar International Tech Hub — Hong Kong (HK)',
      originCity: 'Hong Kong',
      originZip: 'HKG',
      originCountry: 'HK',
      lat: 22.3193,
      lng: 114.1694,
      handlingDays: [2, 3],
      isMadeToOrder: false,
      shippingNote: 'Direct international tech fulfillment'
    };
  }

  if (originCountry) {
    profile.originCountry = String(originCountry).trim().toUpperCase();
  }
  if (originZip) {
    profile.originZip = String(originZip).trim();
  }
  return profile;
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function resolveUsZipGeo(zip) {
  const clean = String(zip || '').replace(/\D/g, '').slice(0, 5);
  if (!clean) {
    return { zip: '20707', city: 'Laurel', state: 'MD', lat: 39.0993, lng: -76.8483, source: 'default' };
  }
  if (_zipGeoCache.has(clean)) return _zipGeoCache.get(clean);

  try {
    const r = await fetch(`https://api.zippopotam.us/us/${clean}`, { signal: AbortSignal.timeout(2200) });
    if (r.ok) {
      const d = await r.json();
      const pl = Array.isArray(d.places) ? d.places[0] : null;
      if (pl) {
        const meta = {
          zip: clean,
          city: pl['place name'] || '',
          state: pl['state abbreviation'] || '',
          lat: parseFloat(pl.latitude),
          lng: parseFloat(pl.longitude),
          source: 'zippopotam'
        };
        if (!Number.isNaN(meta.lat) && !Number.isNaN(meta.lng)) {
          _zipGeoCache.set(clean, meta);
          return meta;
        }
      }
    }
  } catch (_) {}

  const p2 = clean.slice(0, 2);
  const hit = US_ZIP3_CENTROIDS[p2] || [39.8283, -98.5795, 'US'];
  const fallback = {
    zip: clean,
    city: hit[2] === 'DC/MD' ? 'Washington DC Metro' : `${hit[2]} Region`,
    state: hit[2],
    lat: hit[0],
    lng: hit[1],
    source: 'zip-prefix'
  };
  _zipGeoCache.set(clean, fallback);
  return fallback;
}

// Compute USPS domestic Zone (1-9) from miles + state
function computeUspsZone(distanceMiles, destState, destZip) {
  const z = String(destZip || '');
  if (/^(995|996|997|998|999|967|968|006|007|008|009)/.test(z) || ['AK', 'HI', 'PR', 'VI', 'GU'].includes(destState)) {
    return 9;
  }
  if (distanceMiles <= 50) return 1;
  if (distanceMiles <= 150) return 2;
  if (distanceMiles <= 300) return 3;
  if (distanceMiles <= 600) return 4;
  if (distanceMiles <= 1000) return 5;
  if (distanceMiles <= 1400) return 6;
  if (distanceMiles <= 1800) return 7;
  return 8;
}

function zoneToTransitDays(zone) {
  if (zone <= 2) return { std: [1, 2], exp: [1, 1] };
  if (zone <= 4) return { std: [2, 3], exp: [1, 2] };
  if (zone <= 6) return { std: [3, 4], exp: [2, 2] };
  if (zone <= 8) return { std: [4, 5], exp: [2, 3] };
  return { std: [5, 7], exp: [3, 4] };
}

function _isFederalHoliday(dateUtc) {
  const y = dateUtc.getUTCFullYear();
  const m = dateUtc.getUTCMonth() + 1;
  const d = dateUtc.getUTCDate();
  const dow = dateUtc.getUTCDay(); // 0=Sun..6=Sat

  if ((m === 1 && d === 1) || (m === 6 && d === 19) || (m === 7 && d === 4) || (m === 11 && d === 11) || (m === 12 && d === 25)) {
    return true;
  }
  // MLK Day (3rd Mon Jan)
  if (m === 1 && dow === 1 && d >= 15 && d <= 21) return true;
  // Presidents' Day (3rd Mon Feb)
  if (m === 2 && dow === 1 && d >= 15 && d <= 21) return true;
  // Memorial Day (last Mon May)
  if (m === 5 && dow === 1 && d >= 25) return true;
  // Labor Day (1st Mon Sep)
  if (m === 9 && dow === 1 && d <= 7) return true;
  // Thanksgiving (4th Thu Nov)
  if (m === 11 && dow === 4 && d >= 22 && d <= 28) return true;
  return false;
}

function addBusinessDays(startUtcDate, bizDays) {
  const cur = new Date(Date.UTC(
    startUtcDate.getUTCFullYear(),
    startUtcDate.getUTCMonth(),
    startUtcDate.getUTCDate()
  ));
  let added = 0;
  while (added < bizDays) {
    cur.setUTCDate(cur.getUTCDate() + 1);
    const dow = cur.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    if (_isFederalHoliday(cur)) continue;
    added++;
  }
  return cur;
}

function formatShortDate(dateUtc) {
  return dateUtc.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  });
}

function getEasternClock(nowDate = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hour12: false
  }).formatToParts(nowDate);
  const map = {};
  for (const p of parts) map[p.type] = parseInt(p.value, 10);
  const baseUtc = new Date(Date.UTC(map.year, map.month - 1, map.day));
  return { baseUtc, hour: map.hour === 24 ? 0 : map.hour };
}

async function computeDeliveryEstimate(params) {
  const productId = String(params.productId || '').trim();
  const cat = String(params.cat || '').trim().toLowerCase();
  const name = String(params.name || '').trim();
  const price = parseFloat(params.price || '0') || 0;
  const qty = Math.max(1, parseInt(params.qty || '1', 10) || 1);
  const destCountryRaw = String(params.destCountry || 'US').trim().toUpperCase();
  const destCountry = DEST_COUNTRY_META[destCountryRaw] ? destCountryRaw : 'INTL';
  const destZip = String(params.destZip || (destCountry === 'US' ? '20707' : '')).trim();

  const origin = resolveOriginProfile({
    productId,
    cat,
    name,
    originCountry: params.originCountry,
    originZip: params.originZip,
    destCountry
  });

  const destHub = GLOBAL_CITY_HUBS[destCountry];
  const isSameCountryOrRegion = (origin.originCountry === destCountry) || Boolean(origin.regionCode && destHub && origin.regionCode === destHub.region);
  const isDomesticUS = origin.originCountry === 'US' && destCountry === 'US';
  const combinedName = `${name} ${cat}`.toLowerCase();
  const hasLithiumBattery = /keyboard|headphone|earbud|headset|power bank|heated|battery|wireless|anc\b|controller/i.test(combinedName);
  const isOversizedHoliday = /christmas tree|flock tree|fir tree|\b[7-9]'|\b1[0-2]'/i.test(combinedName);
  const isConsumable = cat === 'pantry' || cat === 'vitalroot';

  let destLabel = '';
  let distanceMiles = null;
  let distanceKm = null;
  let distanceUnit = ['US', 'GB'].includes(destCountry) ? 'mi' : 'km';
  let zone = null;
  let stdTransit = [3, 5];
  let expTransit = [2, 3];
  let customsDays = [0, 0];
  let customsPolicy = {
    required: false,
    incoterm: 'DOMESTIC',
    badge: isDomesticUS ? 'Domestic US · $0 Customs' : `Regional ${destHub?.region || 'Local'} Fulfillment · $0 Customs`,
    summary: isDomesticUS
      ? 'Ships domestically inside the US — no customs clearance delays or import duties.'
      : `Dispatches from Bazaar regional ${destHub?.region || 'local'} hub — fast regional delivery with no customs delays.`
  };
  let carrierStandard = isDomesticUS ? 'USPS Ground Advantage' : 'Bazaar Regional Tracked Parcel';
  let carrierExpedited = isDomesticUS ? 'UPS 2nd Day Air' : 'Bazaar Express Local Courier';

  if (isDomesticUS) {
    const destGeo = await resolveUsZipGeo(destZip);
    destLabel = `${destGeo.city ? destGeo.city + ', ' + destGeo.state : 'US'} (${destGeo.zip})`;
    distanceMiles = Math.round(haversineMiles(origin.lat, origin.lng, destGeo.lat, destGeo.lng));
    distanceKm = Math.round(distanceMiles * 1.609344);
    zone = computeUspsZone(distanceMiles, destGeo.state, destGeo.zip);
    const zDays = zoneToTransitDays(zone);
    stdTransit = [...zDays.std];
    expTransit = [...zDays.exp];
    if (isOversizedHoliday) {
      carrierStandard = 'UPS Ground Freight';
      carrierExpedited = 'FedEx Express Saver';
      stdTransit = [stdTransit[0] + 1, stdTransit[1] + 2];
      expTransit = [expTransit[0] + 1, expTransit[1] + 1];
    } else if (hasLithiumBattery) {
      carrierStandard = 'USPS Ground Advantage (Hazmat UN3481 Compliant)';
      carrierExpedited = 'FedEx 2Day Air (IATA PI 967)';
    }
  } else if (isSameCountryOrRegion && destHub) {
    const destGeo = await resolveGlobalPlace({ postal: destZip, query: params.destCity || destHub.primaryCity, country: destCountry });
    destLabel = destGeo.label || `${destHub.primaryCity}, ${destHub.name}${destZip ? ' (' + destZip.toUpperCase() + ')' : ''}`;
    distanceMiles = Math.round(haversineMiles(origin.lat, origin.lng, destGeo.lat, destGeo.lng));
    distanceKm = Math.round(distanceMiles * 1.609344);
    stdTransit = distanceKm <= 120 ? [1, 2] : [2, 4];
    expTransit = [1, 2];
    customsDays = [0, 0];
  } else {
    // International lane (either HK->US import or US->International export)
    if (origin.originCountry !== 'US' && destCountry === 'US') {
      const destGeo = await resolveUsZipGeo(destZip);
      destLabel = `${destGeo.city ? destGeo.city + ', ' + destGeo.state : 'US'} (${destGeo.zip})`;
      distanceMiles = Math.round(haversineMiles(origin.lat, origin.lng, destGeo.lat, destGeo.lng));
      stdTransit = [5, 8];
      expTransit = [2, 4];
      customsDays = [2, 3];
      carrierStandard = 'International Air Parcel + USPS Final Mile';
      carrierExpedited = 'DHL Express Worldwide';
      customsPolicy = {
        required: true,
        incoterm: 'DDP',
        badge: 'International Import · Customs Cleared (+2–3 bd)',
        summary: 'Ships from Bazaar International Hub with US Customs pre-clearance (DDP). Standard Section 321 / import inspection adds 2–3 business days.'
      };
    } else {
      const cMeta = DEST_COUNTRY_META[destCountry] || DEST_COUNTRY_META.INTL;
      destLabel = `${cMeta.name}${destZip ? ' (' + destZip.toUpperCase() + ')' : ''}`;
      stdTransit = [...(cMeta.transitStd || [6, 10])];
      expTransit = [...(cMeta.transitExp || [3, 5])];
      customsDays = [...(cMeta.customsDays || [2, 4])];
      carrierStandard = 'USPS Priority Mail International';
      carrierExpedited = 'DHL Express International';
      customsPolicy = {
        required: true,
        incoterm: cMeta.incoterm || 'DDU',
        badge: `Customs Clearance (+${customsDays[0]}–${customsDays[1]} bd · ${cMeta.incoterm || 'DDU'})`,
        summary: `${cMeta.dutyNote}. Actual customs hold time varies by destination inspection.`
      };
    }
  }

  const specialNotices = [];
  if (hasLithiumBattery) {
    specialNotices.push('UN3481 Lithium-Ion compliance applies (labeled battery packaging)');
    if (!isDomesticUS && !isSameCountryOrRegion) {
      stdTransit[1] += 1;
    }
  }
  if (isOversizedHoliday) {
    specialNotices.push('Oversized seasonal parcel — routed via ground freight carrier');
  }
  if (isConsumable && !isDomesticUS && !isSameCountryOrRegion) {
    customsDays[0] += 1;
    customsDays[1] += 2;
    specialNotices.push('Agricultural / food & herbal customs inspection adds +1–2 business days');
  }

  // Order cutoff: 2:00 PM ET shifts dispatch to next business day
  const clock = getEasternClock();
  const afterCutoff = clock.hour >= 14;
  const dispatchStart = afterCutoff ? addBusinessDays(clock.baseUtc, 1) : clock.baseUtc;
  const cutoffNote = afterCutoff
    ? 'Ordered after 2:00 PM ET cutoff — handling starts next business day'
    : 'Same-day order window active (2:00 PM ET cutoff)';

  const orderTotal = price * qty;
  const isLocalTier = isDomesticUS || isSameCountryOrRegion;
  const stdCost = isLocalTier
    ? (isOversizedHoliday ? 14.99 : (orderTotal >= 75 ? 0 : 4.99))
    : (origin.originCountry !== 'US' && destCountry === 'US' ? (orderTotal >= 95 ? 0 : 8.99) : (isOversizedHoliday ? 49.99 : 24.99));
  const expCost = isLocalTier
    ? (isOversizedHoliday ? 29.99 : 14.99)
    : (origin.originCountry !== 'US' && destCountry === 'US' ? 22.99 : (isOversizedHoliday ? 79.99 : 44.99));

  const buildTier = (id, label, carrier, transitRange, cost) => {
    const minBiz = origin.handlingDays[0] + transitRange[0] + customsDays[0];
    const maxBiz = origin.handlingDays[1] + transitRange[1] + customsDays[1];
    const minDate = addBusinessDays(dispatchStart, minBiz);
    const maxDate = addBusinessDays(dispatchStart, maxBiz);
    return {
      id,
      label,
      carrier,
      cost,
      costLabel: cost === 0 ? 'FREE' : `$${cost.toFixed(2)}`,
      handlingDays: origin.handlingDays,
      transitDays: transitRange,
      customsDays,
      totalBusinessDays: [minBiz, maxBiz],
      minDateIso: minDate.toISOString().slice(0, 10),
      maxDateIso: maxDate.toISOString().slice(0, 10),
      windowLabel: `${formatShortDate(minDate)} – ${formatShortDate(maxDate)}`
    };
  };

  return {
    ok: true,
    origin: {
      hubLabel: origin.hubLabel,
      city: origin.originCity,
      zip: origin.originZip,
      country: origin.originCountry,
      isMadeToOrder: origin.isMadeToOrder,
      handlingDays: origin.handlingDays,
      shippingNote: origin.shippingNote
    },
    destination: {
      country: destCountry,
      zip: destZip,
      label: destLabel
    },
    routing: {
      isDomesticUS,
      isSameCountryOrRegion,
      zone,
      distanceMiles,
      distanceKm,
      distanceUnit,
      afterCutoff,
      cutoffNote
    },
    customsPolicy,
    specialNotices,
    options: {
      standard: buildTier('standard', 'Standard Tracked', carrierStandard, stdTransit, stdCost),
      expedited: buildTier('expedited', 'Expedited Express', carrierExpedited, expTransit, expCost)
    }
  };
}

function _readJson(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch (_) { return {}; }
  }
  return req.body;
}

function _parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function _isSecureReq(req) {
  return req.headers?.['x-forwarded-proto'] === 'https' || Boolean(process.env.VERCEL);
}

function _setDriverCookie(req, res, token) {
  const secureAttr = _isSecureReq(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${DRIVER_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secureAttr}`
  );
}

function _clearDriverCookie(req, res) {
  const secureAttr = _isSecureReq(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${DRIVER_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureAttr}`
  );
}

function _requireAdmin(req) {
  const cookies = _parseCookies(req);
  const session = verifySessionToken(cookies.bzr_session);
  if (!session) {
    return { ok: false, status: 401, error: 'Admin sign-in required.' };
  }
  if (session.role !== 'admin') {
    return { ok: false, status: 403, error: 'Admin authorization required.' };
  }
  return { ok: true, session };
}

async function _requireDriver(req) {
  const cookies = _parseCookies(req);
  const session = verifySessionToken(cookies[DRIVER_COOKIE_NAME]);
  if (!session || session.role !== 'driver') {
    return { ok: false, status: 401, error: 'Driver sign-in required.' };
  }
  const row = await courier.findDriverById(session.sub);
  if (!row) {
    return { ok: false, status: 401, error: 'Driver session expired or account not found.' };
  }
  return { ok: true, row, driver: courier.sanitizeDriver(row) };
}

function _getOrigin(req) {
  const originHeader = String(req.headers?.origin || '').trim();
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, '');
  }
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'bazaar-standalone.vercel.app').trim();
  const proto = String(req.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function _getStripe() {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return null;
  if (!globalThis._bzrCourierStripe || globalThis._bzrCourierStripeKey !== key) {
    globalThis._bzrCourierStripe = new Stripe(key);
    globalThis._bzrCourierStripeKey = key;
  }
  return globalThis._bzrCourierStripe;
}

function _extractZip(input) {
  const m = String(input || '').match(/\b(\d{5})\b/);
  return m ? m[1] : '';
}

function _validateDriverPassword(password) {
  const p = String(password || '');
  if (p.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

async function computeCourierQuote(pickupInput, deliveryInput, preferredTime = 'asap') {
  const pickupZip = _extractZip(pickupInput);
  const deliveryZip = _extractZip(deliveryInput);
  const timeKey = Object.prototype.hasOwnProperty.call(COURIER_TIME_SURCHARGES, String(preferredTime || '').toLowerCase())
    ? String(preferredTime).toLowerCase()
    : 'asap';
  const surcharge = COURIER_TIME_SURCHARGES[timeKey];

  let distanceMiles = 2.0;
  let routeSummary = '';
  let warning = '';

  if (pickupZip && deliveryZip) {
    const [geoA, geoB] = await Promise.all([resolveUsZipGeo(pickupZip), resolveUsZipGeo(deliveryZip)]);
    const rawMiles = pickupZip === deliveryZip ? 2.0 : haversineMiles(geoA.lat, geoA.lng, geoB.lat, geoB.lng);
    distanceMiles = Number(Math.max(1.0, rawMiles).toFixed(1));
    const labelA = geoA.city ? `${geoA.city}, ${geoA.state} (${pickupZip})` : pickupZip;
    const labelB = geoB.city ? `${geoB.city}, ${geoB.state} (${deliveryZip})` : deliveryZip;
    routeSummary = `${labelA} → ${labelB} · ${distanceMiles.toFixed(1)} mi`;
    if (distanceMiles > 60) {
      warning = 'Over 60 miles — please confirm local courier availability with dispatch.';
    }
  } else if (pickupZip || deliveryZip) {
    routeSummary = 'Enter both 5-digit ZIP codes for exact route distance';
  } else {
    routeSummary = 'Standard neighborhood base estimate (enter ZIP codes for exact miles)';
  }

  const deliveryFee = Number(Math.max(5.99, 3.99 + distanceMiles * 1.25 + surcharge).toFixed(2));
  return {
    ok: true,
    pickupZip,
    deliveryZip,
    preferredTime: timeKey,
    surcharge,
    distanceMiles,
    deliveryFee,
    routeSummary,
    warning
  };
}

async function _handleCourierGet(req, res, action) {
  if (action === 'courier_health') {
    let dbReady = false;
    let dbError = '';
    if (courier.isCourierDbConfigured()) {
      try {
        await courier.ensureCourierTables();
        dbReady = true;
      } catch (err) {
        dbError = err.message || 'DB initialization failed';
      }
    }
    return res.status(200).json({
      ok: true,
      db_configured: courier.isCourierDbConfigured(),
      db_ready: dbReady,
      ...(dbError ? { db_error: dbError } : {}),
      email_configured: emailLib.isEmailConfigured(),
      stripe_configured: Boolean((process.env.STRIPE_SECRET_KEY || '').trim())
    });
  }

  if (action === 'courier_quote') {
    const quote = await computeCourierQuote(req.query?.pickup || '', req.query?.delivery || '', req.query?.time || 'asap');
    return res.status(200).json(quote);
  }

  if (action === 'courier_track') {
    const bookingCode = String(req.query?.bookingCode || '').trim();
    const email = String(req.query?.email || '').trim();
    const phone = String(req.query?.phone || '').trim();
    const name = String(req.query?.name || '').trim();
    const phoneDigits = phone.replace(/\D/g, '');
    if (!bookingCode && !email && phoneDigits.length < 7 && name.length < 3) {
      return res.status(400).json({
        ok: false,
        error: 'Enter a confirmation code, email, phone number (7+ digits), or full name (3+ chars).'
      });
    }
    const bookings = await courier.searchBookings({ bookingCode, email, phone, name, limit: 25 });
    return res.status(200).json({ ok: true, bookings });
  }

  if (action === 'courier_messages') {
    const bookingCode = String(req.query?.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) {
      return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    }
    const [booking, messages] = await Promise.all([
      courier.getBookingByCode(bookingCode),
      courier.listBookingMessages(bookingCode, 80)
    ]);
    if (!booking) {
      return res.status(404).json({ ok: false, error: 'Delivery booking not found.' });
    }
    return res.status(200).json({ ok: true, booking, messages });
  }

  if (action === 'courier_by_order') {
    const orderNumber = String(req.query?.orderNumber || '').trim();
    const stripeSessionId = String(req.query?.sessionId || req.query?.session_id || '').trim();
    if (!orderNumber && !stripeSessionId) {
      return res.status(400).json({ ok: false, error: 'Provide orderNumber or sessionId.' });
    }
    const booking = await courier.getBookingByOrderOrSession({ orderNumber, stripeSessionId });
    if (!booking) {
      return res.status(404).json({ ok: false, error: 'No Bazaar Delivery booking found for this order.' });
    }
    const messages = await courier.listBookingMessages(booking.bookingCode, 80);
    return res.status(200).json({ ok: true, booking, messages });
  }

  if (action === 'courier_verify_payment') {
    const stripe = _getStripe();
    if (!stripe) {
      return res.status(503).json({ ok: false, error: 'Stripe is not configured.' });
    }
    const sessionId = String(req.query?.session_id || '').trim();
    const bookingCode = String(req.query?.booking || '').trim().toUpperCase();
    if (!sessionId.startsWith('cs_') || !bookingCode) {
      return res.status(400).json({ ok: false, error: 'Missing Stripe session_id or booking code.' });
    }
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!session || session.payment_status !== 'paid') {
      return res.status(402).json({ ok: false, error: 'Courier payment has not completed yet.' });
    }
    const metaCode = String(session.client_reference_id || session.metadata?.booking_code || '').trim().toUpperCase();
    if (metaCode && metaCode !== bookingCode) {
      return res.status(400).json({ ok: false, error: 'Stripe session does not match booking code.' });
    }
    const updated = await courier.markBookingStripePaid(bookingCode, sessionId);
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    return res.status(200).json({ ok: true, booking: updated });
  }

  if (action === 'driver_me') {
    const cookies = _parseCookies(req);
    const session = verifySessionToken(cookies[DRIVER_COOKIE_NAME]);
    if (!session || session.role !== 'driver') {
      return res.status(200).json({ ok: true, authenticated: false, driver: null });
    }
    const row = await courier.findDriverById(session.sub);
    if (!row) {
      return res.status(200).json({ ok: true, authenticated: false, driver: null });
    }
    return res.status(200).json({ ok: true, authenticated: true, driver: courier.sanitizeDriver(row) });
  }

  if (action === 'driver_jobs') {
    const auth = await _requireDriver(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (auth.driver.status !== 'approved') {
      return res.status(200).json({
        ok: true,
        driver: auth.driver,
        approved: false,
        available: [],
        assigned: []
      });
    }
    const [available, assigned] = await Promise.all([
      courier.listAvailableBookings(50),
      courier.listDriverBookings(auth.driver.id, 50)
    ]);
    return res.status(200).json({ ok: true, driver: auth.driver, approved: true, available, assigned });
  }

  if (action === 'admin_overview') {
    const auth = _requireAdmin(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const [stats, bookings, drivers] = await Promise.all([
      courier.getAdminOverviewStats(),
      courier.listBookings({ status: String(req.query?.status || ''), limit: 120 }),
      courier.listDrivers(120)
    ]);
    return res.status(200).json({ ok: true, stats, bookings, drivers });
  }

  return res.status(400).json({ ok: false, error: 'Unsupported Delivery Hub GET action.' });
}

async function _handleCourierPost(req, res) {
  const body = _readJson(req);
  const action = String(body.action || '').trim().toLowerCase();

  if (action === 'courier_book') {
    const storeName = String(body.storeName || '').trim();
    const pickupAddress = String(body.pickupAddress || '').trim();
    const items = String(body.items || '').trim();
    const customerName = String(body.customerName || '').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const deliveryAddress = String(body.deliveryAddress || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const preferredTime = String(body.preferredTime || 'asap').trim().toLowerCase();
    const specialInstructions = String(body.specialInstructions || '').trim();

    if (!storeName || !pickupAddress || !items || !customerName || !deliveryAddress || !customerPhone) {
      return res.status(400).json({
        ok: false,
        error: 'Please fill in Store Name, Pickup Address, Items, Your Name, Delivery Address, and Phone.'
      });
    }
    if (customerEmail && !EMAIL_RE.test(customerEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }

    const quote = await computeCourierQuote(pickupAddress, deliveryAddress, preferredTime);
    const booking = await courier.createBooking({
      storeName,
      pickupAddress,
      pickupZip: quote.pickupZip,
      items,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      deliveryZip: quote.deliveryZip,
      preferredTime: quote.preferredTime,
      specialInstructions,
      distanceMiles: quote.distanceMiles,
      routeSummary: quote.routeSummary,
      deliveryFee: quote.deliveryFee
    });

    let ownerNotified = false;
    let customerNotified = false;
    if (emailLib.isEmailConfigured()) {
      try {
        await emailLib.sendCourierBookingOwnerAlert(booking);
        ownerNotified = true;
      } catch (err) {
        console.warn('[COURIER OWNER ALERT WARN]', err.message);
      }
      if (booking.customerEmail) {
        try {
          await emailLib.sendCourierBookingCustomerEmail(booking);
          customerNotified = true;
        } catch (err) {
          console.warn('[COURIER CUSTOMER EMAIL WARN]', err.message);
        }
      }
    }

    return res.status(200).json({
      ok: true,
      booking,
      ownerNotified,
      customerNotified
    });
  }

  if (action === 'courier_stripe_checkout') {
    const stripe = _getStripe();
    if (!stripe) {
      return res.status(503).json({ ok: false, error: 'Stripe checkout is not configured on this server.' });
    }
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    const booking = await courier.getBookingByCode(bookingCode);
    if (!booking) return res.status(404).json({ ok: false, error: 'Booking not found.' });
    if (booking.status === 'cancelled') {
      return res.status(400).json({ ok: false, error: 'Cancelled bookings cannot be paid.' });
    }
    if (booking.paymentStatus === 'paid_stripe') {
      return res.status(400).json({ ok: false, error: 'This booking has already been paid via Stripe.' });
    }

    const origin = _getOrigin(req);
    const unitCents = Math.max(50, Math.round(Number(booking.deliveryFee || 8.99) * 100));
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      ...(booking.customerEmail && EMAIL_RE.test(booking.customerEmail) ? { customer_email: booking.customerEmail } : {}),
      client_reference_id: booking.bookingCode,
      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: unitCents,
          product_data: {
            name: `Bazaar Local Courier (${booking.bookingCode})`,
            description: `${booking.storeName} → ${booking.deliveryAddress}`.slice(0, 200)
          }
        },
        quantity: 1
      }],
      metadata: {
        type: 'courier_booking',
        booking_code: booking.bookingCode,
        store_name: booking.storeName.slice(0, 100)
      },
      success_url: `${origin}/?courier_checkout=success&booking=${encodeURIComponent(booking.bookingCode)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?courier_checkout=cancelled&booking=${encodeURIComponent(booking.bookingCode)}`
    });
    return res.status(200).json({ ok: true, url: session.url, sessionId: session.id });
  }

  if (action === 'courier_authorize_payout') {
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    const result = await courier.authorizeBookingPayout(bookingCode);
    if (!result.ok) return res.status(result.status || 400).json({ ok: false, error: result.error });
    return res.status(200).json({ ok: true, booking: result.booking });
  }

  if (action === 'courier_report_issue') {
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    const reason = String(body.reason || '').trim();
    if (!bookingCode || reason.length < 4) {
      return res.status(400).json({ ok: false, error: 'Provide bookingCode and a brief description (at least 4 characters).' });
    }
    const existing = await courier.getBookingByCode(bookingCode);
    if (!existing) return res.status(404).json({ ok: false, error: 'Booking not found.' });
    const updated = await courier.reportBookingIssue(bookingCode, reason);
    if (emailLib.isEmailConfigured()) {
      try {
        await emailLib.sendCourierIssueAlert(updated, reason);
      } catch (err) {
        console.warn('[COURIER ISSUE EMAIL WARN]', err.message);
      }
    }
    return res.status(200).json({ ok: true, booking: updated });
  }

  if (action === 'driver_register') {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim();
    const serviceZip = String(body.serviceZip || '').replace(/\D/g, '').slice(0, 5);
    const vehicleType = String(body.vehicleType || '').trim().toLowerCase();
    const vehicleDetails = String(body.vehicleDetails || '').trim();
    const licenseState = String(body.licenseState || '').trim().toUpperCase();
    const insuranceProvider = String(body.insuranceProvider || '').trim();
    const consentBackground = Boolean(body.consentBackground);
    const consentMvr = Boolean(body.consentMvr);
    const consentAge = Boolean(body.consentAge);
    const consentTerms = Boolean(body.consentTerms);

    if (!fullName || !email || !phone || serviceZip.length !== 5 || !vehicleType || !licenseState || !insuranceProvider) {
      return res.status(400).json({
        ok: false,
        error: 'Complete all driver fields including 5-digit Service ZIP, Vehicle Type, License State, and Insurance Provider.'
      });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ ok: false, error: 'Enter a valid driver email address.' });
    }
    const pwErr = _validateDriverPassword(password);
    if (pwErr) return res.status(400).json({ ok: false, error: pwErr });
    if (!consentBackground || !consentMvr || !consentAge || !consentTerms) {
      return res.status(400).json({
        ok: false,
        error: 'All four verification and consent checkboxes must be checked to submit.'
      });
    }

    const existing = await courier.findDriverByEmail(email);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'A driver account already exists with this email. Sign in instead.' });
    }

    const driver = await courier.createDriver({
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      serviceZip,
      vehicleType,
      vehicleDetails,
      licenseState,
      insuranceProvider,
      consentBackground,
      consentMvr,
      consentAge,
      consentTerms,
      status: 'pending_approval'
    });

    const token = signSessionToken({ sub: driver.id, role: 'driver', email: driver.email });
    _setDriverCookie(req, res, token);

    if (emailLib.isEmailConfigured()) {
      try {
        await emailLib.sendDriverRegistrationOwnerAlert(driver);
      } catch (err) {
        console.warn('[DRIVER REG ALERT WARN]', err.message);
      }
    }

    return res.status(200).json({
      ok: true,
      driver,
      message: 'Application submitted! An Admin will review your details and approve your account.'
    });
  }

  if (action === 'driver_login') {
    const email = String(body.email || body.identifier || '').trim();
    const password = String(body.password || '');
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Enter your driver email and password.' });
    }
    const row = await courier.findDriverByEmail(email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Invalid driver email or password.' });
    }
    const driver = courier.sanitizeDriver(row);
    const token = signSessionToken({ sub: driver.id, role: 'driver', email: driver.email });
    _setDriverCookie(req, res, token);
    return res.status(200).json({ ok: true, driver });
  }

  if (action === 'driver_logout') {
    _clearDriverCookie(req, res);
    return res.status(200).json({ ok: true });
  }

  if (action === 'driver_availability') {
    const auth = await _requireDriver(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (auth.driver.status !== 'approved') {
      return res.status(403).json({ ok: false, error: 'Approved driver status required to go online.' });
    }
    const driver = await courier.updateDriverAvailability(auth.driver.id, body.availability);
    return res.status(200).json({ ok: true, driver });
  }

  if (action === 'driver_accept') {
    const auth = await _requireDriver(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (auth.driver.status !== 'approved') {
      return res.status(403).json({ ok: false, error: 'Driver approval is required before accepting deliveries.' });
    }
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    const updated = await courier.acceptBookingAtomically(bookingCode, auth.driver);
    if (!updated) {
      return res.status(409).json({ ok: false, error: 'This booking is no longer available or was already accepted.' });
    }
    if (emailLib.isEmailConfigured() && updated.customerEmail) {
      try { await emailLib.sendCourierStatusUpdateEmail(updated); } catch (_) {}
    }
    try {
      await courier.addBookingMessage({
        bookingCode: updated.bookingCode,
        senderRole: 'system',
        senderName: 'Bazaar Dispatch',
        body: `🚗 Driver ${updated.driverName || 'Bazaar Driver'} accepted your delivery and is heading to ${updated.storeName || 'pickup'}.`
      });
    } catch (_) {}
    return res.status(200).json({ ok: true, booking: updated });
  }

  if (action === 'driver_update_status') {
    const auth = await _requireDriver(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (auth.driver.status !== 'approved') {
      return res.status(403).json({ ok: false, error: 'Approved driver status required.' });
    }
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    const status = String(body.status || '').trim().toLowerCase();
    if (!bookingCode || !status) return res.status(400).json({ ok: false, error: 'Missing bookingCode or status.' });
    const result = await courier.updateBookingByDriver(bookingCode, auth.driver.id, status);
    if (!result.ok) return res.status(result.status || 400).json({ ok: false, error: result.error });
    if (emailLib.isEmailConfigured() && result.booking?.customerEmail) {
      try { await emailLib.sendCourierStatusUpdateEmail(result.booking); } catch (_) {}
    }
    try {
      const statusMsgMap = {
        picked_up: `🥡 ${result.booking.driverName || 'Driver'} picked up your food from ${result.booking.storeName || 'the kitchen'} and is heading out.`,
        in_transit: `🛣️ ${result.booking.driverName || 'Driver'} is in transit to your delivery address.`,
        delivered: `✅ Delivered by ${result.booking.driverName || 'Bazaar Driver'}! Enjoy your order.`,
        pending: `ℹ️ Delivery returned to Bazaar Dispatch queue.`
      };
      if (statusMsgMap[status]) {
        await courier.addBookingMessage({
          bookingCode: result.booking.bookingCode,
          senderRole: 'system',
          senderName: 'Bazaar Dispatch',
          body: statusMsgMap[status]
        });
      }
    } catch (_) {}
    return res.status(200).json({ ok: true, booking: result.booking });
  }

  if (action === 'driver_ping_location') {
    const auth = await _requireDriver(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (auth.driver.status !== 'approved') {
      return res.status(403).json({ ok: false, error: 'Approved driver status required.' });
    }
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const heading = body.heading != null ? Number(body.heading) : null;
    const locationLabel = String(body.locationLabel || '').trim();
    if (!bookingCode || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ ok: false, error: 'Provide bookingCode and finite lat/lng coordinates.' });
    }
    const updated = await courier.updateDriverLocation(bookingCode, auth.driver.id, {
      lat,
      lng,
      heading,
      locationLabel
    });
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Assigned delivery booking not found for this driver.' });
    }
    return res.status(200).json({ ok: true, booking: updated });
  }

  if (action === 'courier_send_message') {
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    const text = String(body.body || body.message || '').trim();
    const rawRole = String(body.senderRole || 'customer').trim().toLowerCase();
    if (!bookingCode || !text || text.length > 500) {
      return res.status(400).json({ ok: false, error: 'Provide bookingCode and a message (1–500 chars).' });
    }
    const booking = await courier.getBookingByCode(bookingCode);
    if (!booking) {
      return res.status(404).json({ ok: false, error: 'Delivery booking not found.' });
    }
    let senderRole = 'customer';
    let senderName = String(body.senderName || booking.customerName || 'Customer').trim().slice(0, 80);
    if (rawRole === 'driver') {
      const auth = await _requireDriver(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      if (booking.driverId && booking.driverId !== auth.driver.id) {
        return res.status(403).json({ ok: false, error: 'Only the assigned driver can message as driver on this job.' });
      }
      senderRole = 'driver';
      senderName = auth.driver.fullName || 'Bazaar Driver';
    }
    const msg = await courier.addBookingMessage({ bookingCode, senderRole, senderName, body: text });
    const messages = await courier.listBookingMessages(bookingCode, 80);
    return res.status(200).json({ ok: true, message: msg, messages });
  }

  if (action === 'admin_update_booking') {
    const auth = _requireAdmin(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    const updated = await courier.updateBookingByAdmin(bookingCode, {
      status: body.status,
      driverId: body.driverId,
      paymentStatus: body.paymentStatus,
      clearIssue: Boolean(body.clearIssue)
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Booking not found.' });
    if (emailLib.isEmailConfigured() && updated.customerEmail && ['assigned', 'picked_up', 'in_transit', 'delivered'].includes(updated.status)) {
      try { await emailLib.sendCourierStatusUpdateEmail(updated); } catch (_) {}
    }
    return res.status(200).json({ ok: true, booking: updated });
  }

  if (action === 'admin_update_driver') {
    const auth = _requireAdmin(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const driverId = String(body.driverId || '').trim();
    const status = String(body.status || '').trim().toLowerCase();
    if (!driverId || !status) return res.status(400).json({ ok: false, error: 'Missing driverId or status.' });
    const driver = await courier.updateDriverStatus(driverId, status);
    if (!driver) return res.status(404).json({ ok: false, error: 'Driver not found.' });
    return res.status(200).json({ ok: true, driver });
  }

  if (action === 'admin_create_driver') {
    const auth = _requireAdmin(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim();
    const serviceZip = String(body.serviceZip || '').replace(/\D/g, '').slice(0, 5);
    const vehicleType = String(body.vehicleType || 'car').trim().toLowerCase();
    const vehicleDetails = String(body.vehicleDetails || '').trim();
    const insuranceProvider = String(body.insuranceProvider || 'Verified Coverage').trim();

    if (!fullName || !EMAIL_RE.test(email) || !phone) {
      return res.status(400).json({ ok: false, error: 'Provide Full Name, valid Email, and Phone.' });
    }
    const pwErr = _validateDriverPassword(password);
    if (pwErr) return res.status(400).json({ ok: false, error: pwErr });
    const existing = await courier.findDriverByEmail(email);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'A driver already exists with that email.' });
    }
    const driver = await courier.createDriver({
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      serviceZip: serviceZip || '20724',
      vehicleType,
      vehicleDetails,
      licenseState: String(body.licenseState || 'MD').trim().toUpperCase(),
      insuranceProvider,
      consentBackground: true,
      consentMvr: true,
      consentAge: true,
      consentTerms: true,
      status: 'approved'
    });
    return res.status(200).json({ ok: true, driver });
  }

  if (action === 'admin_delete_booking') {
    const auth = _requireAdmin(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
    if (!bookingCode) return res.status(400).json({ ok: false, error: 'Missing bookingCode.' });
    const deleted = await courier.deleteBooking(bookingCode);
    if (!deleted) return res.status(404).json({ ok: false, error: 'Booking not found.' });
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ ok: false, error: 'Unsupported Delivery Hub POST action.' });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const action = String(req.query?.action || '').trim().toLowerCase();
      if (!action || action === 'estimate') {
        const estimate = await computeDeliveryEstimate(req.query || {});
        return res.status(200).json(estimate);
      }
      return await _handleCourierGet(req, res, action);
    }

    if (req.method === 'POST') {
      return await _handleCourierPost(req, res);
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('[BAZAAR DELIVERY HUB / ESTIMATE ERROR]', err);
    return res.status(500).json({ ok: false, error: err.message || 'Unable to process request' });
  }
};

module.exports.computeDeliveryEstimate = computeDeliveryEstimate;
module.exports.computeCourierQuote = computeCourierQuote;
