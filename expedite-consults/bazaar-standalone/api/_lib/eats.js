// Shared Bazaar Eat partner kitchens & menu catalog helper (used by Bazaar Eat API + VibeLoop).
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');
const {
  GLOBAL_CITY_HUBS,
  resolveGlobalPlace,
  formatDistance
} = require('./global-places');

globalThis._bzrEatMem = globalThis._bzrEatMem || [];
globalThis._bzrZipLookupCache = globalThis._bzrZipLookupCache || new Map();
globalThis._bzrLocalVenuesCache = globalThis._bzrLocalVenuesCache || new Map();

const ZIP_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const LOCAL_VENUES_TTL_MS = 30 * 60 * 1000;
const OSM_UA = 'BazaarEat/1.0 (+https://bazaar-standalone.vercel.app)';

function haversineMiles(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every(n => typeof n === 'number' && !Number.isNaN(n) && n !== 0)) {
    return null;
  }
  const R = 3958.8;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

async function resolveUsZip(zip) {
  const cleanZip = String(zip || '').replace(/\D+/g, '').slice(0, 5);
  if (cleanZip.length !== 5) return null;

  const cached = globalThis._bzrZipLookupCache.get(cleanZip);
  if (cached && (Date.now() - cached.ts) < ZIP_CACHE_TTL_MS) {
    return cached.meta;
  }

  let meta = null;
  try {
    const res = await fetch(`https://api.zippopotam.us/us/${cleanZip}`, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
    });
    if (res.ok) {
      const data = await res.json();
      const pl = Array.isArray(data?.places) ? data.places[0] : null;
      if (pl && pl.latitude && pl.longitude) {
        meta = {
          zip: cleanZip,
          city: String(pl['place name'] || '').trim(),
          state: String(pl['state abbreviation'] || pl.state || '').trim(),
          lat: parseFloat(pl.latitude),
          lng: parseFloat(pl.longitude)
        };
      }
    }
  } catch (_) {}

  if (!meta) {
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(cleanZip)}&country=US&format=json&addressdetails=1&limit=1`;
      const res = await fetch(nomUrl, {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      if (res.ok) {
        const rows = await res.json();
        const hit = Array.isArray(rows) ? rows[0] : null;
        if (hit && hit.lat && hit.lon) {
          const addr = hit.address || {};
          meta = {
            zip: cleanZip,
            city: String(addr.city || addr.town || addr.village || addr.county || '').trim(),
            state: String(addr['ISO3166-2-lvl4'] || '').replace(/^US-/, '') || String(addr.state || '').trim(),
            lat: parseFloat(hit.lat),
            lng: parseFloat(hit.lon)
          };
        }
      }
    } catch (_) {}
  }

  if (meta && !Number.isNaN(meta.lat) && !Number.isNaN(meta.lng)) {
    globalThis._bzrZipLookupCache.set(cleanZip, { ts: Date.now(), meta });
    return meta;
  }
  return null;
}

function _getDbUrl() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getDbUrl();
    if (!url) return null;
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

const RAW_EAT_KITCHENS = [
  {
    name: 'Naked Lunch Organic Kitchen',
    lat: 39.0558, lng: -77.1142,
    zip: ['20852', '20850', '20814', '20910', '20902', '20724', '20707', '20708', '20001', '20009', '22201', '21201', '19103'],
    address: '5566 Randolph Rd, Rockville & Silver Spring Organic Market Hub, MD',
    cuisine: '100% Certified Organic Bowls & Cold-Pressed Juice Bar', type: 'organic', rating: 4.9,
    time: '15–30 min', min: '$0', phone: '(301) 816-4944',
    orderUrl: 'https://bazaar-standalone.vercel.app/?cat=organic',
    img: '🥗', verified: true,
    menu: [
      { item: 'All-Organic Sweet Potato, Kale & Lemon-Tahini Bowl', price: '$13', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80', desc: '100% Certified Organic garnet sweet potatoes, massaged Tuscan kale, sprouted quinoa, avocado & house lemon-tahini' },
      { item: 'Sustainable Wild Alaskan Salmon & Avocado Macro Bowl', price: '$17', img: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&q=80', desc: 'Seared MSC wild sockeye salmon over organic brown rice, cucumber ribbons, pickled ginger & toasted sesame' },
      { item: 'Naked Shiitake, Lion’s Mane & Red Miso Broth Bowl', price: '$14', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Scratch-simmered organic medicinal mushrooms, sea kelp, sprouted tofu & buckwheat noodles in unpasteurized red miso' },
      { item: 'Organic Black Bean, Roasted Squash & Guacamole Fiesta Bowl', price: '$13', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80', desc: 'Heirloom organic black beans, delicata winter squash, fresh pico, smashed Hass avocado & stone-ground corn strips' },
      { item: 'Cold-Pressed Emerald Celery, Kale & Spirulina Juice (16 oz)', price: '$9', img: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=800&q=80', desc: 'Pressed fresh daily from 100% organic celery, cucumber, Lacinato kale, Meyer lemon & ginger — zero added sugar' },
      { item: 'Raw Golden Turmeric, Ginger & Wildflower Honey Immunity Shot', price: '$5', img: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80', desc: 'Cold-pressed organic Peruvian ginger, curcumin-rich turmeric root, black pepper & raw pollinator-safe honey' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Silver Spring',
    lat: 39.0398, lng: -77.0072,
    zip: ['20910', '20902', '20903', '20904', '20905', '20906'],
    address: '11237 New Hampshire Ave, Silver Spring, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '25–40 min', min: '$0', phone: '301-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetcetera/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Smoky Nigerian party-style jollof with your choice of protein' },
      { item: 'Egusi Soup + Pounded Yam', price: '$18', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Ground melon seed soup cooked with assorted meat' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Spiced grilled beef skewers with suya spice & onions' },
      { item: 'Pepper Soup (Goat)', price: '$15', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Light peppery broth with goat meat & traditional spices' },
      { item: 'Fried Plantains', price: '$6', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Sweet ripe plantains, deep-fried to golden perfection' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Washington DC',
    lat: 38.9171, lng: -76.9993,
    zip: ['20001', '20002', '20003', '20004', '20005', '20009', '20010', '20011'],
    address: '2000 5th St NE, Washington, DC',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '20–35 min', min: '$0', phone: '202-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceterawashington/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Smoky Nigerian party-style jollof with your choice of protein' },
      { item: 'Egusi Soup + Eba', price: '$18', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Ground melon seed soup with cassava eba' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Spiced grilled skewers with suya pepper blend' },
      { item: 'Puff Puff', price: '$5', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Sweet West African fried dough balls' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Hyattsville',
    lat: 38.9493, lng: -76.8851,
    zip: ['20781', '20782', '20783', '20784', '20785'],
    address: '7463 Annapolis Rd, Landover Hills, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$0', phone: '301-000-0001',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceteraowingmills1/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Smoky jollof with choice of protein' },
      { item: 'Egusi Soup', price: '$18', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Traditional egusi with assorted meats' },
      { item: 'Suya', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Grilled beef suya skewers' }
    ]
  },
  {
    name: 'Pleroma Cuisine',
    lat: 39.0993, lng: -76.8483,
    zip: ['20707', '20708', '20706', '20770', '20771'],
    address: '952 4th Street, Laurel, MD 20707',
    cuisine: 'Nigerian / Cameroonian Fusion', type: 'african', rating: 4.9,
    time: '30–45 min', min: '$15', phone: '(240) 701-5854',
    orderUrl: 'https://www.pleromacuisine.net/shop/online-menu/BIHHK5N6DSADNRFLJZ7TVE54',
    img: '🥘', verified: true,
    menu: [
      { item: 'Achu (Cameroonian)', price: '$22', img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&q=80', desc: 'Traditional Cameroonian yellow soup with cocoyam fufu' },
      { item: 'Spicy Goat', price: '$24', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Slow-cooked spicy goat meat — rich bold flavors' },
      { item: 'Lamb Chops', price: '$28', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Grilled lamb chops with African herb seasoning' },
      { item: 'Lunch Special — Jollof Rice + Chicken Wings + Plantains', price: '$15', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Tue–Fri 12–3PM only' },
      { item: 'Pepper Soup', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Traditional pepper soup with choice of meat' }
    ]
  },
  {
    name: 'Little Lagos',
    lat: 33.8606, lng: -84.3070,
    zip: ['30345', '30341', '30329', '30306', '30324', '30319'],
    address: '3979 Buford Hwy Suite 112, Atlanta, GA 30345',
    cuisine: "ATL's #1 Nigerian Restaurant", type: 'african', rating: 4.8,
    time: '25–40 min', min: '$12', phone: '(404) 835-2465',
    orderUrl: 'https://littlelagosatl.com/order/',
    img: '🍲', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Classic Nigerian party jollof rice with choice of protein' },
      { item: 'Egusi Soup', price: '$17', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Creamy egusi with assorted meats — served with swallow' },
      { item: 'Fried Salmon Bites', price: '$13', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Crispy fried salmon with African spice rub' },
      { item: 'Chicken Stew', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Slow-cooked chicken in rich tomato & pepper stew' },
      { item: 'Goat Stew', price: '$19', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80', desc: 'Tender goat in rich Nigerian stew sauce' }
    ]
  },
  {
    name: 'Pass D Jollof',
    lat: 47.6001, lng: -122.3340,
    zip: ['98104', '98101', '98102', '98103', '98105', '98107', '98108', '98109'],
    address: '209 1st Ave S, Seattle, WA 98104',
    cuisine: 'Nigerian — All Halal', type: 'african', rating: 4.9,
    time: '20–35 min', min: '$0', phone: 'Contact via website',
    orderUrl: 'https://order.toasttab.com/online/pass-d-jollof-pioneer-square',
    img: '🫕', verified: true,
    menu: [
      { item: 'Signature Jollof Rice', price: '$15', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Authentic Nigerian jollof — slow-cooked in tomato & pepper sauce' },
      { item: 'Nigerian Stew', price: '$17', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Rich tomato-based stew with your choice of Halal protein' },
      { item: 'Pepper Soup', price: '$14', img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&q=80', desc: 'Spicy aromatic broth with West African spices' },
      { item: 'Puff Puff', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Nigerian fried dough — sweet & pillowy' },
      { item: 'Catering Platter (feeds 10)', price: '$120', img: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=800&q=80', desc: 'Full catering spread — order ahead via Toast' }
    ]
  },
  {
    name: 'Paradiz African Restaurant',
    lat: 36.2768, lng: -86.6789,
    zip: ['37115', '37072', '37076', '37066', '37013'],
    address: '1613 Comanche Run, Madison, TN 37115',
    cuisine: 'Pan-African / Nigerian', type: 'african', rating: 4.7,
    time: '30–45 min', min: '$12', phone: '(615) 602-4824',
    orderUrl: 'https://www.paradizafricanrestaurant.com/uvqdm3m5/paradiz-african-restaurant-madison-37115/order-online',
    img: '🍽️', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$13', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Rich Nigerian jollof with seasoned protein' },
      { item: 'Egusi Soup', price: '$16', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Ground melon seed soup — traditional & hearty' },
      { item: 'Suya', price: '$14', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Spiced skewered meat with suya pepper blend' },
      { item: 'Curry Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=800&q=80', desc: 'African-spiced curry chicken with rice' },
      { item: 'Grilled Tilapia', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Whole grilled tilapia with pepper sauce' }
    ]
  },
  {
    name: 'Jolloff Etcetera — Owings Mills',
    lat: 39.4310, lng: -76.7833,
    zip: ['21117', '21133', '21244', '21207', '21208'],
    address: '11316 Reisterstown Rd, Owings Mills, MD',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.8,
    time: '25–40 min', min: '$0', phone: '410-000-0000',
    orderUrl: 'https://weborder.swipeby.net/jolloffetceteraowingmills/app/home',
    img: '🍛', verified: true,
    menu: [
      { item: 'Party Jollof Rice', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Smoky Nigerian jollof with choice of protein' },
      { item: 'Egusi Soup + Fufu', price: '$18', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Creamy egusi with pounded yam or fufu' },
      { item: 'Suya Platter', price: '$16', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Grilled suya skewers — spicy & smoky' }
    ]
  },
  {
    name: 'Buka Restaurant',
    lat: 40.6828, lng: -73.9631,
    zip: ['11238', '11216', '11205', '11217', '10452', '10451', '10453', '10456', '10457', '10458', '10459', '10460'],
    address: '946 Fulton St, Brooklyn, NY 11238',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$15', phone: '(718) 230-0172',
    orderUrl: 'https://www.bukanyc.com/order-online',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice', price: '$16', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: "Smoky party jollof rice — NYC's best rated" },
      { item: 'Suya', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Charcoal-grilled beef suya with onions & spice' },
      { item: 'Egusi Soup', price: '$20', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Rich melon seed soup with assorted meats' },
      { item: 'Fried Plantain', price: '$8', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Sweet ripe plantains fried golden' }
    ]
  },
  {
    name: 'Finger Licking Bukateria',
    lat: 29.6744, lng: -95.5739,
    zip: ['77036', '77072', '77099', '77074', '77031', '77042', '77077'],
    address: '11210 Bissonnet St, Houston, TX 77099',
    cuisine: 'Nigerian / West African', type: 'african', rating: 4.6,
    time: '30–50 min', min: '$10', phone: '(832) 651-4802',
    orderUrl: 'https://www.toasttab.com/finger-licking-bukateria/v3',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice & Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Party-style jollof with grilled chicken' },
      { item: 'Pepper Soup', price: '$14', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Spicy goat pepper soup with yam' },
      { item: 'Fried Rice', price: '$14', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80', desc: 'Nigerian party fried rice' },
      { item: 'Puff Puff', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Sweet fried dough balls — classic snack' }
    ]
  },
  {
    name: 'Demera Ethiopian Restaurant',
    lat: 41.9693, lng: -87.6596,
    zip: ['60660', '60640', '60613', '60626', '60625', '60618', '60614'],
    address: '4801 N Broadway, Chicago, IL 60640',
    cuisine: 'Ethiopian / Eritrean', type: 'ethiopian', rating: 4.7,
    time: '25–40 min', min: '$12', phone: '(773) 334-8787',
    orderUrl: 'https://www.demeraethiopian.com/order',
    img: '🫕', verified: true,
    menu: [
      { item: 'Doro Wot', price: '$18', img: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80', desc: 'Spicy chicken stew slow-cooked in berbere sauce' },
      { item: 'Kitfo (Ethiopian Tartare)', price: '$20', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Prime lean beef seasoned with mitmita & spiced butter' },
      { item: 'Veggie Combo (6 items)', price: '$16', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80', desc: 'Misir wot, gomen, shiro, lentils, collard & injera' },
      { item: 'Injera Bread (extra)', price: '$3', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Traditional fermented teff flatbread' }
    ]
  },
  {
    name: 'Dukem Ethiopian Restaurant',
    lat: 38.9170, lng: -77.0273,
    zip: ['20009', '20001', '20010', '20011', '20002', '20003', '20005'],
    address: '1114 U St NW, Washington, DC 20009',
    cuisine: 'Ethiopian', type: 'ethiopian', rating: 4.6,
    time: '20–35 min', min: '$10', phone: '(202) 667-8735',
    orderUrl: 'https://www.dukemrestaurant.com/menu',
    img: '🫕', verified: true,
    menu: [
      { item: 'Doro Wot', price: '$17', img: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80', desc: 'Slow-cooked chicken in berbere, eggs, & onion sauce' },
      { item: 'Yebeg Tibs (Lamb)', price: '$19', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Sautéed lamb cubes with jalapeño, onion & rosemary' },
      { item: 'Veggie Sampler', price: '$15', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80', desc: '5 veggie dishes served on fresh injera' },
      { item: 'Ethiopian Coffee Ceremony', price: '$8', img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=800&q=80', desc: 'Traditional roasted & brewed Ethiopian coffee' }
    ]
  },
  {
    name: "Naomi's Garden Restaurant",
    lat: 25.8404, lng: -80.2072,
    zip: ['33127', '33137', '33150', '33142', '33136', '33132', '33128'],
    address: '650 NW 71st St, Miami, FL 33150',
    cuisine: 'Jamaican / Caribbean', type: 'caribbean', rating: 4.8,
    time: '25–40 min', min: '$10', phone: '(305) 456-8389',
    orderUrl: 'https://www.naomisgardenrestaurant.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Jerk Chicken', price: '$16', img: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=800&q=80', desc: 'Authentic Jamaican jerk chicken — slow-smoked & spicy' },
      { item: 'Oxtail Stew', price: '$22', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Tender braised oxtail in rich Caribbean sauce' },
      { item: 'Curry Goat', price: '$20', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=800&q=80', desc: 'Caribbean curry goat — island-style with rice & peas' },
      { item: 'Festival (Fried Dumplings)', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Sweet cornmeal dumplings fried golden' }
    ]
  },
  {
    name: 'Reggae Hut Cafe',
    lat: 29.7263, lng: -95.3771,
    zip: ['77004', '77003', '77002', '77006', '77021', '77019', '77098'],
    address: '4814 Almeda Rd, Houston, TX 77004',
    cuisine: 'Jamaican / Caribbean', type: 'caribbean', rating: 4.6,
    time: '25–35 min', min: '$0', phone: '(713) 520-7171',
    orderUrl: 'https://www.reggaehuthouston.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Jerk Chicken Platter', price: '$14', img: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=800&q=80', desc: 'Authentic jerk seasoning grilled to perfection' },
      { item: 'Brown Stew Chicken', price: '$13', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Savory brown-stewed chicken with rice & peas' },
      { item: 'Curry Shrimp', price: '$17', img: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=800&q=80', desc: 'Jumbo shrimp in Caribbean curry sauce' },
      { item: 'Plantain & Rice', price: '$5', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Sweet fried plantain with coconut rice' }
    ]
  },
  {
    name: 'Safari Restaurant',
    lat: 44.9480, lng: -93.2707,
    zip: ['55404', '55407', '55408', '55409', '55406', '55405', '55411', '55412'],
    address: '3010 4th Ave S, Minneapolis, MN 55408',
    cuisine: 'Somali / East African', type: 'african', rating: 4.7,
    time: '20–35 min', min: '$10', phone: '(612) 353-5341',
    orderUrl: 'https://www.safarirestaurantmn.com/order',
    img: '🥘', verified: true,
    menu: [
      { item: 'Goat Suqaar', price: '$15', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Diced goat sautéed with veggies & Somali spices' },
      { item: 'Chicken Suqaar', price: '$13', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Spiced chicken stir-fry with basmati rice' },
      { item: 'Sambusa (6pc)', price: '$8', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Crispy Somali samosa — spiced beef filling' },
      { item: 'Somali Chai Tea', price: '$4', img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=800&q=80', desc: 'Spiced chai with cardamom & cinnamon' }
    ]
  },
  {
    name: "Hoyo's Kitchen",
    lat: 39.9477, lng: -83.1031,
    zip: ['43211', '43219', '43224', '43229', '43231', '43213', '43227'],
    address: '3889 Sullivant Ave, Columbus, OH 43228',
    cuisine: 'Somali / East African', type: 'african', rating: 4.5,
    time: '25–40 min', min: '$10', phone: '(614) 683-0014',
    orderUrl: 'https://www.hoyoskitchen.com/order',
    img: '🥘', verified: true,
    menu: [
      { item: 'Bariis Iskukaris', price: '$14', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Somali spiced rice with raisins & choice of meat' },
      { item: 'Goat Hilib (Roasted)', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Slow-roasted goat with Somali spice blend' },
      { item: 'Canjeero (Somali Crepe)', price: '$6', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Spongy fermented crepe — like injera but sweeter' }
    ]
  },
  {
    name: 'Taptap Haitian Restaurant',
    lat: 39.9508, lng: -75.1687,
    zip: ['19104', '19103', '19102', '19130', '19121', '19143', '19146'],
    address: '132 S 17th St, Philadelphia, PA 19103',
    cuisine: 'Haitian', type: 'caribbean', rating: 4.6,
    time: '25–40 min', min: '$12', phone: '(215) 665-0600',
    orderUrl: 'https://www.taptaprestaurant.com/order',
    img: '🏝️', verified: true,
    menu: [
      { item: 'Griot (Fried Pork)', price: '$18', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Braised then fried pork cubes — Haitian classic' },
      { item: 'Legume (Haitian Stew)', price: '$16', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Hearty vegetable stew with eggplant, cabbage & spinach' },
      { item: 'Tasso (Fried Turkey)', price: '$17', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80', desc: 'Marinated fried turkey — spiced & crispy' },
      { item: 'Diri ak Djon Djon', price: '$10', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Black mushroom rice — signature Haitian dish' }
    ]
  },
  {
    name: 'The Hunger Tamer — Laurel',
    lat: 39.0928, lng: -76.8495,
    zip: ['20707', '20708', '20723', '20724', '20725', '20726'],
    address: '8730 Cherry Lane, Suite 4, Laurel, MD 20707',
    cuisine: 'Ghanaian / West African', type: 'african', rating: 4.7,
    time: '25–40 min', min: '$0', phone: '(240) 280-8220',
    orderUrl: 'https://thehungertamer.com',
    img: '🍛', verified: true,
    menu: [
      { item: 'Jollof Rice with Chicken', price: '$15', img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80', desc: 'Authentic smoky jollof rice with grilled chicken' },
      { item: 'Stewed Goat', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Slow-cooked goat in savory pepper sauce' },
      { item: 'Waakye with Fish', price: '$16', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Rice & beans with fried fish and shito' },
      { item: 'Fried Yam with Croaker', price: '$14', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Crispy fried yam served with seasoned fried croaker' },
      { item: 'Meat Pie', price: '$5', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Flaky pastry filled with seasoned beef' }
    ]
  },
  {
    name: 'Cape Coast Cuisine — Beltsville',
    lat: 39.0510, lng: -76.8980,
    zip: ['20705', '20704', '20782', '20783', '20740', '20741', '20742'],
    address: '4939 Harford Avenue, Beltsville, MD 20705',
    cuisine: 'Ghanaian / West African', type: 'african', rating: 4.6,
    time: '30–45 min', min: '$0', phone: '(301) 937-6200',
    orderUrl: 'https://www.clover.com/online-ordering/cape-coast-cuisine-beltsville',
    img: '🍛', verified: true,
    menu: [
      { item: 'Banku with Okra Soup', price: '$16', img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80', desc: 'Traditional fermented corn dough with rich okra stew' },
      { item: 'Fufu with Palm Nut Soup', price: '$18', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Pounded fufu with hearty palm nut soup & assorted meat' },
      { item: 'Fried Fish with Kenkey', price: '$15', img: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?w=800&q=80', desc: 'Whole fried fish served with traditional Ga kenkey' },
      { item: 'Grilled Tilapia', price: '$17', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Whole grilled tilapia with pepper sauce & banku' },
      { item: 'Kelewele', price: '$8', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Spicy fried plantain cubes — Ghanaian street food classic' },
      { item: 'Spinach & Egusi Stew', price: '$16', img: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80', desc: 'Rich melon seed stew with spinach and assorted proteins' }
    ]
  }
];

const DEFAULT_FOOD_IMG = 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80';

function _deriveVenueType(k) {
  const explicit = String(k.venueType || k.venue_type || '').trim().toLowerCase();
  if (explicit === 'bar' || explicit === 'market' || explicit === 'restaurant') return explicit;
  const rawType = String(k.type || '').trim().toLowerCase();
  if (rawType === 'bar' || rawType === 'pub' || rawType === 'lounge') return 'bar';
  if (rawType === 'market' || rawType === 'grocery' || rawType === 'supermarket') return 'market';
  return 'restaurant';
}

function _normalizeKitchen(k, idx = 0) {
  const slug = String(k.id || k.name || `kitchen_${idx}`).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const zipList = Array.isArray(k.zip)
    ? k.zip
    : String(k.zip || '').split(/[\s,;]+/).filter(Boolean);
  const countryCode = String(k.countryCode || k.country_code || 'US').trim().toUpperCase() || 'US';
  const cleanZips = [...new Set(zipList.map(z => {
    const s = String(z || '').trim();
    return countryCode === 'US' && /^\d{5}/.test(s) ? s.replace(/\D+/g, '').slice(0, 5) : s;
  }).filter(z => z.length >= 2))];
  const menu = (Array.isArray(k.menu) ? k.menu : []).map((m, mi) => {
    const numPrice = Number(m.numPrice ?? parseFloat(String(m.price || '0').replace(/[^0-9.]/g, ''))) || 14;
    const rawImg = String(m.img || '').trim();
    return {
      id: m.id || `eat_${slug}_${mi}`,
      item: String(m.item || 'House Special').slice(0, 120),
      price: String(m.price || `$${numPrice.toFixed(2).replace(/\.00$/, '')}`),
      numPrice,
      img: /^https?:\/\//i.test(rawImg) ? rawImg : DEFAULT_FOOD_IMG,
      desc: String(m.desc || 'Freshly prepared partner kitchen dish').slice(0, 240)
    };
  });
  const venueType = _deriveVenueType(k);
  const isPartner = k.isPartner !== false && k.source !== 'live_local';
  const distMi = k.distanceMi !== undefined && k.distanceMi !== null ? Number(k.distanceMi) : null;
  const distKm = k.distanceKm !== undefined && k.distanceKm !== null
    ? Number(k.distanceKm)
    : (distMi !== null ? Number((distMi * 1.609344).toFixed(1)) : null);
  return {
    id: slug,
    name: String(k.name || 'Bazaar Eat Partner Kitchen').slice(0, 120),
    lat: Number(k.lat || 0),
    lng: Number(k.lng || 0),
    zip: cleanZips,
    countryCode,
    city: String(k.city || '').slice(0, 80),
    currency: String(k.currency || 'USD').toUpperCase(),
    address: String(k.address || '').slice(0, 180),
    cuisine: String(k.cuisine || 'Specialty Kitchen').slice(0, 80),
    type: String(k.type || (venueType === 'restaurant' ? 'african' : venueType)).toLowerCase(),
    venueType,
    isPartner,
    source: String(k.source || (isPartner ? 'partner' : 'live_local')),
    distanceMi: distMi,
    distanceKm: distKm,
    distanceUnit: k.distanceUnit || (countryCode === 'US' || countryCode === 'GB' ? 'mi' : 'km'),
    rating: Number(k.rating || 4.8),
    time: String(k.time || '25–40 min'),
    min: String(k.min || '$0'),
    phone: String(k.phone || '').slice(0, 40),
    contactEmail: String(k.contactEmail || k.contact_email || '').trim().toLowerCase().slice(0, 120),
    orderUrl: String(k.orderUrl || ''),
    img: String(k.img || (venueType === 'bar' ? '🍸' : venueType === 'market' ? '🛒' : '🍽️')),
    verified: isPartner ? k.verified !== false : false,
    menu
  };
}

const BZR_EAT_KITCHENS = RAW_EAT_KITCHENS.map((k, idx) => _normalizeKitchen(k, idx));

const STARTER_MENUS = {
  bar: [
    { item: 'House Signature Cocktail', price: '$14', numPrice: 14, img: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80', desc: 'Handcrafted seasonal cocktail mixed to order' },
    { item: 'Craft Draft Flight', price: '$16', numPrice: 16, img: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=800&q=80', desc: 'Curated tasting pours from local & regional taps' },
    { item: 'Crispy Bar Bites Platter', price: '$13', numPrice: 13, img: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=800&q=80', desc: 'Shareable loaded fries, sliders & house dips' }
  ],
  market: [
    { item: 'Fresh Local Produce Box', price: '$24', numPrice: 24, img: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80', desc: 'Seasonal vegetables, herbs & farm-fresh fruits' },
    { item: 'Artisan Deli & Bakery Bundle', price: '$19', numPrice: 19, img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Freshly baked loaves, cheeses & sliced specialties' },
    { item: 'Everyday Pantry Essentials Pack', price: '$22', numPrice: 22, img: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&q=80', desc: 'Grains, cooking oils, spices & household staples' }
  ],
  pizza_italian: [
    { item: 'Wood-Fired Margherita Pie', price: '$18', numPrice: 18, img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&q=80', desc: 'San Marzano tomato, fresh mozzarella & basil' },
    { item: 'Truffle Pepperoni & Hot Honey', price: '$21', numPrice: 21, img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80', desc: 'Crisp-edge artisan crust with aged provolone' },
    { item: 'Garlic Knots & Marinara (6pc)', price: '$9', numPrice: 9, img: 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=800&q=80', desc: 'Warm herb-buttered knots with house dip' }
  ],
  mexican: [
    { item: 'Street Tacos Trio (3pc)', price: '$15', numPrice: 15, img: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=80', desc: 'Carne asada, al pastor or grilled veggie on corn tortillas' },
    { item: 'Loaded Burrito Bowl', price: '$16', numPrice: 16, img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=80', desc: 'Cilantro lime rice, black beans, salsa & guacamole' },
    { item: 'Fresh Chips & Guacamole', price: '$9', numPrice: 9, img: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=800&q=80', desc: 'Hand-mashed avocado with lime & crispy tortilla chips' }
  ],
  asian: [
    { item: 'Signature Stir-Fry Noodle Bowl', price: '$16', numPrice: 16, img: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&q=80', desc: 'Wok-seared noodles with crisp greens & savory glaze' },
    { item: 'Crispy Dumplings (6pc)', price: '$10', numPrice: 10, img: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=800&q=80', desc: 'Pan-seared potstickers with ginger soy dipping sauce' },
    { item: 'Teriyaki Glazed Rice Plate', price: '$17', numPrice: 17, img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80', desc: 'Steamed jasmine rice topped with sesame scallions' }
  ],
  cafe: [
    { item: 'Single-Origin Iced Latte', price: '$6', numPrice: 6, img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=800&q=80', desc: 'Fresh espresso pulled over cold milk & ice' },
    { item: 'Toasted Breakfast Croissant', price: '$11', numPrice: 11, img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80', desc: 'Flaky butter croissant warmed fresh to order' },
    { item: 'Artisan Turkey & Avocado Melt', price: '$14', numPrice: 14, img: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=800&q=80', desc: 'Served on toasted sourdough with house greens' }
  ],
  bbq_grill: [
    { item: 'Smash Burger & Crispy Fries', price: '$15', numPrice: 15, img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80', desc: 'Double-seared patty, aged cheddar & house sauce' },
    { item: 'Smoked Wings (8pc)', price: '$14', numPrice: 14, img: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=800&q=80', desc: 'Crispy wings tossed in dry rub or sweet heat glaze' },
    { item: 'Slow-Smoked Brisket Plate', price: '$22', numPrice: 22, img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80', desc: 'Sliced tender brisket with pickles & toasted roll' }
  ],
  restaurant: [
    { item: "Chef's House Special Entree", price: '$18', numPrice: 18, img: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=800&q=80', desc: 'Prepared fresh to order using signature house recipe' },
    { item: 'Grilled Platter & Seasonal Sides', price: '$20', numPrice: 20, img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80', desc: 'Char-grilled favorite paired with chef sides' },
    { item: 'Warm Artisan Starter & Drink', price: '$12', numPrice: 12, img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80', desc: 'Light savory starter bundled with house beverage' }
  ]
};

function _pickStarterMenu(venueType, cuisineStr, nameStr) {
  if (venueType === 'bar') return STARTER_MENUS.bar;
  if (venueType === 'market') return STARTER_MENUS.market;
  const hay = `${cuisineStr} ${nameStr}`.toLowerCase();
  if (/pizza|italian|pasta|trattoria|pizzeria/i.test(hay)) return STARTER_MENUS.pizza_italian;
  if (/mexic|taco|burrito|tex-mex|latin|cantina/i.test(hay)) return STARTER_MENUS.mexican;
  if (/asian|chinese|thai|sushi|ramen|noodle|japanese|korean|vietnamese|pho|indian/i.test(hay)) return STARTER_MENUS.asian;
  if (/cafe|coffee|bakery|espresso|bistro|brunch|tea/i.test(hay)) return STARTER_MENUS.cafe;
  if (/burger|bbq|grill|steak|wing|chicken|diner|american/i.test(hay)) return STARTER_MENUS.bbq_grill;
  return STARTER_MENUS.restaurant;
}

function _formatOsmCuisine(tags, venueType) {
  const raw = String(tags?.cuisine || '').trim();
  if (raw) {
    return raw
      .split(/[;,]/)
      .slice(0, 2)
      .map(s => s.trim().replace(/_/g, ' '))
      .filter(Boolean)
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' / ');
  }
  const shop = String(tags?.shop || '').trim();
  const amenity = String(tags?.amenity || '').trim();
  if (venueType === 'bar') {
    if (amenity === 'pub') return 'Neighborhood Pub & Grill';
    if (amenity === 'biergarten') return 'Beer Garden & Lounge';
    return 'Local Bar & Lounge';
  }
  if (venueType === 'market') {
    if (shop === 'bakery') return 'Local Bakery & Goods';
    if (shop === 'deli') return 'Local Deli & Market';
    if (shop === 'butcher') return 'Butcher & Specialty Market';
    return 'Local Market & Grocery';
  }
  if (amenity === 'cafe') return 'Local Cafe & Bakery';
  if (amenity === 'fast_food') return 'Quick Bites & Local Eats';
  return 'Local Restaurant';
}

function _normalizeOsmVenue(idSuffix, name, tags, lat, lng, zipMeta) {
  const amenity = String(tags?.amenity || '').toLowerCase();
  const shop = String(tags?.shop || '').toLowerCase();
  let venueType = 'restaurant';
  if (/^(bar|pub|biergarten|nightclub)$/.test(amenity)) {
    venueType = 'bar';
  } else if (shop || amenity === 'marketplace') {
    venueType = 'market';
  }

  const street = [tags?.['addr:housenumber'], tags?.['addr:street']].filter(Boolean).join(' ').trim();
  const city = String(tags?.['addr:city'] || zipMeta.city || '').trim();
  const state = String(tags?.['addr:state'] || zipMeta.state || '').trim();
  const countryCode = String(zipMeta.country || 'US').toUpperCase();
  const rawPost = String(tags?.['addr:postcode'] || zipMeta.postal || zipMeta.zip || '').trim();
  const post = countryCode === 'US' ? (rawPost.replace(/\D+/g, '').slice(0, 5) || rawPost) : rawPost;
  const address = [street, city, [state, post].filter(Boolean).join(' ')].filter(Boolean).join(', ') || `${zipMeta.city || countryCode}, ${zipMeta.state || ''} ${post}`.trim();

  const cuisine = _formatOsmCuisine(tags, venueType);
  const dist = haversineMiles(zipMeta.lat, zipMeta.lng, lat, lng);
  const distKm = dist !== null ? Number((dist * 1.609344).toFixed(1)) : null;
  const hash = name.split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1000, 7);
  const rating = Number((4.4 + (hash % 5) * 0.1).toFixed(1));
  const rawWebsite = String(tags?.website || tags?.['contact:website'] || tags?.url || '').trim();
  const orderUrl = /^https?:\/\//i.test(rawWebsite)
    ? rawWebsite
    : `https://www.openstreetmap.org/node/${idSuffix}`;
  const phone = String(tags?.phone || tags?.['contact:phone'] || '').trim();
  const placeSlug = String(post || zipMeta.postal || zipMeta.zip || countryCode).toLowerCase().replace(/[^a-z0-9]+/g, '_');

  return _normalizeKitchen({
    id: `osm_${placeSlug}_${idSuffix}`,
    name,
    lat,
    lng,
    zip: post ? [post] : [],
    countryCode,
    city,
    address,
    cuisine,
    type: venueType,
    venueType,
    isPartner: false,
    source: 'live_local',
    distanceMi: dist,
    distanceKm: distKm,
    distanceUnit: zipMeta.useMiles === false ? 'km' : 'mi',
    rating,
    time: venueType === 'market' ? '25–45 min' : '20–35 min',
    min: '$0',
    phone,
    orderUrl,
    img: venueType === 'bar' ? '🍸' : venueType === 'market' ? '🛒' : '🍽️',
    verified: false,
    menu: _pickStarterMenu(venueType, cuisine, name)
  });
}

async function _queryOverpass(lat, lng, restRad, barRad, mktRad) {
  const q = `[out:json][timeout:10];nwr(around:${restRad},${lat},${lng})[name][amenity~"^(restaurant|fast_food|cafe|food_court|ice_cream)$"];out center 35;nwr(around:${barRad},${lat},${lng})[name][amenity~"^(bar|pub|biergarten|nightclub)$"];out center 20;nwr(around:${mktRad},${lat},${lng})[name][shop~"^(supermarket|grocery|convenience|deli|bakery|butcher|greengrocer|seafood|farm|health_food|organic)$"];out center 22;`;
  const endpoints = [
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        signal: AbortSignal.timeout(8500),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json, */*',
          'User-Agent': OSM_UA
        },
        body: `data=${encodeURIComponent(q)}`
      });
      if (!res.ok) continue;
      const txt = await res.text();
      if (!txt.trim().startsWith('{')) continue;
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed?.elements) && parsed.elements.length > 0) {
        return parsed.elements;
      }
    } catch (_) {}
  }
  return null;
}

async function _queryNominatimViewbox(zipMeta) {
  try {
    const lat = Number(zipMeta.lat);
    const lng = Number(zipMeta.lng);
    const dLat = 0.085; // ~5.9 miles north/south
    const dLng = 0.11;  // ~5.9 miles east/west
    const viewbox = `${(lng - dLng).toFixed(4)},${(lat + dLat).toFixed(4)},${(lng + dLng).toFixed(4)},${(lat - dLat).toFixed(4)}`;
    const specs = [
      { q: 'restaurant', defAmenity: 'restaurant', defShop: '' },
      { q: 'fast_food', defAmenity: 'fast_food', defShop: '' },
      { q: 'cafe', defAmenity: 'cafe', defShop: '' },
      { q: 'bar', defAmenity: 'bar', defShop: '' },
      { q: 'pub', defAmenity: 'pub', defShop: '' },
      { q: 'supermarket', defAmenity: '', defShop: 'supermarket' },
      { q: 'bakery', defAmenity: '', defShop: 'bakery' }
    ];
    const settled = await Promise.allSettled(
      specs.map(({ q }) =>
        fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&viewbox=${viewbox}&bounded=1&format=json&addressdetails=1&limit=30`,
          { signal: AbortSignal.timeout(5500), headers: { Accept: 'application/json', 'User-Agent': OSM_UA } }
        ).then(r => (r.ok ? r.json() : []))
      )
    );
    const out = [];
    settled.forEach((res, si) => {
      if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return;
      const { defAmenity, defShop } = specs[si];
      res.value.forEach((r, idx) => {
        const rLat = parseFloat(r.lat);
        const rLng = parseFloat(r.lon);
        if (!Number.isFinite(rLat) || !Number.isFinite(rLng)) return;
        const rawName = String(r.name || (r.display_name || '').split(',')[0] || '').trim();
        if (!rawName || rawName.length < 2) return;
        const cls = String(r.class || '').toLowerCase();
        const typ = String(r.type || '').toLowerCase();
        if (cls === 'highway' || cls === 'boundary' || cls === 'place' || cls === 'landuse') return;
        const a = r.address || {};
        out.push({
          id: r.osm_id || `nom_${si}_${idx}`,
          lat: rLat,
          lon: rLng,
          tags: {
            name: rawName,
            amenity: cls === 'amenity' ? typ : defAmenity,
            shop: cls === 'shop' ? typ : defShop,
            cuisine: cls === 'amenity' && typ !== 'restaurant' && typ !== 'bar' && typ !== 'pub' && typ !== 'cafe' && typ !== 'fast_food' ? typ : '',
            'addr:housenumber': a.house_number || '',
            'addr:street': a.road || '',
            'addr:city': a.city || a.town || a.village || a.suburb || zipMeta.city,
            'addr:state': _abbrUsState(String(a['ISO3166-2-lvl4'] || '').replace(/^US-/, '') || a.state || zipMeta.state),
            'addr:postcode': a.postcode || zipMeta.zip
          }
        });
      });
    });
    return out;
  } catch (_) {
    return [];
  }
}

async function _queryPhotonFallback(zipMeta) {
  try {
    const queries = [
      { q: 'pizza', defAmenity: 'restaurant', defShop: '' },
      { q: 'lounge', defAmenity: 'bar', defShop: '' },
      { q: 'tavern', defAmenity: 'bar', defShop: '' },
      { q: 'pub', defAmenity: 'pub', defShop: '' },
      { q: 'deli', defAmenity: '', defShop: 'deli' }
    ];
    const settled = await Promise.allSettled(
      queries.map(({ q }) =>
        fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${zipMeta.lat}&lon=${zipMeta.lng}&location_bias_scale=0.2&limit=20`,
          { signal: AbortSignal.timeout(4500), headers: { Accept: 'application/json', 'User-Agent': OSM_UA } }
        ).then(r => (r.ok ? r.json() : null))
      )
    );
    const out = [];
    settled.forEach((res, qi) => {
      if (res.status !== 'fulfilled' || !res.value?.features) return;
      const { defAmenity, defShop } = queries[qi];
      res.value.features.forEach((f, idx) => {
        const props = f?.properties || {};
        const key = String(props.osm_key || '').toLowerCase();
        const val = String(props.osm_value || '').toLowerCase();
        if (key !== 'amenity' && key !== 'shop') return;
        if (key === 'amenity' && !/^(restaurant|fast_food|cafe|food_court|bar|pub|biergarten|nightclub|ice_cream)$/.test(val)) return;
        if (key === 'shop' && !/^(supermarket|grocery|convenience|deli|bakery|butcher|greengrocer|seafood|farm|health_food|organic)$/.test(val)) return;
        const coords = Array.isArray(f?.geometry?.coordinates) ? f.geometry.coordinates : [];
        const lng = Number(coords[0] || 0);
        const lat = Number(coords[1] || 0);
        const name = String(props.name || '').trim();
        if (!name || !lat || !lng) return;
        const dist = haversineMiles(zipMeta.lat, zipMeta.lng, lat, lng);
        if (dist !== null && dist > 12) return;
        out.push({
          id: props.osm_id || `ph_${qi}_${idx}`,
          lat,
          lon: lng,
          tags: {
            name,
            amenity: key === 'amenity' ? val : defAmenity,
            shop: key === 'shop' ? val : defShop,
            'addr:housenumber': props.housenumber || '',
            'addr:street': props.street || '',
            'addr:city': props.city || zipMeta.city,
            'addr:state': props.state || zipMeta.state,
            'addr:postcode': props.postcode || zipMeta.zip
          }
        });
      });
    });
    return out;
  } catch (_) {
    return [];
  }
}

async function fetchLiveLocalVenues(zipMeta) {
  if (!zipMeta || !Number.isFinite(Number(zipMeta.lat)) || !Number.isFinite(Number(zipMeta.lng))) return [];
  const cacheKey = `v3:${zipMeta.country || 'GL'}:${Number(zipMeta.lat).toFixed(3)},${Number(zipMeta.lng).toFixed(3)}`;
  const cached = globalThis._bzrLocalVenuesCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < LOCAL_VENUES_TTL_MS) {
    return cached.venues;
  }

  // Fast primary discovery (< 1s): Nominatim bounded viewbox + Photon spatial POI search in parallel
  const [nomEls, phEls] = await Promise.all([
    _queryNominatimViewbox(zipMeta),
    _queryPhotonFallback(zipMeta)
  ]);
  let elements = [...(nomEls || []), ...(phEls || [])];

  // Only query Overpass if fast bounded discovery returned very few venues
  if (elements.length < 8) {
    const ov = await _queryOverpass(zipMeta.lat, zipMeta.lng, 6500, 7500, 7500);
    if (Array.isArray(ov) && ov.length > 0) {
      elements = [...elements, ...ov];
    }
  }

  const seenNames = new Set();
  const out = [];
  for (const el of (elements || [])) {
    const tags = el?.tags || {};
    const name = String(tags.name || '').trim();
    if (!name || name.length < 2) continue;
    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;
    const lat = Number(el.lat ?? el.center?.lat ?? 0);
    const lng = Number(el.lon ?? el.center?.lon ?? 0);
    if (!lat || !lng) continue;
    seenNames.add(key);
    out.push(_normalizeOsmVenue(String(el.id || out.length), name, tags, lat, lng, zipMeta));
  }

  out.sort((a, b) => (a.distanceMi ?? 999) - (b.distanceMi ?? 999));
  if (out.length > 0) {
    globalThis._bzrLocalVenuesCache.set(cacheKey, { ts: Date.now(), venues: out });
  }
  return out;
}

async function ensureEatKitchensTable() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrEatSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_eat_kitchens (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      zip_json TEXT NOT NULL DEFAULT '[]',
      country_code TEXT NOT NULL DEFAULT 'US',
      city TEXT NOT NULL DEFAULT '',
      lat DOUBLE PRECISION,
      lng DOUBLE PRECISION,
      currency TEXT NOT NULL DEFAULT 'USD',
      cuisine TEXT NOT NULL DEFAULT 'Specialty Kitchen',
      type TEXT NOT NULL DEFAULT 'african',
      rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
      eta TEXT NOT NULL DEFAULT '25–40 min',
      min_order TEXT NOT NULL DEFAULT '$0',
      phone TEXT NOT NULL DEFAULT '',
      order_url TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      menu_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS contact_email TEXT NOT NULL DEFAULT ''`.catch(() => {});
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS country_code TEXT NOT NULL DEFAULT 'US'`.catch(() => {});
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT ''`.catch(() => {});
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION`.catch(() => {});
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION`.catch(() => {});
  await sql`ALTER TABLE bzr_eat_kitchens ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD'`.catch(() => {});
  globalThis._bzrEatSchemaReady = true;
  return sql;
}

async function listEatKitchens({ zip = '', location = '', country = '', lat = null, lng = null, venue = 'all', cuisine = 'all', q = '' } = {}) {
  let custom = [];
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      const rows = await sql`SELECT * FROM bzr_eat_kitchens WHERE status = 'active' ORDER BY created_at DESC`;
      custom = rows.map((r, i) => _normalizeKitchen({
        id: r.id,
        name: r.name,
        address: r.address,
        zip: JSON.parse(r.zip_json || '[]'),
        countryCode: r.country_code || 'US',
        city: r.city || '',
        lat: r.lat != null ? Number(r.lat) : 0,
        lng: r.lng != null ? Number(r.lng) : 0,
        currency: r.currency || 'USD',
        cuisine: r.cuisine,
        type: r.type,
        rating: Number(r.rating || 4.8),
        time: r.eta,
        min: r.min_order,
        phone: r.phone,
        contactEmail: r.contact_email || '',
        orderUrl: r.order_url,
        menu: JSON.parse(r.menu_json || '[]'),
        isPartner: true,
        verified: true
      }, i));
    }
  } catch (_) {}

  const partnerAll = [...custom, ...BZR_EAT_KITCHENS, ...globalThis._bzrEatMem];
  const partnerDedup = [];
  const seenPartner = new Set();
  for (const k of partnerAll) {
    if (!seenPartner.has(k.id)) {
      seenPartner.add(k.id);
      partnerDedup.push(k);
    }
  }

  const cleanVenue = String(venue || 'all').trim().toLowerCase();
  const cleanCuis = String(cuisine || 'all').trim().toLowerCase();
  const cleanQ = String(q || '').trim().toLowerCase();
  const rawLoc = String(location || zip || '').trim();
  const cleanCc = String(country || '').trim().toUpperCase();
  const embeddedZip = (rawLoc.match(/\b(\d{5})(?:-\d{4})?\b/) || [])[1] || '';
  const cleanZipDigits = String(zip || '').replace(/\D+/g, '').slice(0, 5) || embeddedZip;
  const cleanZip = (!cleanCc || cleanCc === 'US') && cleanZipDigits.length === 5 ? cleanZipDigits : rawLoc;
  const hasExplicitCoords = lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && !(Number(lat) === 0 && Number(lng) === 0);
  const effectiveCc = cleanCc || (cleanZipDigits.length === 5 ? 'US' : '');
  const shouldDiscoverLocal = Boolean(rawLoc || hasExplicitCoords || (effectiveCc && effectiveCc !== 'US'));
  const hubMeta = GLOBAL_CITY_HUBS[effectiveCc || 'US'] || GLOBAL_CITY_HUBS.US;

  let zipMeta = null;
  let zipMatchedCount = 0;
  let liveLocalCount = 0;
  let workingPool = partnerDedup.map(k => ({ ...k, zipMatch: !shouldDiscoverLocal }));

  if (shouldDiscoverLocal) {
    const resolved = await resolveGlobalPlace({
      query: rawLoc,
      postal: cleanZip,
      country: effectiveCc || 'US',
      lat: hasExplicitCoords ? Number(lat) : null,
      lng: hasExplicitCoords ? Number(lng) : null
    });
    zipMeta = {
      zip: resolved.postal || cleanZip || resolved.city,
      postal: resolved.postal || cleanZip || '',
      city: resolved.city,
      state: resolved.state || '',
      country: resolved.country || effectiveCc || 'US',
      lat: resolved.lat,
      lng: resolved.lng,
      label: resolved.label,
      useMiles: resolved.useMiles
    };
    const z3 = cleanZipDigits.length === 5 ? cleanZipDigits.slice(0, 3) : '';
    const normLoc = String(rawLoc || '').toLowerCase();

    const scoredPartners = partnerDedup.map(k => {
      const exactZip = Boolean(cleanZip && (k.zip.includes(cleanZip) || k.address.toLowerCase().includes(cleanZip.toLowerCase())));
      const prefix3 = Boolean(z3 && k.zip.some(z => z.startsWith(z3)));
      const cityMatch = Boolean(normLoc && normLoc.length >= 3 && (`${k.address} ${k.city || ''}`.toLowerCase().includes(normLoc)));
      const dMi = zipMeta ? haversineMiles(zipMeta.lat, zipMeta.lng, k.lat, k.lng) : null;
      const dKm = dMi !== null ? Number((dMi * 1.609344).toFixed(1)) : null;
      const nearby = exactZip || prefix3 || cityMatch || (dMi !== null && dMi <= 25);
      return {
        ...k,
        distanceMi: dMi,
        distanceKm: dKm,
        distanceUnit: zipMeta.useMiles ? 'mi' : 'km',
        zipMatch: Boolean(nearby)
      };
    });

    const nearbyPartners = scoredPartners
      .filter(k => k.zipMatch)
      .sort((a, b) => (a.distanceMi ?? 999) - (b.distanceMi ?? 999));

    const liveLocal = zipMeta ? await fetchLiveLocalVenues(zipMeta) : [];
    liveLocalCount = liveLocal.length;

    const merged = [];
    const seenNames = new Set();
    for (const item of [...nearbyPartners, ...liveLocal]) {
      const nm = String(item.name || '').trim().toLowerCase();
      if (!nm || seenNames.has(nm)) continue;
      seenNames.add(nm);
      merged.push({
        ...item,
        distanceUnit: zipMeta.useMiles ? 'mi' : 'km'
      });
    }
    merged.sort((a, b) => {
      const aClosePartner = a.isPartner && (a.distanceMi ?? 999) <= 6 ? 1 : 0;
      const bClosePartner = b.isPartner && (b.distanceMi ?? 999) <= 6 ? 1 : 0;
      if (aClosePartner !== bClosePartner) return bClosePartner - aClosePartner;
      return (a.distanceMi ?? 999) - (b.distanceMi ?? 999);
    });

    if (merged.length > 0) {
      zipMatchedCount = merged.length;
      workingPool = merged;
    } else {
      workingPool = scoredPartners.sort((a, b) => (a.distanceMi ?? 9999) - (b.distanceMi ?? 9999));
    }
  }

  // Apply cuisine & keyword filters first so venue tab counts match current search/cuisine
  const postSearch = workingPool.filter(k => {
    if (cleanCuis && cleanCuis !== 'all') {
      if (cleanCuis === 'halal') {
        if (!/halal/i.test(`${k.cuisine} ${k.name}`)) return false;
      } else if (cleanCuis === 'african') {
        if (k.type !== 'african' && k.type !== 'ethiopian' && !/african|ethiopian|nigerian|ghana|somali/i.test(k.cuisine)) return false;
      } else if (k.type !== cleanCuis && !k.cuisine.toLowerCase().includes(cleanCuis)) {
        return false;
      }
    }
    if (cleanQ) {
      const dishHay = (k.menu || []).map(m => `${m.item} ${m.desc}`).join(' ');
      const hay = `${k.name} ${k.address} ${k.cuisine} ${k.venueType} ${dishHay}`.toLowerCase();
      if (!hay.includes(cleanQ)) return false;
    }
    return true;
  });

  const counts = {
    all: postSearch.length,
    partner: postSearch.filter(k => k.isPartner).length,
    restaurant: postSearch.filter(k => k.venueType === 'restaurant').length,
    bar: postSearch.filter(k => k.venueType === 'bar').length,
    market: postSearch.filter(k => k.venueType === 'market').length
  };

  let pool = postSearch;
  if (cleanVenue && cleanVenue !== 'all') {
    if (cleanVenue === 'partner') {
      pool = postSearch.filter(k => k.isPartner);
    } else {
      pool = postSearch.filter(k => k.venueType === cleanVenue);
    }
  }

  const totalDishes = pool.reduce((sum, k) => sum + (k.menu || []).length, 0);
  const resCountry = zipMeta?.country || effectiveCc || 'US';
  const resHub = GLOBAL_CITY_HUBS[resCountry] || hubMeta;
  return {
    zip: cleanZip,
    location: rawLoc,
    country: resCountry,
    distance_unit: (zipMeta?.useMiles ?? resHub.useMiles) ? 'mi' : 'km',
    quick_cities: resHub.cities || [],
    zip_meta: zipMeta,
    counts,
    live_local_count: liveLocalCount,
    zip_matched_count: zipMatchedCount,
    count: pool.length,
    total_dishes: totalDishes,
    kitchens: pool
  };
}

async function addEatKitchen(payload = {}) {
  const id = `eat_k_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;
  const cc = String(payload.countryCode || payload.country_code || 'US').trim().toUpperCase();
  const normalized = _normalizeKitchen({ ...payload, id, countryCode: cc }, 0);
  if ((!normalized.lat || !normalized.lng) && normalized.address) {
    try {
      const geo = await resolveGlobalPlace({ query: normalized.address, country: cc });
      if (geo && geo.lat && geo.lng) {
        normalized.lat = geo.lat;
        normalized.lng = geo.lng;
        if (!normalized.city) normalized.city = geo.city || '';
      }
    } catch (_) {}
  }
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      await sql`
        INSERT INTO bzr_eat_kitchens (id, name, address, zip_json, country_code, city, lat, lng, currency, cuisine, type, rating, eta, min_order, phone, contact_email, order_url, menu_json, status)
        VALUES (
          ${normalized.id}, ${normalized.name}, ${normalized.address}, ${JSON.stringify(normalized.zip)},
          ${normalized.countryCode}, ${normalized.city || ''}, ${normalized.lat || null}, ${normalized.lng || null}, ${normalized.currency || 'USD'},
          ${normalized.cuisine}, ${normalized.type}, ${normalized.rating}, ${normalized.time},
          ${normalized.min}, ${normalized.phone}, ${normalized.contactEmail || ''}, ${normalized.orderUrl}, ${JSON.stringify(normalized.menu)}, 'active'
        )
      `;
    }
  } catch (_) {}
  globalThis._bzrEatMem.unshift(normalized);
  return normalized;
}

async function removeEatKitchen({ id, contactEmail = '', isAdmin = false } = {}) {
  const cleanId = String(id || '').trim();
  const cleanEmail = String(contactEmail || '').trim().toLowerCase();
  if (!cleanId) return { ok: false, error: 'Missing kitchen id.' };
  let updated = false;
  try {
    const sql = await ensureEatKitchensTable();
    if (sql) {
      const rows = isAdmin
        ? await sql`UPDATE bzr_eat_kitchens SET status = 'paused' WHERE id = ${cleanId} RETURNING id`
        : await sql`UPDATE bzr_eat_kitchens SET status = 'paused' WHERE id = ${cleanId} AND (LOWER(contact_email) = ${cleanEmail} OR contact_email = '') RETURNING id`;
      if (rows.length > 0) updated = true;
    }
  } catch (_) {}
  const idx = globalThis._bzrEatMem.findIndex(k => k.id === cleanId && (isAdmin || !k.contactEmail || k.contactEmail === cleanEmail));
  if (idx >= 0) {
    globalThis._bzrEatMem.splice(idx, 1);
    updated = true;
  }
  return updated ? { ok: true, id: cleanId } : { ok: false, error: 'Kitchen not found or email mismatch.' };
}

async function geocodeUsPlace(query, country = '') {
  const raw = String(query || '').trim();
  if (!raw) return null;
  const resolved = await resolveGlobalPlace({ query: raw, country });
  if (!resolved || !Number.isFinite(resolved.lat) || !Number.isFinite(resolved.lng)) return null;
  return { lat: resolved.lat, lng: resolved.lng, label: resolved.label || raw };
}

function _formatStepDistance(meters, useMiles = true) {
  const m = Number(meters || 0);
  if (!Number.isFinite(m) || m <= 0) return 'Arrive';
  if (!useMiles) {
    if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
    return `${(m / 1000).toFixed(1)} km`;
  }
  if (m < 240) {
    const ft = Math.max(50, Math.round((m * 3.28084) / 50) * 50);
    return `${ft} feet`;
  }
  const mi = m / 1609.344;
  return `${mi.toFixed(1)} miles`;
}

function _bearingToCompass(deg) {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const idx = Math.round((((Number(deg || 0) % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function _formatOsrmStep(step, destName, useMiles = true) {
  const m = step.maneuver || {};
  const type = String(m.type || 'continue').toLowerCase();
  const mod = String(m.modifier || '').toLowerCase();
  const roadName = String(step.name || '').trim();
  const ref = String(step.ref || '').trim();
  const road = roadName && ref && !roadName.includes(ref)
    ? `${roadName} (${ref})`
    : (roadName || ref || 'the road ahead');

  const distM = Number(step.distance || 0);
  const distMi = Number((distM / 1609.344).toFixed(2));
  const distText = _formatStepDistance(distM, useMiles);
  const durMin = Math.max(1, Math.round(Number(step.duration || 0) / 60));

  const iconByMod = {
    left: '⬅️',
    'sharp left': '↖️',
    'slight left': '↖️',
    right: '➡️',
    'sharp right': '↗️',
    'slight right': '↗️',
    uturn: '↪️',
    straight: '⬆️'
  };

  let icon = iconByMod[mod] || '⬆️';
  let instruction = '';
  let spoken = '';

  const modPhrase = (x) => {
    if (x === 'slight left') return 'bear slightly left';
    if (x === 'sharp left') return 'make a sharp left';
    if (x === 'left') return 'turn left';
    if (x === 'slight right') return 'bear slightly right';
    if (x === 'sharp right') return 'make a sharp right';
    if (x === 'right') return 'turn right';
    if (x === 'uturn') return 'make a U-turn';
    return 'continue straight';
  };

  if (type === 'arrive') {
    icon = '🏁';
    instruction = `Arrive at ${destName}`;
    spoken = `You have arrived at ${destName}. Your destination is right ahead.`;
  } else if (type === 'depart') {
    const dir = _bearingToCompass(m.bearing_after);
    icon = '⬆️';
    instruction = `Head ${dir} on ${road} for ${distText}`;
    spoken = `Start by heading ${dir} on ${road} for ${distText}.`;
  } else if (type === 'roundabout' || type === 'rotary') {
    icon = '🔄';
    const exitNum = Number(m.exit || 1);
    instruction = `At roundabout, take exit #${exitNum} onto ${road} for ${distText}`;
    spoken = `Enter the roundabout and take exit ${exitNum} onto ${road}. Continue for ${distText}.`;
  } else if (type === 'merge') {
    icon = '🛣️';
    instruction = `Merge onto ${road} and continue ${distText}`;
    spoken = `Merge onto ${road} and stay on it for ${distText}.`;
  } else if (type === 'on ramp') {
    icon = mod.includes('left') ? '↖️' : '↗️';
    instruction = `Take ramp onto ${road} for ${distText}`;
    spoken = `Take the ramp onto ${road} for ${distText}.`;
  } else if (type === 'off ramp') {
    icon = mod.includes('left') ? '↖️' : '↗️';
    instruction = `Take exit toward ${road} (${distText})`;
    spoken = `Take the exit toward ${road} and travel ${distText}.`;
  } else if (type === 'fork') {
    const action = mod.includes('left') ? 'Keep left' : 'Keep right';
    icon = mod.includes('left') ? '↖️' : '↗️';
    instruction = `${action} onto ${road} for ${distText}`;
    spoken = `${action} to stay on ${road} for ${distText}.`;
  } else if (type === 'end of road') {
    const phrase = modPhrase(mod || 'right');
    instruction = `At end of road, ${phrase} onto ${road} for ${distText}`;
    spoken = `At the end of the road, ${phrase} onto ${road} for ${distText}.`;
  } else if (type === 'turn') {
    const phrase = modPhrase(mod);
    const cap = phrase.charAt(0).toUpperCase() + phrase.slice(1);
    instruction = `${cap} onto ${road} (${distText})`;
    spoken = `${cap} onto ${road} and continue for ${distText}.`;
  } else {
    instruction = `Continue on ${road} for ${distText}`;
    spoken = `Continue straight on ${road} for ${distText}.`;
  }

  return {
    icon,
    instruction,
    spoken,
    road,
    distanceMi: distMi,
    distanceText: distText,
    durationMin: durMin,
    lat: Array.isArray(m.location) ? Number(m.location[1]) : null,
    lng: Array.isArray(m.location) ? Number(m.location[0]) : null,
    type,
    modifier: mod
  };
}

async function getRouteSteps({
  origin = '',
  originLat = null,
  originLng = null,
  destination = '',
  destName = '',
  destLat = null,
  destLng = null,
  mode = 'driving',
  country = '',
  unit = ''
} = {}) {
  const cleanMode = ['driving', 'walking', 'bicycling', 'transit'].includes(String(mode || '').toLowerCase())
    ? String(mode).toLowerCase()
    : 'driving';
  const cc = String(country || '').trim().toUpperCase();
  const useMiles = unit ? unit === 'mi' : (cc ? ['US', 'GB'].includes(cc) : true);
  const cleanDestName = String(destName || destination || 'your destination').trim();
  const cleanDestAddr = String(destination || cleanDestName).trim();

  let oCoords = null;
  const pOLat = parseFloat(String(originLat ?? ''));
  const pOLng = parseFloat(String(originLng ?? ''));
  if (Number.isFinite(pOLat) && Number.isFinite(pOLng) && !(pOLat === 0 && pOLng === 0)) {
    oCoords = { lat: pOLat, lng: pOLng, label: String(origin || '').trim() || 'Your Location' };
  } else if (origin) {
    oCoords = await geocodeUsPlace(origin, cc);
  }

  let dCoords = null;
  const pDLat = parseFloat(String(destLat ?? ''));
  const pDLng = parseFloat(String(destLng ?? ''));
  if (Number.isFinite(pDLat) && Number.isFinite(pDLng) && !(pDLat === 0 && pDLng === 0)) {
    dCoords = { lat: pDLat, lng: pDLng, label: cleanDestAddr };
  } else if (cleanDestAddr) {
    dCoords = await geocodeUsPlace(cleanDestAddr, cc);
    if (!dCoords && cleanDestName && cleanDestName !== cleanDestAddr) {
      dCoords = await geocodeUsPlace(cleanDestName, cc);
    }
  }

  if (!oCoords || !dCoords) {
    return {
      ok: true,
      mode: cleanMode,
      distanceMi: null,
      durationMin: null,
      origin: oCoords ? { ...oCoords } : { lat: null, lng: null, label: String(origin || 'Your Location') },
      destination: { lat: dCoords?.lat ?? null, lng: dCoords?.lng ?? null, name: cleanDestName, address: cleanDestAddr },
      fallbackUsed: true,
      steps: [
        {
          index: 1,
          icon: '📍',
          instruction: `Set starting location or enable GPS to get turn-by-turn directions to ${cleanDestName}`,
          spoken: `Please enable GPS or enter your starting address to hear exact turn-by-turn directions to ${cleanDestName}.`,
          road: cleanDestAddr,
          distanceMi: 0,
          distanceText: '',
          durationMin: 1,
          lat: dCoords?.lat ?? null,
          lng: dCoords?.lng ?? null,
          type: 'depart',
          modifier: ''
        },
        {
          index: 2,
          icon: '🏁',
          instruction: `Destination: ${cleanDestName} (${cleanDestAddr})`,
          spoken: `Your destination is ${cleanDestName}, located at ${cleanDestAddr}.`,
          road: cleanDestAddr,
          distanceMi: 0,
          distanceText: 'Arrive',
          durationMin: 1,
          lat: dCoords?.lat ?? null,
          lng: dCoords?.lng ?? null,
          type: 'arrive',
          modifier: ''
        }
      ]
    };
  }

  const profile = cleanMode === 'walking' ? 'foot' : cleanMode === 'bicycling' ? 'bike' : 'driving';
  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${oCoords.lng},${oCoords.lat};${dCoords.lng},${dCoords.lat}?steps=true&overview=false`;
    const res = await fetch(osrmUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
    });
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      const leg = route?.legs?.[0];
      const rawSteps = Array.isArray(leg?.steps) ? leg.steps : [];
      if (rawSteps.length > 0) {
        const filtered = rawSteps.filter((st) => {
          const t = st?.maneuver?.type;
          if (t === 'depart' || t === 'arrive') return true;
          if (t === 'new name' && Number(st.distance || 0) < 15) return false;
          return true;
        });
        const formatted = filtered.map((st, idx) => ({
          index: idx + 1,
          ..._formatOsrmStep(st, cleanDestName, useMiles)
        }));
        const totalMi = Number((Number(route.distance || 0) / 1609.344).toFixed(1));
        const totalKm = Number((Number(route.distance || 0) / 1000).toFixed(1));
        const speedFallbackMin = cleanMode === 'walking'
          ? Math.max(2, Math.round((totalMi / 3) * 60))
          : cleanMode === 'bicycling'
            ? Math.max(2, Math.round((totalMi / 11) * 60))
            : Math.max(2, Math.round(Number(route.duration || 0) / 60));
        return {
          ok: true,
          mode: cleanMode,
          distanceMi: totalMi,
          distanceKm: totalKm,
          distanceUnit: useMiles ? 'mi' : 'km',
          durationMin: cleanMode === 'driving' || cleanMode === 'transit'
            ? Math.max(2, Math.round(Number(route.duration || 0) / 60))
            : speedFallbackMin,
          origin: { ...oCoords },
          destination: { lat: dCoords.lat, lng: dCoords.lng, name: cleanDestName, address: cleanDestAddr },
          fallbackUsed: false,
          steps: formatted
        };
      }
    }
  } catch (_) {}

  const directMi = haversineMiles(oCoords.lat, oCoords.lng, dCoords.lat, dCoords.lng) || 0;
  const directKm = Number((directMi * 1.609344).toFixed(1));
  const distTextLabel = formatDistance(directMi, useMiles);
  const speed = cleanMode === 'walking' ? 3 : cleanMode === 'bicycling' ? 11 : (directMi > 60 ? 58 : 26);
  const estMin = Math.max(2, Math.round((directMi / speed) * 60));
  return {
    ok: true,
    mode: cleanMode,
    distanceMi: directMi,
    distanceKm: directKm,
    distanceUnit: useMiles ? 'mi' : 'km',
    durationMin: estMin,
    origin: { ...oCoords },
    destination: { lat: dCoords.lat, lng: dCoords.lng, name: cleanDestName, address: cleanDestAddr },
    fallbackUsed: true,
    steps: [
      {
        index: 1,
        icon: '⬆️',
        instruction: `Head toward ${cleanDestName} (${distTextLabel} away)`,
        spoken: `Begin your trip from ${oCoords.label} toward ${cleanDestName}, approximately ${distTextLabel} away.`,
        road: oCoords.label,
        distanceMi: directMi,
        distanceText: distTextLabel,
        durationMin: estMin,
        lat: oCoords.lat,
        lng: oCoords.lng,
        type: 'depart',
        modifier: ''
      },
      {
        index: 2,
        icon: '🗺️',
        instruction: `Follow main roads toward ${cleanDestAddr}`,
        spoken: `Follow main roads toward ${cleanDestAddr}. Estimated travel time is about ${estMin} minutes.`,
        road: cleanDestAddr,
        distanceMi: directMi,
        distanceText: distTextLabel,
        durationMin: estMin,
        lat: dCoords.lat,
        lng: dCoords.lng,
        type: 'continue',
        modifier: 'straight'
      },
      {
        index: 3,
        icon: '🏁',
        instruction: `Arrive at ${cleanDestName}`,
        spoken: `You have arrived at ${cleanDestName}.`,
        road: cleanDestAddr,
        distanceMi: 0,
        distanceText: 'Arrive',
        durationMin: 1,
        lat: dCoords.lat,
        lng: dCoords.lng,
        type: 'arrive',
        modifier: ''
      }
    ]
  };
}

const US_STATE_ABBR = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', 'district of columbia': 'DC',
  florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL',
  indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA',
  maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN',
  mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV',
  'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
  'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK',
  oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT',
  virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY'
};

function _abbrUsState(stateVal) {
  const s = String(stateVal || '').trim();
  if (!s) return '';
  if (/^[A-Z]{2}$/.test(s)) return s;
  return US_STATE_ABBR[s.toLowerCase()] || s;
}

async function suggestUsAddresses({ q = '', lat = null, lng = null, country = '', limit = 6 } = {}) {
  const cleanQ = String(q || '').trim();
  if (cleanQ.length < 2) return { ok: true, q: cleanQ, suggestions: [] };
  const maxItems = Math.max(1, Math.min(10, Number(limit) || 6));
  const cleanCc = String(country || '').trim().toUpperCase();

  const suggestions = [];
  const seen = new Set();
  const addSuggestion = (item) => {
    if (!item || !item.label) return;
    const key = item.label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push(item);
  };

  try {
    const phQs = new URLSearchParams({
      q: cleanQ,
      limit: String(maxItems + 3),
      lang: 'en'
    });
    const nLat = parseFloat(String(lat ?? ''));
    const nLng = parseFloat(String(lng ?? ''));
    if (Number.isFinite(nLat) && Number.isFinite(nLng) && !(nLat === 0 && nLng === 0)) {
      phQs.set('lat', String(nLat));
      phQs.set('lon', String(nLng));
    }
    const phRes = await fetch(`https://photon.komoot.io/api/?${phQs.toString()}`, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
    });
    if (phRes.ok) {
      const ph = await phRes.json();
      for (const f of ph?.features || []) {
        const p = f?.properties || {};
        const c = f?.geometry?.coordinates || [];
        const pCc = String(p.countrycode || '').toUpperCase();
        if (cleanCc && pCc && pCc !== cleanCc) continue;
        const sLat = Number(c[1]), sLng = Number(c[0]);
        if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) continue;
        const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ').trim();
        const primary = streetLine || String(p.name || '').trim() || String(p.street || '').trim() || String(p.city || '').trim();
        const city = String(p.city || p.locality || p.county || '').trim();
        const state = pCc === 'US' ? _abbrUsState(p.state) : String(p.state || p.country || '').trim();
        const zip = String(p.postcode || '').trim();
        const cityStateZip = [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
        const secondary = cityStateZip || state || String(p.country || '');
        const label = primary && secondary && primary.toLowerCase() !== secondary.toLowerCase()
          ? `${primary}, ${secondary}`
          : (primary || secondary);
        addSuggestion({ label, primary: primary || label, secondary, lat: sLat, lng: sLng, city, state, zip, country: pCc || cleanCc });
        if (suggestions.length >= maxItems) break;
      }
    }
  } catch (_) {}

  if (suggestions.length < 3) {
    try {
      const nomQs = new URLSearchParams({
        q: cleanQ,
        format: 'json',
        addressdetails: '1',
        limit: String(maxItems)
      });
      if (cleanCc) nomQs.set('countrycodes', cleanCc.toLowerCase());
      const nomRes = await fetch(`https://nominatim.openstreetmap.org/search?${nomQs.toString()}`, {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      if (nomRes.ok) {
        const rows = await nomRes.json();
        for (const r of Array.isArray(rows) ? rows : []) {
          const sLat = parseFloat(r.lat), sLng = parseFloat(r.lon);
          if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) continue;
          const a = r.address || {};
          const aCc = String(a.country_code || cleanCc || '').toUpperCase();
          const streetLine = [a.house_number, a.road].filter(Boolean).join(' ').trim();
          const city = String(a.city || a.town || a.village || a.hamlet || a.county || '').trim();
          const state = aCc === 'US' ? _abbrUsState(String(a['ISO3166-2-lvl4'] || '').replace(/^US-/, '') || a.state) : String(a.state || a.country || '').trim();
          const zip = String(a.postcode || '').trim();
          const primary = streetLine || String(r.name || '').trim() || city || String(r.display_name || '').split(',')[0].trim();
          const secondary = [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') || String(a.country || '');
          const label = primary && secondary && primary.toLowerCase() !== secondary.toLowerCase()
            ? `${primary}, ${secondary}`
            : (primary || secondary);
          addSuggestion({ label, primary: primary || label, secondary, lat: sLat, lng: sLng, city, state, zip, country: aCc });
          if (suggestions.length >= maxItems) break;
        }
      }
    } catch (_) {}
  }

  if (suggestions.length < 3 && (!cleanCc || cleanCc === 'US') && /\d+\s+[a-z]/i.test(cleanQ)) {
    try {
      const cenUrl = `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(cleanQ)}&benchmark=Public_AR_Current&format=json`;
      const cenRes = await fetch(cenUrl, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      if (cenRes.ok) {
        const cenData = await cenRes.json();
        for (const m of cenData?.result?.addressMatches || []) {
          const sLat = Number(m?.coordinates?.y), sLng = Number(m?.coordinates?.x);
          if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) continue;
          const ac = m.addressComponents || {};
          const matched = String(m.matchedAddress || cleanQ).trim();
          const parts = matched.split(',').map(s => s.trim());
          const primary = parts[0] || matched;
          const secondary = parts.slice(1).join(', ');
          addSuggestion({
            label: matched,
            primary,
            secondary,
            lat: sLat,
            lng: sLng,
            city: String(ac.city || '').trim(),
            state: String(ac.state || '').trim(),
            zip: String(ac.zip || '').trim(),
            country: 'US'
          });
          if (suggestions.length >= maxItems) break;
        }
      }
    } catch (_) {}
  }

  return { ok: true, q: cleanQ, suggestions: suggestions.slice(0, maxItems) };
}

module.exports = {
  BZR_EAT_KITCHENS,
  ensureEatKitchensTable,
  resolveUsZip,
  fetchLiveLocalVenues,
  listEatKitchens,
  addEatKitchen,
  removeEatKitchen,
  getRouteSteps,
  suggestUsAddresses
};
