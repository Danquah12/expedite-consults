// Multi-Channel Product Catalog Feed for Google Merchant Center, Meta Commerce Manager,
// Pinterest Merchant Program, and Bulk Marketplace CSV Exports (Walmart / TikTok Shop / Amazon / Newegg / Etsy).
const seasonalTechAdapter = require('./adapters/seasonal-tech');
const vitalRootAdapter = require('./adapters/vital-root');
const globalRootsAdapter = require('./adapters/global-roots');
const printfulAdapter = require('./adapters/printful');
const { getInventoryMap } = require('./_lib/inventory');
const { getStaticVideoMap, getMergedVideoMap } = require('./_lib/videos');
const { listUserListings } = require('./_lib/seller-listings');
const { ORGANIC_MARKET_ITEMS } = require('./_lib/organic-market');

const BASE_URL = (process.env.BAZAAR_BASE_URL || 'https://bazaar-standalone.vercel.app').trim().replace(/\/+$/, '');
const FEED_CACHE_TTL_MS = 20 * 60 * 1000;

let _feedCache = { ts: 0, items: [] };

const GOOGLE_CAT_MAP = {
  tech: 'Electronics > Electronics Accessories > Power > Power Adapters & Chargers',
  holiday: 'Home & Garden > Decor > Seasonal & Holiday Decorations > Holiday Ornaments',
  home: 'Home & Garden > Decor > Artwork > Decorative Plaques',
  threads: 'Apparel & Accessories > Clothing > Shirts & Tops',
  arena: 'Sporting Goods > Outdoor Recreation > Camping & Hiking > Backpacks',
  vault: 'Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Collectible Figurines',
  beauty: 'Health & Beauty > Personal Care > Cosmetics > Skin Care',
  pantry: 'Food, Beverages & Tobacco > Food Items > Seasonings & Spices > Herbs & Spices',
  vitalroot: 'Health & Beauty > Health Care > Fitness & Nutrition > Vitamins & Supplements',
  icebox: 'Apparel & Accessories > Jewelry > Necklaces',
  garage: 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Interior Fittings',
  books: 'Media > Books',
  deals: 'Home & Garden > Decor > Seasonal & Holiday Decorations > Holiday Ornaments'
};

function _resolveGoogleProductCategory(cat, title) {
  const t = String(title || '').toLowerCase();
  if (cat === 'books' || /\b(hardcover|paperback|comic|manga|storybook|coloring book|cookbook|novel)\b/i.test(t)) {
    return 'Media > Books';
  }
  if (/sparkling.*water|mineral water|seltzer|club soda/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Water > Sparkling Water';
  }
  if (/\bjuice\b|cranberry juice|apple juice|orange juice|cold-pressed juice/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Juice';
  }
  if (/kombucha/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Tea & Infusions > Kombucha';
  }
  if (/dealcoholized|non-alcoholic|hazy ipa|pilsner|craft brew|pinot|sauvignon/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Non-Alcoholic Beverages';
  }
  if (/\bcoffee\b|whole bean|espresso roast/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Coffee';
  }
  if (/matcha|chamomile|\btea\b|\bchai\b/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Tea & Infusions';
  }
  if (/oat.*milk|almond milk|plant milk|coconut milk/i.test(t)) {
    return 'Food, Beverages & Tobacco > Beverages > Milk';
  }
  if (/pasta|fusilli|spaghetti|macaroni|semolina|noodle/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Pasta & Noodles';
  }
  if (/baking flour|all-purpose.*flour|wheat flour|cornmeal/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients > Baking Flours & Meals';
  }
  if (/tortilla chips|potato chips|corn chips|pretzel|popcorn/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Snack Foods > Chips';
  }
  if (/frosting|icing|buttercream/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients > Frosting & Icing';
  }
  if (/olive oil|avocado oil|coconut oil|cooking oil|sesame oil/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients > Cooking Oils';
  }
  if (/scallop|salmon|\btuna\b|shrimp|cod|halibut|seafood|fish fillet/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Meat, Seafood & Eggs > Seafood';
  }
  if (/chicken breast|ground beef|steak|poultry|turkey|lamb|pork/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Meat, Seafood & Eggs > Meat';
  }
  if (/brown eggs|organic eggs|pasture.*eggs/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Meat, Seafood & Eggs > Eggs';
  }
  if (/cheddar|cheese|cultured.*butter|yogurt/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Dairy Products > Cheese';
  }
  if (/produce box|sweet potato|squash|potato medley|avocado|meyer lemon|honeycrisp|apple|pear|triple-berry|blueberr|strawberr|raspberr|baby spinach|kale|microgreens/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Fruits & Vegetables';
  }
  if (/rolled oats|quinoa|\bchia\b|hemp hearts|golden flax|superseed|oatmeal|\brice\b/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Grains, Rice & Cereal';
  }
  if (/\bhoney\b|comb honey|manuka/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces > Honey';
  }
  if (/almond.*butter|peanut.*butter|nut butter|cashew butter/i.test(t)) {
    return 'Food, Beverages & Tobacco > Food Items > Dips & Spreads > Nut Butters';
  }
  if (/plush doll|heirloom.*doll|\bdoll\b/i.test(t)) {
    return 'Toys & Games > Toys > Dolls, Playsets & Toy Figures > Dolls';
  }
  if (/beeswax.*wrap|food wrap/i.test(t)) {
    return 'Home & Garden > Kitchen & Dining > Food Storage > Food Wraps';
  }
  if (/sunscreen|spf\s*\d+/i.test(t)) {
    return 'Health & Beauty > Personal Care > Cosmetics > Skin Care > Sunscreen';
  }
  if (/castile.*soap|liquid soap|bar soap|soap club|body wash/i.test(t)) {
    return 'Health & Beauty > Personal Care > Cosmetics > Bath & Body > Body Wash';
  }
  if (/facial oil|green clay|mineral salt|deodorant|beard|serum|moisturizer|lotion/i.test(t)) {
    return 'Health & Beauty > Personal Care > Cosmetics > Skin Care';
  }
  if (/probiotic|vitamin\s*d|coq10|glucosamine|multivitamin|elderberry|lecithin|supplement|gummies/i.test(t)) {
    return 'Health & Beauty > Health Care > Fitness & Nutrition > Vitamins & Supplements';
  }
  if (/bikini|swimwear|swimsuit/i.test(t)) {
    return 'Apparel & Accessories > Clothing > Swimwear';
  }
  if (/\bsocks\b/i.test(t)) {
    return 'Apparel & Accessories > Clothing > Underwear & Socks > Socks';
  }
  if (/\bboot\b|\bboots\b|sneaker|\bshoe\b/i.test(t)) {
    return 'Apparel & Accessories > Shoes';
  }
  if (/solar panel/i.test(t)) {
    return 'Electronics > Electronics Accessories > Power > Solar Panels';
  }
  if (/car care|wheel.*cleaner|tire cleaner|wash and detail|ceramic.*kit/i.test(t)) {
    return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Maintenance > Vehicle Cleaners';
  }
  if (/steam iron|garment steamer/i.test(t)) {
    return 'Home & Garden > Household Appliances > Laundry Appliances > Irons & Garment Steamers';
  }
  if (/beach towel|bath towel|\btowel\b/i.test(t)) {
    return 'Home & Garden > Linens & Bedding > Towels';
  }
  if (/christmas tree|\bfir\b|flock tree|pine tree/i.test(t)) {
    return 'Home & Garden > Decor > Seasonal & Holiday Decorations > Christmas Trees';
  }
  if (/led|string light|twinkly|curtain light|icicle|fairy light/i.test(t)) {
    return 'Home & Garden > Decor > Seasonal & Holiday Decorations > Holiday String Lights';
  }
  if (/ornament|nutcracker|stocking|wreath|garland/i.test(t)) {
    return 'Home & Garden > Decor > Seasonal & Holiday Decorations > Holiday Ornaments';
  }
  if (/\brug\b|doormat|bath mat|floor mat/i.test(t)) {
    return 'Home & Garden > Decor > Rugs';
  }
  if (/pillow|cushion/i.test(t)) {
    return 'Home & Garden > Decor > Throw Pillows';
  }
  if (/blanket|throw|quilt|duvet|sleeping bag/i.test(t)) {
    return 'Home & Garden > Linens & Bedding > Bedding > Blankets';
  }
  if (/candle/i.test(t)) {
    return 'Home & Garden > Decor > Home Fragrance > Candles';
  }
  if (/mug|tumbler|water bottle|\bcup\b/i.test(t)) {
    return 'Home & Garden > Kitchen & Dining > Tableware > Drinkware > Mugs';
  }
  if (/backpack|tote|duffel|duffle|crossbody|shoulder bag|drawstring|fanny pack|gym bag|pouch/i.test(t)) {
    return 'Apparel & Accessories > Handbags, Wallets & Cases > Handbags';
  }
  if (/jacket|hoodie|sweater|vest|coat|cardigan|pullover|fleece|poncho/i.test(t)) {
    return 'Apparel & Accessories > Clothing > Outerwear > Coats & Jackets';
  }
  if (/\bhat\b|beanie|\bcap\b|\bknit\b/i.test(t)) {
    return 'Apparel & Accessories > Clothing Accessories > Hats';
  }
  if (/filament|\bpla\+?\b|\bpetg\b|\basa\b|3d.*resin/i.test(t)) {
    return 'Electronics > Print, Copy, Scan & Fax > Printer, Copier & Fax Machine Accessories > Printer Consumables > 3D Printer Filament';
  }
  if (/3d\s*print|extruder|curing\s*station|build\s*plate/i.test(t)) {
    return 'Electronics > Print, Copy, Scan & Fax > 3D Printers';
  }
  if (/gamepad|controller|joystick|arcade\s*stick|handheld\s*console|retro\s*handheld/i.test(t)) {
    return 'Electronics > Electronics Accessories > Computer Accessories > Game Controllers';
  }
  if (/rechargeable\s*batter|aa\s*batter|aaa\s*batter|battery\s*charger|lifepo4/i.test(t)) {
    return 'Electronics > Electronics Accessories > Power > Batteries';
  }
  if (/jogger|sweatpant|compression|gym\s*short|activewear|tank\s*top|t-shirt|\btee\b/i.test(t)) {
    return 'Apparel & Accessories > Clothing > Activewear > Activewear Tops';
  }
  if (/headphone|earbud|speaker|\bmic\b|audio/i.test(t)) {
    return 'Electronics > Audio > Audio Components > Headphones & Headsets';
  }
  if (/charger|power|cable|\bhub\b|adapter|dock/i.test(t)) {
    return 'Electronics > Electronics Accessories > Power > Power Adapters & Chargers';
  }
  if (/phone|ipad|airpod|wallet|\bcase\b/i.test(t)) {
    return 'Electronics > Communications > Telephony > Mobile Phone Accessories > Mobile Phone Cases';
  }
  if (/keyboard|mouse|desk|laptop|stand/i.test(t)) {
    return 'Electronics > Electronics Accessories > Cables';
  }
  return GOOGLE_CAT_MAP[cat] || 'Home & Garden > Decor > Artwork > Decorative Plaques';
}

function _invokeAdapter(handler, query = {}, timeoutMs = 12000) {
  return new Promise(resolve => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve([]);
      }
    }, timeoutMs);

    const mockReq = { method: 'GET', query };
    const headers = {};
    const mockRes = {
      statusCode: 200,
      setHeader(k, v) { headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(data) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(Array.isArray(data?.products) ? data.products : []);
        }
        return this;
      },
      end() {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve([]);
        }
        return this;
      }
    };

    Promise.resolve(handler(mockReq, mockRes)).catch(() => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve([]);
      }
    });
  });
}

function _stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function _xmlEsc(s) {
  return String(s || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function _csvEsc(s) {
  const txt = String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
  if (/[",]/.test(txt)) {
    return '"' + txt.replace(/"/g, '""') + '"';
  }
  return txt;
}

function _extractImages(p) {
  const out = [];
  const push = u => {
    const raw = typeof u === 'string' ? u : (u && typeof u.url === 'string' ? u.url : '');
    const clean = raw.trim();
    if (clean && /^https?:\/\//i.test(clean) && !out.includes(clean)) {
      out.push(clean);
    }
  };
  push(p.img);
  push(p.image);
  if (Array.isArray(p.images)) {
    for (const im of p.images) push(im);
  }
  return out;
}

const RESTRICTED_FEED_ITEM_RE =
  /\b(mucuna|kapikacchu|poppy|valerian|kratom|kava|cbd|thc|cannabis|ephedra|yohimbe|l-dopa|levodopa|nicotine|vape|prescription)\b/i;

// Explicit SKU blocklist for merchant-feed policy compliance (e.g. Pinterest/Google/Meta adult-content flags)
const BLOCKED_FEED_ITEM_IDS = new Set([
  'st_fantagraphics_10357604548854', // The Passion of Gengoroh Tagame: Master of Gay Erotic Manga Vol. 3
  'st_versobooks_8064330563645',     // Progress (Max Lawton) — cover nudity flagged by Pinterest
  'vr_banyan_botanicals_9182396678363' // Peak Desire for Her — sexual-wellness/libido supplement
]);

// Targeted adult/erotica/NSFW/libido filter (intentionally avoids generic words like "passion", "progress", or makeup "nude")
const RESTRICTED_ADULT_FEED_RE =
  /\b(erotic|erotica|hentai|bara\s+manga|pornograph\w*|bdsm|fetish|nsfw|sex\s+toy|vibrator|dildo|lingerie\s+bondage|gengoroh\s+tagame|explicit\s+sexual|adult\s+only|18\+\s+only|aphrodisiac|libido\s+enhance\w*|sexual\s+wellness)\b/i;

function _sanitizeFeedDescription(text, cat) {
  let out = String(text || '');
  if (cat === 'vitalroot' || cat === 'beauty') {
    out = out
      .replace(/\b(cure|cures|cured|curing|treat|treats|treated|treating|prevent disease|preventing disease)\b/gi, 'support')
      .replace(/\b(heal|heals|healing|relieve pain|pain relief)\b/gi, 'daily wellness support')
      .replace(/\b(anxiety|depression|insomnia|arthritis|diabetes|cancer|hypertension)\b/gi, 'everyday balance');
  }
  return out.replace(/\s+/g, ' ').trim();
}

function _normalizeItem(raw, invRec = null) {
  if (!raw || !raw.id || !raw.name) return null;
  const id = String(raw.id).trim();
  if (BLOCKED_FEED_ITEM_IDS.has(id)) return null;
  const title = _stripHtml(raw.name).slice(0, 150);
  if (!title) return null;

  const cat = String(raw.cat || 'home').trim().toLowerCase();
  const rawDesc = _stripHtml(raw.description || raw.desc || '');
  if (
    RESTRICTED_FEED_ITEM_RE.test(title) ||
    RESTRICTED_FEED_ITEM_RE.test(rawDesc) ||
    RESTRICTED_ADULT_FEED_RE.test(title) ||
    RESTRICTED_ADULT_FEED_RE.test(rawDesc)
  ) {
    return null;
  }

  const numPrice = typeof raw.numeric_price === 'number'
    ? raw.numeric_price
    : parseFloat(String(raw.price || '0').replace(/[$,]/g, ''));
  if (!numPrice || Number.isNaN(numPrice) || numPrice <= 0) return null;

  const images = _extractImages(raw);
  if (images.length === 0) return null;

  const sanitizedDesc = _sanitizeFeedDescription(rawDesc, cat);
  const description = (sanitizedDesc || `${title} — curated product from Bazaar (${cat}). Shipped with tracking from Expedite Consults LLC.`).slice(0, 2000);
  const priceStr = numPrice.toFixed(2);
  const isOverSized = /christmas tree|flock tree|fir tree|\b[7-9]'|\b1[0-2]'/i.test(`${title} ${cat}`);
  const shippingUsd = isOverSized ? '14.99' : (numPrice >= 75 ? '0.00' : '4.99');

  let isInStock = raw.in_stock !== false
    && raw.availability !== 'out_of_stock'
    && (raw.stock === undefined || Number(raw.stock) > 0);
  let stockQty = raw.stock !== undefined ? Math.max(0, Number(raw.stock) || 0) : 25;
  if (invRec) {
    isInStock = !invRec.paused && (invRec.fulfillmentSource === 'printful' || invRec.sellable > 0);
    stockQty = invRec.paused ? 0 : (invRec.fulfillmentSource === 'printful' ? 25 : invRec.sellable);
  }

  return {
    id,
    title,
    description,
    link: `${BASE_URL}/?product=${encodeURIComponent(id)}`,
    image_link: images[0],
    additional_image_links: images.slice(1, 6),
    price: priceStr,
    availability: isInStock ? 'in_stock' : 'out_of_stock',
    stock: stockQty,
    condition: 'new',
    brand: 'Bazaar',
    cat,
    google_product_category: _resolveGoogleProductCategory(cat, title),
    shipping_price: shippingUsd,
    source_url: String(raw.source_url || '').trim(),
    supplier_name: String(raw.supplier || '').trim(),
    wholesale_cost: Number(raw.wholesale_cost || 0),
    shipping_est: Number(raw.shipping_est || 5.5),
    cost_basis: (id.startsWith('pf_live_') || id.startsWith('cj_') || id.startsWith('w2b_')) ? 'verified_wholesale' : 'trade_wholesale_est'
  };
}

async function getFeedItems() {
  const now = Date.now();
  if (_feedCache.items.length > 0 && (now - _feedCache.ts) < FEED_CACHE_TTL_MS) {
    return _feedCache.items;
  }

  const [userListings, seasonal, vital, roots, printful, invMap] = await Promise.all([
    listUserListings({ limit: 300 }).catch(() => []),
    _invokeAdapter(seasonalTechAdapter, { limit: '3500', page: '1', feed: '1' }, 20000),
    _invokeAdapter(vitalRootAdapter, { limit: '1000', feed: '1' }, 15000),
    _invokeAdapter(globalRootsAdapter, { limit: '1500', feed: '1' }, 15000),
    _invokeAdapter(printfulAdapter, { limit: '800', feed: '1' }, 15000),
    getInventoryMap().catch(() => new Map())
  ]);

  const seen = new Set();
  const items = [];
  for (const raw of [...userListings, ...ORGANIC_MARKET_ITEMS, ...seasonal, ...vital, ...roots, ...printful]) {
    const invRec = (invMap && (invMap.get(String(raw.id || '')) || invMap.get(String(raw.sku || '')))) || null;
    const norm = _normalizeItem(raw, invRec);
    if (!norm || seen.has(norm.id)) continue;
    seen.add(norm.id);
    items.push(norm);
  }

  if (items.length > 0) {
    _feedCache = { ts: now, items };
  }
  return items;
}

function _withUtm(url, channel) {
  const sep = String(url || '').includes('?') ? '&' : '?';
  return `${url}${sep}utm_source=${encodeURIComponent(channel)}`;
}

function _buildGoogleXml(items) {
  const xmlItems = items.map(it => {
    const extras = it.additional_image_links
      .map(u => `      <g:additional_image_link>${_xmlEsc(u)}</g:additional_image_link>`)
      .join('\n');
    return `    <item>
      <g:id>${_xmlEsc(it.id)}</g:id>
      <g:title>${_xmlEsc(it.title)}</g:title>
      <g:description>${_xmlEsc(it.description)}</g:description>
      <g:link>${_xmlEsc(_withUtm(it.link, 'google'))}</g:link>
      <g:image_link>${_xmlEsc(it.image_link)}</g:image_link>
${extras ? extras + '\n' : ''}      <g:availability>${it.availability}</g:availability>
      <g:condition>${it.condition}</g:condition>
      <g:price>${it.price} USD</g:price>
      <g:brand>${_xmlEsc(it.brand)}</g:brand>
      <g:identifier_exists>false</g:identifier_exists>
      <g:google_product_category>${_xmlEsc(it.google_product_category)}</g:google_product_category>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Standard Tracked Shipping</g:service>
        <g:price>${it.shipping_price} USD</g:price>
      </g:shipping>
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Bazaar Marketplace Product Feed</title>
    <link>${BASE_URL}</link>
    <description>Live multi-category product catalog operated by Expedite Consults LLC</description>
${xmlItems}
  </channel>
</rss>`;
}

function _buildMetaCsv(items) {
  const header = 'id,title,description,availability,condition,price,link,image_link,brand,google_product_category,additional_image_link';
  const rows = items.map(it => [
    _csvEsc(it.id),
    _csvEsc(it.title),
    _csvEsc(it.description),
    it.availability === 'in_stock' ? 'in stock' : 'out of stock',
    it.condition,
    `${it.price} USD`,
    _csvEsc(_withUtm(it.link, 'facebook')),
    _csvEsc(it.image_link),
    _csvEsc(it.brand),
    _csvEsc(it.google_product_category),
    _csvEsc(it.additional_image_links.join(','))
  ].join(','));
  return [header, ...rows].join('\n');
}

function _buildPinterestCsv(items, vidMapInput) {
  const vidMap = vidMapInput || getStaticVideoMap();
  const header = 'id,title,description,link,image_link,price,availability,condition,brand,google_product_category,video_link';
  const rows = items.map(it => {
    const vUrl = String(vidMap[it.id]?.videoUrl || '').trim();
    const safeVideoUrl = /^https:\/\//i.test(vUrl) ? vUrl : '';
    return [
      _csvEsc(it.id),
      _csvEsc(it.title),
      _csvEsc(it.description),
      _csvEsc(_withUtm(it.link, 'pinterest')),
      _csvEsc(it.image_link),
      `${it.price} USD`,
      it.availability === 'in_stock' ? 'in stock' : 'out of stock',
      it.condition,
      _csvEsc(it.brand),
      _csvEsc(it.google_product_category),
      _csvEsc(safeVideoUrl)
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

function _buildMarketplaceCsv(items) {
  const header = 'sku,product_name,category,brand,price_usd,stock_qty,condition,shipping_usd,main_image_url,extra_images,description,product_url';
  const rows = items.map(it => [
    _csvEsc(it.id),
    _csvEsc(it.title),
    _csvEsc(it.google_product_category),
    _csvEsc(it.brand),
    it.price,
    String(it.stock ?? (it.availability === 'in_stock' ? 25 : 0)),
    it.condition,
    it.shipping_price,
    _csvEsc(it.image_link),
    _csvEsc(it.additional_image_links.join('|')),
    _csvEsc(it.description),
    _csvEsc(_withUtm(it.link, 'tiktok'))
  ].join(','));
  return [header, ...rows].join('\n');
}

function _htmlEsc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function _jsonLdEsc(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function _buildProductPageHtml(it) {
  const canonicalUrl = `${BASE_URL}/p/${encodeURIComponent(it.id)}`;
  const allImages = [it.image_link, ...it.additional_image_links];
  const shippingText = it.shipping_price === '0.00'
    ? 'FREE US Tracked Shipping (3–6 business days)'
    : `$${it.shipping_price} US Tracked Shipping (Free on orders $75+)`;

  const ogImages = allImages
    .map(u => `  <meta property="og:image" content="${_htmlEsc(u)}" />`)
    .join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: it.title,
    description: it.description,
    sku: it.id,
    image: allImages,
    brand: {
      '@type': 'Brand',
      name: it.brand
    },
    category: it.google_product_category,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'USD',
      price: it.price,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: 'Expedite Consults LLC'
      }
    }
  };

  const thumbsHtml = allImages.length > 1
    ? `<div class="thumbs">${allImages.map((u, idx) => `<img src="${_htmlEsc(u)}" alt="${_htmlEsc(it.title)} view ${idx + 1}" loading="lazy" onclick="document.getElementById('mainImg').src=this.src" />`).join('')}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${_htmlEsc(it.title)} | Bazaar Marketplace</title>
  <meta name="description" content="${_htmlEsc(it.description.slice(0, 160))}" />
  <link rel="canonical" href="${_htmlEsc(canonicalUrl)}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Bazaar Marketplace" />
  <meta property="og:title" content="${_htmlEsc(it.title)}" />
  <meta property="og:description" content="${_htmlEsc(it.description.slice(0, 300))}" />
  <meta property="og:url" content="${_htmlEsc(canonicalUrl)}" />
${ogImages}
  <meta property="product:price:amount" content="${_htmlEsc(it.price)}" />
  <meta property="product:price:currency" content="USD" />
  <meta property="product:availability" content="in stock" />
  <meta property="product:condition" content="new" />
  <meta property="product:brand" content="${_htmlEsc(it.brand)}" />
  <meta property="product:retailer_item_id" content="${_htmlEsc(it.id)}" />
  <script type="application/ld+json">${_jsonLdEsc(jsonLd)}</script>
  <script>
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '2296260087892095');
    fbq('track', 'PageView');
    fbq('track', 'ViewContent', {
      content_ids: [${JSON.stringify(it.id).replace(/</g, '\\u003c')}],
      content_name: ${JSON.stringify(it.title).replace(/</g, '\\u003c')},
      content_type: 'product',
      value: ${Number(it.price) || 0},
      currency: 'USD'
    });
  </script>
  <script>
    !function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");
    (function(){
      var sid = '';
      try {
        sid = localStorage.getItem('bzr_sid') || '';
        if (!sid) {
          sid = (window.crypto && typeof window.crypto.randomUUID === 'function')
            ? ('bzr_' + window.crypto.randomUUID())
            : ('bzr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10));
          localStorage.setItem('bzr_sid', sid);
        }
      } catch (_) { sid = 'bzr_' + Date.now().toString(36); }
      window.__bzrPinExtId = sid;
      pintrk('load', '2612376674169', { external_id: sid });
      pintrk('page');
      pintrk('track', 'pagevisit', {
        event_id: 'bzr_pv_' + ${JSON.stringify(String(it.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)).replace(/</g, '\\u003c')},
        value: ${Number(it.price) || 0},
        order_quantity: 1,
        currency: 'USD',
        line_items: [{
          product_id: ${JSON.stringify(it.id).replace(/</g, '\\u003c')},
          product_name: ${JSON.stringify(it.title).replace(/</g, '\\u003c')},
          product_brand: ${JSON.stringify(it.brand || 'Bazaar').replace(/</g, '\\u003c')},
          product_category: ${JSON.stringify(it.google_product_category || 'General').replace(/</g, '\\u003c')},
          product_price: ${Number(it.price) || 0},
          product_quantity: 1
        }]
      });
    })();
  </script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Inter,system-ui,-apple-system,sans-serif;background:#faf8f5;color:#1c1917;line-height:1.6}
    header{background:#ffffff;border-bottom:1px solid #e7e1d8;padding:14px 20px}
    .nav{max-width:1040px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
    .brand{font-family:Georgia,serif;font-weight:700;font-size:20px;color:#1c1917;text-decoration:none}
    .links{display:flex;flex-wrap:wrap;gap:14px;font-size:13px}
    .links a{color:#6b655e;text-decoration:none}
    .links a:hover{color:#b85c38}
    main{max-width:1040px;margin:28px auto;padding:0 20px}
    .card{background:#ffffff;border:1px solid #e7e1d8;border-radius:14px;padding:24px;display:grid;grid-template-columns:minmax(260px,1fr) 1.2fr;gap:28px}
    @media(max-width:760px){.card{grid-template-columns:1fr}}
    .main-img{width:100%;aspect-ratio:1/1;object-fit:contain;background:#f3efe9;border-radius:10px;border:1px solid #e7e1d8}
    .thumbs{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .thumbs img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #e7e1d8;cursor:pointer;background:#f3efe9}
    .badge{display:inline-block;background:#e8f2ec;color:#3f6b54;font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;margin-bottom:10px}
    h1{font-family:Georgia,serif;font-size:26px;line-height:1.25;margin-bottom:10px;color:#1c1917}
    .price{font-size:26px;font-weight:700;color:#1c1917;margin:8px 0}
    .meta{font-size:13px;color:#6b655e;margin-bottom:16px}
    .meta div{margin:3px 0}
    .desc{font-size:15px;color:#1c1917;margin:16px 0;padding-top:14px;border-top:1px solid #e7e1d8}
    .buy-box{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px}
    .qty-select,.promo-input{height:44px;border:1px solid #d6cfc4;border-radius:10px;padding:0 12px;font-size:14px;background:#fff;color:#1c1917}
    .qty-select{min-width:96px;width:auto;padding:0 26px 0 12px;font-weight:600}
    .promo-input{min-width:196px;width:auto;text-transform:uppercase}
    .cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;background:#b85c38;color:#ffffff;font-weight:700;font-size:15px;padding:0 22px;border-radius:10px;text-decoration:none;border:none;cursor:pointer}
    .cta:hover{opacity:.92}
    .cta:disabled{opacity:.6;cursor:wait}
    .cta-sec{display:inline-flex;align-items:center;justify-content:center;height:44px;background:#fff;color:#1c1917;font-weight:600;font-size:13px;padding:0 16px;border-radius:10px;text-decoration:none;border:1px solid #d6cfc4}
    .cta-sec:hover{background:#f5f0e8}
    .checkout-msg{margin-top:8px;font-size:13px;color:#b91c1c;min-height:18px}
    .trust-note{margin-top:6px;font-size:12px;color:#6b655e}
    footer{max-width:1040px;margin:24px auto 40px;padding:0 20px;font-size:12px;color:#6b655e}
  </style>
</head>
<body>
  <header>
    <div class="nav">
      <a class="brand" href="${BASE_URL}">Bazaar Marketplace</a>
      <nav class="links">
        <a href="${BASE_URL}">Storefront</a>
        <a href="${BASE_URL}/p">All Product URLs</a>
        <a href="${BASE_URL}/shipping-policy">Shipping Policy</a>
        <a href="${BASE_URL}/return-policy">Return Policy</a>
        <a href="${BASE_URL}/contact">Contact</a>
      </nav>
    </div>
  </header>
  <main>
    <article class="card">
      <div>
        <img id="mainImg" class="main-img" src="${_htmlEsc(it.image_link)}" alt="${_htmlEsc(it.title)}" />
        ${thumbsHtml}
      </div>
      <div>
        <span class="badge">In Stock · Ships from US</span>
        <h1>${_htmlEsc(it.title)}</h1>
        <div class="price">$${_htmlEsc(it.price)} USD</div>
        <div class="meta">
          <div><strong>Brand:</strong> ${_htmlEsc(it.brand)} (Expedite Consults LLC)</div>
          <div><strong>SKU:</strong> ${_htmlEsc(it.id)}</div>
          <div><strong>Category:</strong> ${_htmlEsc(it.google_product_category)}</div>
          <div><strong>Shipping:</strong> ${_htmlEsc(shippingText)}</div>
          <div><strong>Returns:</strong> 30-day returns via Expedite Consults LLC (Laurel, MD)</div>
        </div>
        <div class="buy-box">
          <select id="bzrQty" class="qty-select" aria-label="Quantity">
            <option value="1" selected>Qty 1</option>
            <option value="2">Qty 2</option>
            <option value="3">Qty 3</option>
            <option value="4">Qty 4</option>
            <option value="5">Qty 5</option>
          </select>
          <input id="bzrPromo" class="promo-input" type="text" placeholder="Promo: WELCOME10" aria-label="Promo code" />
          <button id="bzrBuyBtn" type="button" class="cta" onclick="window.__bzrStripeBuyNow && window.__bzrStripeBuyNow()">Buy Now on Bazaar &rarr;</button>
          <a class="cta-sec" href="${BASE_URL}/?product=${encodeURIComponent(it.id)}">Open Full Store</a>
        </div>
        <div class="trust-note">Secure Stripe Checkout · Card, Apple Pay &amp; Google Pay · Use code <strong>WELCOME10</strong> for 10% off</div>
        <div id="bzrBuyErr" class="checkout-msg" role="alert"></div>
        <div class="desc">${_htmlEsc(String(it.description || '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&'))}</div>
      </div>
    </article>
  </main>
  <footer>Operated by Expedite Consults LLC · Laurel, MD 20724 · Questions? kasiedu@expediteconsults.com</footer>
  <script>
    window.__bzrStripeBuyNow = async function () {
      var btn = document.getElementById('bzrBuyBtn');
      var errEl = document.getElementById('bzrBuyErr');
      var qtyEl = document.getElementById('bzrQty');
      var promoEl = document.getElementById('bzrPromo');
      if (errEl) errEl.textContent = '';
      if (btn) { btn.disabled = true; btn.textContent = 'Opening Stripe Checkout...'; }
      try {
        var qty = Math.max(1, parseInt(qtyEl ? qtyEl.value : '1', 10) || 1);
        var promo = promoEl ? String(promoEl.value || '').trim().toUpperCase() : '';
        var unitPrice = ${Number(it.price) || 0};
        var subtotal = unitPrice * qty;
        var shippingCost = subtotal >= 75 ? 0 : 4.99;
        var params = new URLSearchParams(window.location.search);
        var src = params.get('utm_source') || 'bazaar_product_page';
        if (typeof fbq === 'function') {
          try { fbq('track', 'InitiateCheckout', { content_ids: [${JSON.stringify(it.id).replace(/</g, '\\u003c')}], value: subtotal, currency: 'USD' }); } catch (_) {}
        }
        if (typeof pintrk === 'function') {
          try {
            pintrk('track', 'addtocart', {
              event_id: 'bzr_atc_' + ${JSON.stringify(String(it.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)).replace(/</g, '\\u003c')},
              value: Number(subtotal.toFixed(2)),
              order_quantity: qty,
              currency: 'USD',
              line_items: [{
                product_id: ${JSON.stringify(it.id).replace(/</g, '\\u003c')},
                product_name: ${JSON.stringify(it.title).replace(/</g, '\\u003c')},
                product_brand: ${JSON.stringify(it.brand || 'Bazaar').replace(/</g, '\\u003c')},
                product_category: ${JSON.stringify(it.google_product_category || 'General').replace(/</g, '\\u003c')},
                product_price: unitPrice,
                product_quantity: qty
              }]
            });
          } catch (_) {}
        }
        var res = await fetch('/api/stripe-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quickCheckout: true,
            items: [{
              id: ${JSON.stringify(it.id).replace(/</g, '\\u003c')},
              name: ${JSON.stringify(it.title).replace(/</g, '\\u003c')},
              price: unitPrice,
              qty: qty
            }],
            shippingCost: shippingCost,
            shippingLabel: shippingCost === 0 ? 'Free US Tracked Shipping' : 'US Tracked Shipping',
            couponCode: promo,
            trafficSource: src
          })
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.url) {
          throw new Error(data.error || 'Could not start Stripe Checkout. Please try again.');
        }
        window.location.href = data.url;
      } catch (e) {
        if (errEl) errEl.textContent = (e && e.message) ? e.message : 'Unable to reach Stripe Checkout.';
        if (btn) { btn.disabled = false; btn.innerHTML = 'Buy Now on Bazaar &rarr;'; }
      }
    };
  </script>
</body>
</html>`;
}

function _buildProductDirectoryHtml(items) {
  const groups = {};
  for (const it of items) {
    const key = it.google_product_category || 'General';
    if (!groups[key]) groups[key] = [];
    groups[key].push(it);
  }

  const sections = Object.keys(groups).sort().map(catName => {
    const cards = groups[catName].map(it => {
      const url = `${BASE_URL}/p/${encodeURIComponent(it.id)}`;
      return `<div class="row" data-search="${_htmlEsc((it.title + ' ' + it.id + ' ' + catName).toLowerCase())}">
        <img src="${_htmlEsc(it.image_link)}" alt="${_htmlEsc(it.title)}" loading="lazy" />
        <div class="info">
          <a class="title" href="${_htmlEsc(url)}">${_htmlEsc(it.title)}</a>
          <div class="sub">SKU: <code>${_htmlEsc(it.id)}</code> · <strong>$${_htmlEsc(it.price)} USD</strong></div>
          <div class="url">${_htmlEsc(url)}</div>
        </div>
        <button type="button" class="copy-btn" data-url="${_htmlEsc(url)}" onclick="copyUrl(this)">Copy URL</button>
      </div>`;
    }).join('');
    return `<section class="cat-sec"><h2>${_htmlEsc(catName)} (${groups[catName].length})</h2>${cards}</section>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Bazaar Product URL Directory (${items.length} SKUs) | Expedite Consults LLC</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Inter,system-ui,-apple-system,sans-serif;background:#faf8f5;color:#1c1917;line-height:1.5}
    header{background:#ffffff;border-bottom:1px solid #e7e1d8;padding:14px 20px}
    .nav{max-width:1040px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
    .brand{font-family:Georgia,serif;font-weight:700;font-size:20px;color:#1c1917;text-decoration:none}
    .links{display:flex;flex-wrap:wrap;gap:14px;font-size:13px}
    .links a{color:#6b655e;text-decoration:none}
    main{max-width:1040px;margin:24px auto;padding:0 20px}
    h1{font-family:Georgia,serif;font-size:26px;margin-bottom:6px}
    .lead{font-size:14px;color:#6b655e;margin-bottom:16px}
    .search{width:100%;padding:10px 14px;border:1px solid #e7e1d8;border-radius:10px;background:#ffffff;font-size:14px;margin-bottom:20px}
    .cat-sec{margin-bottom:24px}
    .cat-sec h2{font-size:16px;font-weight:700;margin-bottom:10px;color:#b85c38}
    .row{display:flex;align-items:center;gap:14px;background:#ffffff;border:1px solid #e7e1d8;border-radius:10px;padding:10px 12px;margin-bottom:8px}
    .row img{width:54px;height:54px;object-fit:cover;border-radius:8px;background:#f3efe9;flex-shrink:0}
    .info{flex:1;min-width:0}
    .title{font-weight:600;color:#1c1917;text-decoration:none;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .title:hover{color:#b85c38}
    .sub{font-size:12px;color:#6b655e}
    .url{font-size:11px;color:#6b655e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .copy-btn{background:#1c1917;color:#ffffff;border:none;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;flex-shrink:0}
    .copy-btn.copied{background:#3f6b54}
  </style>
</head>
<body>
  <header>
    <div class="nav">
      <a class="brand" href="${BASE_URL}">Bazaar Marketplace</a>
      <nav class="links">
        <a href="${BASE_URL}">Storefront</a>
        <a href="${BASE_URL}/feeds/marketplace.csv">Bulk CSV</a>
        <a href="${BASE_URL}/shipping-policy">Shipping Policy</a>
        <a href="${BASE_URL}/return-policy">Return Policy</a>
      </nav>
    </div>
  </header>
  <main>
    <h1>Bazaar Product URL Directory (${items.length} SKUs)</h1>
    <p class="lead">Server-rendered OpenGraph &amp; Schema.org product pages ready for TikTok Shop <strong>List with a URL</strong> or direct sharing.</p>
    <input class="search" type="search" placeholder="Search by product name, SKU, or category..." oninput="filterRows(this.value)" />
    ${sections}
  </main>
  <script>
    function copyUrl(btn){
      var u=btn.getAttribute('data-url');
      if(navigator.clipboard){navigator.clipboard.writeText(u);}
      btn.textContent='Copied!';btn.classList.add('copied');
      setTimeout(function(){btn.textContent='Copy URL';btn.classList.remove('copied');},1500);
    }
    function filterRows(q){
      var term=String(q||'').toLowerCase().trim();
      document.querySelectorAll('.row').forEach(function(r){
        r.style.display=!term||r.getAttribute('data-search').indexOf(term)!==-1?'flex':'none';
      });
    }
  </script>
</body>
</html>`;
}

function _buildSitemapXml(items) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const staticUrls = [
    { loc: `${BASE_URL}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${BASE_URL}/p`, priority: '0.9', changefreq: 'daily' },
    { loc: `${BASE_URL}/shipping-policy`, priority: '0.4', changefreq: 'monthly' },
    { loc: `${BASE_URL}/return-policy`, priority: '0.4', changefreq: 'monthly' },
    { loc: `${BASE_URL}/privacy-policy`, priority: '0.3', changefreq: 'monthly' },
    { loc: `${BASE_URL}/terms`, priority: '0.3', changefreq: 'monthly' },
    { loc: `${BASE_URL}/contact`, priority: '0.4', changefreq: 'monthly' }
  ];
  const entries = staticUrls.map(u =>
    `  <url><loc>${_xmlEsc(u.loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  );
  for (const it of items) {
    const loc = `${BASE_URL}/p/${encodeURIComponent(it.id)}`;
    entries.push(`  <url><loc>${_xmlEsc(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`;
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const format = String(req.query?.format || 'google').trim().toLowerCase();
    const items = await getFeedItems();

    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');

    if (format === 'sitemap') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      return res.status(200).send(_buildSitemapXml(items));
    }

    if (format === 'page') {
      const targetId = String(req.query?.id || '').trim();
      const lowerId = targetId.toLowerCase();
      const match = items.find(it => it.id === targetId) || items.find(it => it.id.toLowerCase() === lowerId);
      if (!match) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(404).send(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>Product Not Found | Bazaar Marketplace</title></head><body style="font-family:Inter,sans-serif;background:#faf8f5;color:#1c1917;padding:40px;text-align:center"><h1>Product not found</h1><p style="margin:12px 0;color:#6b655e">SKU <code>${_htmlEsc(targetId)}</code> was not found in the active catalog.</p><p><a href="${BASE_URL}/p" style="color:#b85c38">Browse all ${items.length} Bazaar product URLs &rarr;</a></p></body></html>`);
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(_buildProductPageHtml(match));
    }

    if (format === 'directory') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(_buildProductDirectoryHtml(items));
    }

    if (format === 'json') {
      const categories = {};
      for (const it of items) {
        categories[it.cat] = (categories[it.cat] || 0) + 1;
      }
      return res.status(200).json({
        ok: true,
        total_items: items.length,
        categories,
        feeds: {
          google_xml: `${BASE_URL}/feeds/google.xml`,
          meta_csv: `${BASE_URL}/feeds/meta.csv`,
          pinterest_csv: `${BASE_URL}/feeds/pinterest.csv`,
          marketplace_csv: `${BASE_URL}/feeds/marketplace.csv`
        },
        policies: {
          shipping: `${BASE_URL}/shipping-policy`,
          returns: `${BASE_URL}/return-policy`,
          privacy: `${BASE_URL}/privacy-policy`,
          terms: `${BASE_URL}/terms`,
          contact: `${BASE_URL}/contact`
        }
      });
    }

    if (format === 'meta') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="bazaar-meta-catalog.csv"');
      return res.status(200).send(_buildMetaCsv(items));
    }

    if (format === 'pinterest') {
      const { merged } = await getMergedVideoMap().catch(() => ({ merged: getStaticVideoMap() }));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="bazaar-pinterest-catalog.csv"');
      return res.status(200).send(_buildPinterestCsv(items, merged));
    }

    if (format === 'tiktok' || format === 'marketplace') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="bazaar-marketplace-catalog.csv"');
      return res.status(200).send(_buildMarketplaceCsv(items));
    }

    // Default: Google Merchant Center RSS 2.0 XML
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(_buildGoogleXml(items));
  } catch (err) {
    console.error('[BAZAAR PRODUCT FEED ERROR]', err);
    return res.status(500).json({ ok: false, error: 'Failed to generate product feed.' });
  }
};

module.exports.getFeedItems = getFeedItems;
module.exports._buildSitemapXml = _buildSitemapXml;
