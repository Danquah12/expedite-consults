// Serverless Neon Postgres helper, multi-source image finder, and consignment listing manager for Bazaar sellers.
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');
const { getFromEmail, getOwnerAlertEmail, isEmailConfigured } = require('./email');

globalThis._bzrUserListingsMem = globalThis._bzrUserListingsMem || [];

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

async function ensureSellerListingsTable() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrSellerListingsSchemaReady) return sql;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_user_listings (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      cat TEXT NOT NULL DEFAULT 'tech',
      subcat TEXT NOT NULL DEFAULT 'Sold by Bazaar',
      condition TEXT NOT NULL DEFAULT 'Like New',
      price NUMERIC(10,2) NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      image_url TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      image_source TEXT NOT NULL DEFAULT 'auto',
      seller_name TEXT NOT NULL DEFAULT 'Bazaar Seller',
      seller_email TEXT NOT NULL DEFAULT '',
      payout_method TEXT NOT NULL DEFAULT 'bank_ach',
      payout_handle TEXT NOT NULL DEFAULT '',
      fulfillment_mode TEXT NOT NULL DEFAULT 'bazaar_consignment',
      commission_pct NUMERIC(5,2) NOT NULL DEFAULT 13.00,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_user_listings_status ON bzr_user_listings (status, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_user_listings_email ON bzr_user_listings ((LOWER(seller_email)))`;
  globalThis._bzrSellerListingsSchemaReady = true;
  return sql;
}

function mapUserListingToProduct(row) {
  let gallery = [];
  try {
    const parsed = typeof row.gallery_json === 'string'
      ? JSON.parse(row.gallery_json || '[]')
      : (Array.isArray(row.gallery) ? row.gallery : []);
    if (Array.isArray(parsed)) {
      gallery = parsed.filter(u => typeof u === 'string' && /^https?:\/\//i.test(u));
    }
  } catch (_) {}

  const mainImg = String(row.image_url || gallery[0] || '').trim();
  const numPrice = Math.max(0, Number(row.price || 0));
  const commPct = Number(row.commission_pct || 13);

  return {
    id: String(row.id),
    sku: String(row.sku || ''),
    name: String(row.title || 'Bazaar Community Item'),
    title: String(row.title || 'Bazaar Community Item'),
    description: String(row.description || ''),
    cat: String(row.cat || 'tech'),
    subcat: String(row.subcat || 'Sold by Bazaar'),
    condition: String(row.condition || 'Like New'),
    price: `$${numPrice.toFixed(2)}`,
    numeric_price: numPrice,
    quantity: Math.max(1, Number(row.quantity || 1)),
    img: mainImg,
    images: gallery.length ? gallery : (mainImg ? [mainImg] : []),
    badge: 'community',
    brand: 'Bazaar Marketplace',
    platform: 'Bazaar',
    verified_real: true,
    is_user_listing: true,
    image_source: String(row.image_source || 'auto'),
    seller_name: String(row.seller_name || 'Bazaar Seller'),
    seller_email: String(row.seller_email || ''),
    payout_method: String(row.payout_method || 'bank_ach'),
    fulfillment_mode: String(row.fulfillment_mode || 'bazaar_consignment'),
    commission_pct: commPct,
    net_payout: Number((numPrice * (1 - commPct / 100)).toFixed(2)),
    status: String(row.status || 'active'),
    created_at: row.created_at || new Date().toISOString()
  };
}

const FILLER_WORDS = new Set([
  'selling', 'sell', 'barely', 'lightly', 'gently', 'used', 'great', 'good', 'mint', 'excellent',
  'perfect', 'condition', 'brand', 'new', 'like', 'open', 'box', 'boxed', 'unopened', 'sealed',
  'comes', 'with', 'includes', 'including', 'original', 'looking', 'my', 'our', 'your', 'the',
  'a', 'an', 'for', 'sale', 'and', 'or', 'of', 'in', 'on', 'to', 'very', 'nice', 'clean',
  'works', 'working', 'tested', 'authentic', 'real', 'only', 'worn', 'once', 'twice', 'size',
  'please', 'price', 'fast', 'free', 'shipping', 'extra', 'extras', 'item', 'product'
]);

const ALLOWED_CATS = new Set([
  'tech', 'threads', 'home', 'beauty', 'garage', 'arena', 'vault', 'books', 'pantry', 'vitalroot'
]);

function extractSearchQuery(description, title) {
  const raw = `${String(title || '').trim()} ${String(description || '').trim()}`.trim();
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]+/g, ' ')
    .split(/\s+/)
    .map(w => w.replace(/^[-.]+|[-.]+$/g, ''))
    .filter(w => w.length >= 2 && !FILLER_WORDS.has(w) && !/^\d+$/.test(w));

  const seen = new Set();
  const picked = [];
  for (const w of cleaned) {
    if (!seen.has(w)) {
      seen.add(w);
      picked.push(w);
      if (picked.length >= 6) break;
    }
  }
  return picked.join(' ') || String(title || description || 'featured gear').slice(0, 60).trim();
}

function inferCategory(text, explicitCat) {
  if (explicitCat && ALLOWED_CATS.has(String(explicitCat).trim())) {
    return String(explicitCat).trim();
  }
  const t = String(text || '').toLowerCase();
  if (/\b(headphones?|earbuds?|speakers?|cameras?|lenses?|laptops?|tablets?|phones?|keyboards?|mouses?|monitors?|3d\s*printers?|printers?|filaments?|consoles?|controllers?|gamepads?|drones?|smartwatch(?:es)?|chargers?|power\s*banks?|microphones?|routers?|tvs?|projectors?)\b/i.test(t)) {
    return 'tech';
  }
  if (/\b(hoodies?|jackets?|coats?|shirts?|tees?|t-shirts?|jeans|pants?|joggers?|dresses?|sneakers?|shoes?|boots?|hats?|beanies?|sweaters?|vests?|apparel|handbags?|totes?|backpacks?)\b/i.test(t)) {
    return 'threads';
  }
  if (/\b(espresso|coffee|blenders?|toasters?|air\s*fryers?|mixers?|lamps?|chairs?|desks?|rugs?|pillows?|blankets?|throws?|candles?|cookware|pans?|pots?|mugs?|tumblers?|furniture|decor)\b/i.test(t)) {
    return 'home';
  }
  if (/\b(serums?|cleansers?|moisturizers?|perfumes?|colognes?|makeup|lipsticks?|skincare|hair\s*dryers?|curlers?|beards?|shavers?|fragrances?|lotions?)\b/i.test(t)) {
    return 'beauty';
  }
  if (/\b(cars?|auto|automotive|dash\s*cams?|tires?|inflators?|power\s*stations?|solar|generators?|drills?|wrench(?:es)?|tools?|detailing|polishers?|jump\s*starters?)\b/i.test(t)) {
    return 'garage';
  }
  if (/\b(dumbbells?|yoga|tents?|sleeping\s*bags?|bicycles?|bikes?|helmets?|kayaks?|golf|tennis|pickleball|camping|hiking|treadmills?|fitness)\b/i.test(t)) {
    return 'arena';
  }
  if (/\b(watch(?:es)?|rings?|necklaces?|bracelets?|gold|silver|collectibles?|figurines?|vinyl|ornaments?|guitars?|pianos?)\b/i.test(t)) {
    return 'vault';
  }
  if (/\b(books?|novels?|hardcover|paperback|cookbooks?|textbooks?|comics?|manga)\b/i.test(t)) {
    return 'books';
  }
  if (/\b(vitamins?|supplements?|protein|creatine|collagen|herbal|matcha)\b/i.test(t)) {
    return 'vitalroot';
  }
  if (/\b(spices?|seasonings?|sauces?|teas?|snacks?|honey|chocolate|oils?)\b/i.test(t)) {
    return 'pantry';
  }
  return 'tech';
}

function inferCondition(text) {
  const t = String(text || '').toLowerCase();
  if (/brand\s*new|factory\s*sealed|unopened|\bnwt\b|never\s*opened|never\s*used/i.test(t)) return 'New';
  if (/barely\s*used|lightly\s*used|mint|like\s*new|used\s*once|used\s*twice|open\s*box/i.test(t)) return 'Like New';
  if (/scratched|worn|fair|scuff|ding/i.test(t)) return 'Fair';
  return 'Good';
}

function inferTitle(description, explicitTitle) {
  const rawTitle = String(explicitTitle || '').trim();
  if (rawTitle.length >= 3) return rawTitle.slice(0, 80);

  let text = String(description || '')
    .replace(/^(hi|hello|i'?m\s+selling|selling\s+my|looking\s+to\s+sell|up\s+for\s+sale\s+is|barely\s+used|lightly\s+used|brand\s+new)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 'Bazaar Marketplace Listing';
  const sentence = text.split(/[.!?\n]/)[0].trim();
  const capped = sentence.length > 72 ? sentence.slice(0, 69).replace(/\s+\S*$/, '') + '...' : sentence;
  return capped.charAt(0).toUpperCase() + capped.slice(1);
}

function _estimateFallbackPrice(text, cat) {
  const t = String(text || '').toLowerCase();
  const explicitMatch = t.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  if (explicitMatch) {
    const val = Number(explicitMatch[1]);
    if (val >= 5 && val <= 15000) return Number(val.toFixed(2));
  }
  if (/power\s*station|solar\s*generator|laptop|espresso|camera|printer/i.test(t)) return 199.00;
  if (/headphone|speaker|console|handheld|jacket|sneaker|monitor|drill/i.test(t)) return 79.00;
  if (/controller|gamepad|keyboard|hoodie|backpack|blender|Filament/i.test(t)) return 44.00;
  if (cat === 'books' || cat === 'pantry') return 22.00;
  return 49.00;
}

async function _searchBazaarCatalog(query) {
  try {
    const seasonalTechAdapter = require('../adapters/seasonal-tech');
    const items = await new Promise(resolve => {
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; resolve([]); } }, 5500);
      const mockReq = { method: 'GET', query: { q: query, limit: '8', page: '1' } };
      const mockRes = {
        setHeader() {},
        status() { return this; },
        json(data) {
          if (!done) {
            done = true;
            clearTimeout(timer);
            resolve(Array.isArray(data?.products) ? data.products : []);
          }
          return this;
        },
        end() {
          if (!done) { done = true; clearTimeout(timer); resolve([]); }
          return this;
        }
      };
      Promise.resolve(seasonalTechAdapter(mockReq, mockRes)).catch(() => {
        if (!done) { done = true; clearTimeout(timer); resolve([]); }
      });
    });

    const images = [];
    const prices = [];
    for (const p of items) {
      if (p && p.img && /^https?:\/\//i.test(p.img)) {
        images.push({
          url: p.img,
          title: String(p.name || query).slice(0, 80),
          source: 'bazaar_catalog',
          sourceLabel: 'Bazaar Catalog Match'
        });
      }
      const pr = Number(p?.numeric_price || 0);
      if (pr > 0) prices.push(pr);
    }
    return { images, prices };
  } catch (_) {
    return { images: [], prices: [] };
  }
}

async function _searchOpenverse(query) {
  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=8&mature=false`;
    const r = await fetch(url, {
      signal: AbortSignal.timeout(5500),
      headers: { Accept: 'application/json', 'User-Agent': 'BazaarMarketplace/1.0 (+https://bazaar-standalone.vercel.app)' }
    });
    if (!r.ok) return [];
    const j = await r.json();
    return (Array.isArray(j?.results) ? j.results : [])
      .map(x => ({
        url: String(x?.thumbnail || x?.url || '').trim(),
        title: String(x?.title || query).slice(0, 80),
        source: 'openverse',
        sourceLabel: 'Product Photo Match'
      }))
      .filter(x => /^https:\/\//i.test(x.url));
  } catch (_) {
    return [];
  }
}

async function _searchWikimedia(query) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=8&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json`;
    const r = await fetch(url, {
      signal: AbortSignal.timeout(5500),
      headers: { Accept: 'application/json', 'User-Agent': 'BazaarMarketplace/1.0 (+https://bazaar-standalone.vercel.app)' }
    });
    if (!r.ok) return [];
    const j = await r.json();
    const pages = Object.values(j?.query?.pages || {});
    const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
    return pages
      .map(p => {
        const info = Array.isArray(p?.imageinfo) ? p.imageinfo[0] : null;
        if (!info || !allowedMime.has(String(info.mime || '').toLowerCase())) return null;
        const imgUrl = String(info.thumburl || info.url || '').trim();
        if (!/^https:\/\//i.test(imgUrl)) return null;
        return {
          url: imgUrl,
          title: String(p.title || query).replace(/^File:/i, '').replace(/\.[^.]+$/, '').slice(0, 80),
          source: 'wikimedia',
          sourceLabel: 'Verified Photo Match'
        };
      })
      .filter(Boolean);
  } catch (_) {
    return [];
  }
}

async function _generateGeminiStudioPhoto(description, title) {
  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) return null;

  const prompt = `Clean commercial studio product photograph on soft warm neutral background, softbox key lighting, sharp focus, zero text, zero watermarks, e-commerce hero shot of: ${String(title || description || '').slice(0, 260)}`;
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(14000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['IMAGE'] }
        })
      }
    );
    if (!r.ok) return null;
    const data = await r.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find(pt => pt?.inlineData?.data && pt?.inlineData?.mimeType);
    if (!imgPart) return null;

    const mime = String(imgPart.inlineData.mimeType || 'image/png');
    const b64 = String(imgPart.inlineData.data || '');
    const blobToken = String(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || '').trim();
    if (blobToken) {
      try {
        const { put } = require('@vercel/blob');
        const ext = mime.includes('jpeg') ? 'jpg' : 'png';
        const buf = Buffer.from(b64, 'base64');
        const filename = `bazaar-seller-photos/bzr_${Date.now().toString(36)}.${ext}`;
        const uploaded = await put(filename, buf, { access: 'public', contentType: mime });
        if (uploaded && uploaded.url) {
          return {
            url: uploaded.url,
            title: title || 'Bazaar AI Studio Photo',
            source: 'gemini_ai',
            sourceLabel: 'AI Studio Photo'
          };
        }
      } catch (_) {}
    }
    return null;
  } catch (_) {
    return null;
  }
}

async function findProductImagesAndSuggestions({ description, title, category, generateAi = false } = {}) {
  const rawDesc = String(description || '').trim();
  const rawTitle = String(title || '').trim();
  const combined = `${rawTitle} ${rawDesc}`.trim();
  const searchQuery = extractSearchQuery(rawDesc, rawTitle);
  const inferredCat = inferCategory(combined, category);
  const inferredCond = inferCondition(combined);
  const inferredTitle = inferTitle(rawDesc, rawTitle);

  const [catOut, ovImgs, wmImgs] = await Promise.all([
    _searchBazaarCatalog(searchQuery),
    _searchOpenverse(searchQuery),
    _searchWikimedia(searchQuery)
  ]);

  const seenUrls = new Set();
  const ranked = [];
  const pushImg = (item) => {
    if (!item || !item.url || seenUrls.has(item.url)) return;
    seenUrls.add(item.url);
    ranked.push(item);
  };

  if (generateAi || (catOut.images.length + ovImgs.length + wmImgs.length) < 2) {
    const aiImg = await _generateGeminiStudioPhoto(rawDesc, inferredTitle);
    if (aiImg) pushImg(aiImg);
  }

  for (const im of catOut.images.slice(0, 3)) pushImg(im);
  for (const im of ovImgs.slice(0, 4)) pushImg(im);
  for (const im of wmImgs.slice(0, 4)) pushImg(im);

  let suggestedPrice = _estimateFallbackPrice(combined, inferredCat);
  if (catOut.prices.length) {
    const sorted = [...catOut.prices].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const condFactor = inferredCond === 'New' ? 0.95 : inferredCond === 'Like New' ? 0.85 : inferredCond === 'Fair' ? 0.65 : 0.75;
    suggestedPrice = Number(Math.max(8, median * condFactor).toFixed(2));
  }

  return {
    images: ranked.slice(0, 6),
    suggestions: {
      title: inferredTitle,
      category: inferredCat,
      condition: inferredCond,
      suggestedPrice,
      estimatedPayout: Number((suggestedPrice * 0.87).toFixed(2)),
      searchQuery
    }
  };
}

async function listUserListings({ cat = '', q = '', sellerEmail = '', limit = 100 } = {}) {
  const safeLim = Math.max(1, Math.min(250, Number(limit) || 100));
  const cleanEmail = String(sellerEmail || '').trim().toLowerCase();
  const cleanCat = String(cat || '').trim().toLowerCase();
  const cleanQ = String(q || '').trim().toLowerCase();

  let rows = [];
  try {
    const sql = await ensureSellerListingsTable();
    if (sql) {
      if (cleanEmail) {
        rows = await sql`
          SELECT * FROM bzr_user_listings
          WHERE LOWER(seller_email) = ${cleanEmail} AND status != 'deleted'
          ORDER BY created_at DESC LIMIT ${safeLim}
        `;
      } else {
        rows = await sql`
          SELECT * FROM bzr_user_listings
          WHERE status = 'active'
          ORDER BY created_at DESC LIMIT ${safeLim}
        `;
      }
    }
  } catch (_) {}

  if (!rows.length && globalThis._bzrUserListingsMem.length) {
    rows = globalThis._bzrUserListingsMem.filter(r => {
      if (cleanEmail) return String(r.seller_email || '').toLowerCase() === cleanEmail && r.status !== 'deleted';
      return r.status === 'active';
    });
  }

  let mapped = rows.map(mapUserListingToProduct);
  if (cleanCat && cleanCat !== 'all' && cleanCat !== 'deals') {
    mapped = mapped.filter(p => p.cat === cleanCat);
  }
  if (cleanQ) {
    const terms = cleanQ.split(/\s+/).filter(Boolean);
    mapped = mapped.filter(p => {
      const hay = `${p.title} ${p.description} ${p.cat} ${p.condition}`.toLowerCase();
      return terms.every(t => hay.includes(t));
    });
  }
  return mapped.slice(0, safeLim);
}

async function _sendNewListingEmail({ listing }) {
  if (!isEmailConfigured()) return false;
  try {
    const apiKey = String(process.env.RESEND_API_KEY || '').trim();
    if (!apiKey) return false;
    const ownerEmail = getOwnerAlertEmail();
    const recipients = [listing.seller_email, ownerEmail].filter(Boolean);
    if (!recipients.length) return false;

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#faf8f5;color:#1c1917">
        <div style="background:#fff;border:1px solid #e7e1d8;border-radius:16px;padding:24px">
          <div style="font-size:18px;font-weight:800;letter-spacing:.08em;margin-bottom:8px">BAZAAR</div>
          <h2 style="margin:0 0 8px;font-size:20px">Your item is now live on Bazaar!</h2>
          <p style="font-size:14px;color:#57534e;line-height:1.5">We matched your product photo and published your listing. Whenever a shopper buys it via Stripe Checkout, Bazaar emails you a prepaid shipping label and releases your 87% payout (\$${listing.net_payout.toFixed(2)}).</p>
          ${listing.img ? `<img src="${listing.img}" alt="" style="width:140px;height:140px;object-fit:cover;border-radius:12px;border:1px solid #ece6dd;margin:10px 0" />` : ''}
          <div style="font-size:15px;font-weight:700">${listing.title}</div>
          <div style="font-size:14px;color:#0f766e;font-weight:700;margin-top:4px">${listing.price} · Your Payout: \$${listing.net_payout.toFixed(2)}</div>
          <div style="margin-top:16px"><a href="https://bazaar-standalone.vercel.app/?q=${encodeURIComponent(listing.title)}" style="display:inline-block;background:#1c1917;color:#fff;text-decoration:none;padding:10px 18px;border-radius:9px;font-size:13px;font-weight:700">View Live on Bazaar →</a></div>
        </div>
      </div>`;

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: getFromEmail(),
        to: [...new Set(recipients)],
        subject: `Live on Bazaar: ${listing.title} (${listing.price})`,
        html
      })
    });
    return true;
  } catch (_) {
    return false;
  }
}

async function createUserListing(input = {}) {
  const id = `usr_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;
  const sku = String(input.sku || `BZR-U${Date.now().toString(36).toUpperCase().slice(-5)}`).trim().slice(0, 40);
  const title = inferTitle(input.description, input.title);
  const description = String(input.description || title).trim().slice(0, 2000);
  const cat = inferCategory(`${title} ${description}`, input.category);
  const condition = ['New', 'Like New', 'Good', 'Fair'].includes(input.condition)
    ? input.condition
    : inferCondition(description);
  const price = Number(Math.max(1, Math.min(25000, Number(input.price || 49.99))).toFixed(2));
  const quantity = Math.max(1, Math.min(500, parseInt(input.quantity, 10) || 1));

  let imageUrl = String(input.imageUrl || '').trim();
  let imageSource = String(input.imageSource || 'auto').trim();
  let gallery = Array.isArray(input.gallery) ? input.gallery.filter(u => /^https?:\/\//i.test(String(u))) : [];

  if (!/^https?:\/\//i.test(imageUrl)) {
    const found = await findProductImagesAndSuggestions({ description, title, category: cat, generateAi: false });
    if (found.images.length) {
      imageUrl = found.images[0].url;
      imageSource = found.images[0].source || 'auto';
      gallery = found.images.map(im => im.url);
    }
  }
  if (imageUrl && !gallery.includes(imageUrl)) gallery.unshift(imageUrl);

  const sellerName = String(input.sellerName || 'Bazaar Seller').trim().slice(0, 80);
  const sellerEmail = String(input.sellerEmail || '').trim().toLowerCase().slice(0, 120);
  const payoutMethod = String(input.payoutMethod || 'bank_ach').trim().slice(0, 40);
  const payoutHandle = String(input.payoutHandle || sellerEmail).trim().slice(0, 120);
  const fulfillmentMode = String(input.fulfillmentMode || 'bazaar_consignment').trim().slice(0, 40);
  const commissionPct = 13.00;
  const subcat = 'Sold by Bazaar';

  const record = {
    id,
    sku,
    title,
    description,
    cat,
    subcat,
    condition,
    price,
    quantity,
    image_url: imageUrl,
    gallery_json: JSON.stringify(gallery.slice(0, 6)),
    image_source: imageSource,
    seller_name: sellerName,
    seller_email: sellerEmail,
    payout_method: payoutMethod,
    payout_handle: payoutHandle,
    fulfillment_mode: fulfillmentMode,
    commission_pct: commissionPct,
    status: 'active',
    created_at: new Date().toISOString()
  };

  try {
    const sql = await ensureSellerListingsTable();
    if (sql) {
      await sql`
        INSERT INTO bzr_user_listings (
          id, sku, title, description, cat, subcat, condition, price, quantity,
          image_url, gallery_json, image_source, seller_name, seller_email,
          payout_method, payout_handle, fulfillment_mode, commission_pct, status
        ) VALUES (
          ${record.id}, ${record.sku}, ${record.title}, ${record.description}, ${record.cat},
          ${record.subcat}, ${record.condition}, ${record.price}, ${record.quantity},
          ${record.image_url}, ${record.gallery_json}, ${record.image_source}, ${record.seller_name},
          ${record.seller_email}, ${record.payout_method}, ${record.payout_handle},
          ${record.fulfillment_mode}, ${record.commission_pct}, ${record.status}
        )
      `;
    }
  } catch (dbErr) {
    console.warn('[BAZAAR USER LISTING DB SAVE WARN]', dbErr.message);
  }

  globalThis._bzrUserListingsMem.unshift(record);
  const product = mapUserListingToProduct(record);
  _sendNewListingEmail({ listing: product }).catch(() => {});
  return product;
}

async function deleteUserListing({ id, sellerEmail = '', isAdmin = false } = {}) {
  const cleanId = String(id || '').trim();
  const cleanEmail = String(sellerEmail || '').trim().toLowerCase();
  if (!cleanId) return { ok: false, error: 'Missing listing id.' };

  let updated = false;
  try {
    const sql = await ensureSellerListingsTable();
    if (sql) {
      const rows = isAdmin
        ? await sql`UPDATE bzr_user_listings SET status = 'paused' WHERE id = ${cleanId} RETURNING id`
        : await sql`UPDATE bzr_user_listings SET status = 'paused' WHERE id = ${cleanId} AND LOWER(seller_email) = ${cleanEmail} RETURNING id`;
      if (rows.length > 0) updated = true;
    }
  } catch (_) {}

  const memIdx = globalThis._bzrUserListingsMem.findIndex(r => r.id === cleanId && (isAdmin || String(r.seller_email || '').toLowerCase() === cleanEmail));
  if (memIdx >= 0) {
    globalThis._bzrUserListingsMem[memIdx].status = 'paused';
    updated = true;
  }

  return updated ? { ok: true, id: cleanId } : { ok: false, error: 'Listing not found or email mismatch.' };
}

module.exports = {
  ensureSellerListingsTable,
  mapUserListingToProduct,
  findProductImagesAndSuggestions,
  listUserListings,
  createUserListing,
  deleteUserListing
};
