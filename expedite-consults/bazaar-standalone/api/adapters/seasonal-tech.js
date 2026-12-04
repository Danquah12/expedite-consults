// Real Seasonal, Christmas, Winter & Technology Live Catalog Adapter
// Sources real multi-angle products across Electronics, Holiday/Christmas Decor, and Winter Essentials
// Strictly white-labeled under Bazaar Storefront categories (tech, home, threads, arena, vault, beauty, holiday, deals).
const { filterAndRankProducts } = require('../_lib/search');
const CATALOG_CACHE_TTL_MS = 30 * 60 * 1000;

let _seasonalCache = { ts: 0, items: [], categoryCounts: {}, seasonCounts: {} };
const _ebooksCache = new Map();

const SEASONAL_TECH_STORES = [
  // Consumer Technology & Smart Devices
  {
    id: 'keychron',
    supplier: 'Keychron',
    url: 'https://www.keychron.com/products.json?limit=120',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'satechi',
    supplier: 'Satechi',
    url: 'https://satechi.net/products.json?limit=120',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'sharge',
    supplier: 'SHARGE',
    url: 'https://sharge.com/products.json?limit=120',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'moft',
    supplier: 'MOFT',
    url: 'https://www.moft.us/products.json?limit=120',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'skullcandy',
    supplier: 'Skullcandy',
    url: 'https://www.skullcandy.com/products.json?limit=120',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'twinkly',
    supplier: 'Twinkly',
    url: 'https://twinkly.com/products.json?limit=120',
    group: 'christmas_tech',
    brandLabel: 'Bazaar TechVault'
  },
  // Christmas & Holiday Decor / Collectibles
  {
    id: 'kingofchristmas',
    supplier: 'King of Christmas',
    url: 'https://www.kingofchristmas.com/products.json?limit=120',
    group: 'christmas',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'thechristmaspalace',
    supplier: 'Christmas Palace',
    url: 'https://www.thechristmaspalace.com/products.json?limit=120',
    group: 'christmas',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'oldworldchristmas',
    supplier: 'Old World Christmas',
    url: 'https://oldworldchristmas.com/products.json?limit=120',
    group: 'ornaments',
    brandLabel: 'Bazaar Vault'
  },
  {
    id: 'homesick',
    supplier: 'Homesick',
    url: 'https://homesick.com/products.json?limit=120',
    group: 'winter_home',
    brandLabel: 'Bazaar HomeBase'
  },
  // Winter Heated Apparel, Fleece, Blankets & Cold-Weather Self-Care
  {
    id: 'ororo',
    supplier: 'ORORO',
    url: 'https://www.ororowear.com/products.json?limit=120',
    group: 'winter_apparel',
    brandLabel: 'Bazaar Threads'
  },
  {
    id: 'cotopaxi',
    supplier: 'Cotopaxi',
    url: 'https://www.cotopaxi.com/products.json?limit=120',
    group: 'winter_outdoor',
    brandLabel: 'Bazaar Arena'
  },
  {
    id: 'barefootdreams',
    supplier: 'Barefoot Dreams',
    url: 'https://www.barefootdreams.com/products.json?limit=120',
    group: 'winter_cozy',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'rumpl',
    supplier: 'Rumpl',
    url: 'https://www.rumpl.com/products.json?limit=120',
    group: 'winter_cozy',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'sundayafternoons',
    supplier: 'Sunday Afternoons',
    url: 'https://www.sundayafternoons.com/products.json?limit=120',
    group: 'winter_hats',
    brandLabel: 'Bazaar Threads'
  },
  {
    id: 'brooklinen',
    supplier: 'Brooklinen',
    url: 'https://www.brooklinen.com/products.json?limit=120',
    group: 'winter_care',
    brandLabel: 'Bazaar Glow Up'
  },
  // Global Vendors (Australia, UK, Europe, Canada, Japan, Africa)
  {
    id: 'orbitkey',
    supplier: 'Orbitkey',
    url: 'https://www.orbitkey.com/products.json?limit=40',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'quadlock',
    supplier: 'Quad Lock',
    url: 'https://www.quadlockcase.com/products.json?limit=40',
    group: 'tech',
    brandLabel: 'Bazaar Garage'
  },
  {
    id: 'frankgreen',
    supplier: 'Frank Green',
    url: 'https://frankgreen.com/products.json?limit=40',
    currencyMultiplier: 0.715,
    group: 'winter_home',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'mous',
    supplier: 'Mous',
    url: 'https://www.mous.co/products.json?limit=40',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'nativeunion',
    supplier: 'Native Union',
    url: 'https://www.nativeunion.com/products.json?limit=40',
    group: 'tech',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'rains',
    supplier: 'Rains',
    url: 'https://www.rains.com/products.json?limit=40',
    group: 'winter_apparel',
    brandLabel: 'Bazaar Threads'
  },
  {
    id: 'tentree',
    supplier: 'Tentree',
    url: 'https://www.tentree.com/products.json?limit=40',
    group: 'winter_apparel',
    brandLabel: 'Bazaar Threads'
  },
  {
    id: 'kinto',
    supplier: 'Kinto',
    url: 'https://kinto-usa.com/products.json?limit=40',
    group: 'winter_home',
    brandLabel: 'Bazaar HomeBase'
  },
  {
    id: 'sheayeleen',
    supplier: 'Shea Yeleen',
    url: 'https://sheayeleen.com/products.json?limit=40',
    group: 'winter_care',
    brandLabel: 'Bazaar Glow Up'
  },
  // Verified Live Beauty & Personal Care Brands
  {
    id: 'colourpop',
    supplier: 'ColourPop',
    url: 'https://colourpop.com/products.json?limit=45',
    group: 'beauty_makeup',
    brandLabel: 'Bazaar Glow Up'
  },
  {
    id: 'nativecos',
    supplier: 'Native',
    url: 'https://www.nativecos.com/products.json?limit=45',
    group: 'beauty_personal',
    brandLabel: 'Bazaar Glow Up'
  },
  {
    id: 'beardbrand',
    supplier: 'Beardbrand',
    url: 'https://www.beardbrand.com/products.json?limit=40',
    group: 'beauty_grooming',
    brandLabel: 'Bazaar Glow Up'
  },
  {
    id: 'tower28',
    supplier: 'Tower 28',
    url: 'https://tower28beauty.com/products.json?limit=40',
    group: 'beauty_skincare',
    brandLabel: 'Bazaar Glow Up'
  },
  {
    id: 'cocokind',
    supplier: 'Cocokind',
    url: 'https://cocokind.com/products.json?limit=40',
    group: 'beauty_skincare',
    brandLabel: 'Bazaar Glow Up'
  },
  {
    id: 'versedskin',
    supplier: 'Versed',
    url: 'https://www.versedskin.com/products.json?limit=40',
    group: 'beauty_skincare',
    brandLabel: 'Bazaar Glow Up'
  },
  // Verified Live Automotive, Detailing, Portable Power & Gaming Gear
  {
    id: 'chemicalguys',
    supplier: 'Chemical Guys',
    url: 'https://www.chemicalguys.com/products.json?limit=35',
    group: 'auto_care',
    brandLabel: 'Bazaar Garage'
  },
  {
    id: 'adamspolishes',
    supplier: 'Adams Polishes',
    url: 'https://adamspolishes.com/products.json?limit=35',
    group: 'auto_care',
    brandLabel: 'Bazaar Garage'
  },
  {
    id: 'jackery',
    supplier: 'Jackery',
    url: 'https://www.jackery.com/products.json?limit=30',
    group: 'auto_power',
    brandLabel: 'Bazaar Garage'
  },
  {
    id: 'ecoflow',
    supplier: 'EcoFlow',
    url: 'https://us.ecoflow.com/products.json?limit=30',
    group: 'auto_power',
    brandLabel: 'Bazaar Garage'
  },
  {
    id: 'glorious',
    supplier: 'Glorious Gaming',
    url: 'https://www.gloriousgaming.com/products.json?limit=35',
    group: 'gaming_gear',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'hyperx',
    supplier: 'HyperX',
    url: 'https://hyperx.com/products.json?limit=35',
    group: 'gaming_gear',
    brandLabel: 'Bazaar TechVault'
  },
  {
    id: 'kontrolfreek',
    supplier: 'KontrolFreek',
    url: 'https://www.kontrolfreek.com/products.json?limit=35',
    group: 'gaming_console',
    brandLabel: 'Bazaar TechVault'
  },
  // Verified Live Physical Bookstores (Print Books: Hardcover, Paperback, Comics, Cookbooks & Art Books)
  {
    id: 'chroniclebooks',
    supplier: 'Chronicle Books',
    url: 'https://www.chroniclebooks.com/products.json?limit=35',
    group: 'books_general',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'nyrb',
    supplier: 'NYRB Classics',
    url: 'https://www.nyrb.com/products.json?limit=35',
    group: 'books_fiction',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'versobooks',
    supplier: 'Verso Books',
    url: 'https://www.versobooks.com/products.json?limit=35',
    group: 'books_nonfiction',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'fantagraphics',
    supplier: 'Fantagraphics',
    url: 'https://www.fantagraphics.com/products.json?limit=35',
    group: 'books_comics',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'booklarder',
    supplier: 'Book Larder',
    url: 'https://www.booklarder.com/products.json?limit=30',
    group: 'books_cooking',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'gestalten',
    supplier: 'Gestalten',
    url: 'https://us.gestalten.com/products.json?limit=30',
    group: 'books_art',
    brandLabel: 'Bazaar Books'
  },
  {
    id: 'elegoo',
    supplier: 'ELEGOO',
    url: 'https://us.elegoo.com/products.json?limit=80',
    group: 'tech',
    brandLabel: 'Bazaar Maker Tech'
  },
  {
    id: 'jayo',
    supplier: 'JAYO 3D',
    url: 'https://www.jayo3d.com/products.json?limit=80',
    group: 'tech',
    brandLabel: 'Bazaar Maker Tech'
  },
  {
    id: 'eblmall',
    supplier: 'EBL',
    url: 'https://www.eblmall.com/products.json?limit=80',
    group: 'auto_power',
    brandLabel: 'Bazaar Power'
  },
  {
    id: 'bluetti',
    supplier: 'BLUETTI',
    url: 'https://www.bluettipower.com/products.json?limit=80',
    group: 'auto_power',
    brandLabel: 'Bazaar Power'
  },
  {
    id: '8bitdo',
    supplier: '8BitDo',
    url: 'https://shop.8bitdo.com/products.json?limit=80',
    group: 'gaming_console',
    brandLabel: 'Bazaar Gaming'
  },
  {
    id: 'retroid',
    supplier: 'Retroid',
    url: 'https://www.goretroid.com/products.json?limit=80',
    group: 'gaming_console',
    brandLabel: 'Bazaar Gaming'
  },
  {
    id: 'youngla',
    supplier: 'YoungLA',
    url: 'https://www.youngla.com/products.json?limit=80',
    group: 'streetwear',
    brandLabel: 'Bazaar Threads'
  },
  {
    id: 'unitree',
    supplier: 'Unitree',
    url: 'https://shop.unitree.com/products.json?limit=40',
    group: 'tech',
    brandLabel: 'Bazaar Robotics'
  }
];

const NON_RETAIL_RE = /gift card|e-gift|shipping protection|route package|reservation card|spare bulb|replacement part|replacement ear|battery only|power adapter only|open[- ]?box|refurbished|case of \d+|wholesale case|warranty|protection plan|digital download|mws_fee|adhesive tape kit|cable only|\$1\s*reservation|discount bundle addon|ribbon bundle|\bdeposit\b|pre[- ]?order deposit|sample pack only/i;

const SUPPLIER_SCRUB_RE = /\b(keychron|satechi|sharge|moft|skullcandy|twinkly|king of christmas|old world christmas|christmas palace|thechristmaspalace|homesick|ororo|cotopaxi|barefoot dreams|rumpl|chappywrap|sunday afternoons|brooklinen|orbitkey|quad\s*lock|frank\s*green|mous|native\s*union|rains|tentree|kinto|shea\s*yeleen|colourpop|nativecos|native|beardbrand|tower\s*28|cocokind|versed|chemical\s*guys|adam'?s\s*polishes|jackery|ecoflow|glorious\s*gaming|glorious|hyperx|kontrolfreek|printful|wholesale2b|cjdropshipping|elegoo|jayo\s*3d|jayo3d|jayo|eblmall|ebl|bluetti\s*power|bluetti|8bitdo|goretroid|retroid|youngla|unitree)\b(?:\.com|\.net|\.co)?/gi;

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizePublicText(text, fallbackBrand = 'Bazaar') {
  return String(text || '')
    .replace(/\b(black\s*friday|cyber\s*monday|doorbuster|amazon|ebay|prime\s*day)\b/gi, '')
    .replace(/from\s*\$[\d,.]+\s*(?:after\s+auto\s+discount)?/gi, '')
    .replace(/after\s+auto\s+discount/gi, '')
    .replace(SUPPLIER_SCRUB_RE, fallbackBrand)
    .replace(/\bBazaar\s+Bazaar\b/gi, 'Bazaar')
    .replace(/^[🖤🔥⚡✨✦★☆|•·–—:\-\s]+/, '')
    .replace(/\s*\|\s*\|+/g, ' | ')
    .replace(/^[\|\-:\s]+|[\|\-:\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function classifyProduct(raw, store) {
  const tagsArr = Array.isArray(raw.tags)
    ? raw.tags
    : String(raw.tags || '').split(',').map(s => s.trim()).filter(Boolean);
  const title = String(raw.title || '').trim();
  const ptype = String(raw.product_type || '').trim();
  const combined = `${title} ${ptype} ${tagsArr.join(' ')} ${stripHtml(raw.body_html || '').slice(0, 260)}`.toLowerCase();

  let cat = 'home';
  let subcat = 'Seasonal Collection';
  const sTags = new Set(['all']);

  if (store.group === 'tech') {
    cat = 'tech';
    sTags.add('tech');
    if (/3d\s*print|filament|\bpla\+?\b|\bpetg\b|\basa\b|resin|extruder|nozzle|build\s*plate|curing\s*station/i.test(combined)) {
      subcat = '3D Printers & Filament';
      sTags.add('3d_printing');
      sTags.add('maker');
    } else if (/robot|quadruped|humanoid|lidar|actuator|go2|g1/i.test(combined)) {
      subcat = 'Smart Robotics & Maker Tech';
      sTags.add('robotics');
      sTags.add('maker');
    } else if (/keyboard|keycap|qmk|switch|numpad/i.test(combined)) {
      subcat = 'Mechanical Keyboard';
      sTags.add('keyboards');
    } else if (/headphone|earbud|headset|anc|audio|speaker|slvr|slyr|session/i.test(combined)) {
      subcat = 'Wireless Headphones & Audio';
      sTags.add('audio');
    } else if (/power bank|charger|gan|magsafe|usb-c|hub|dock|hdmi|adapter|wallet stand|folio|stand/i.test(combined)) {
      subcat = 'USB-C Charger & Tech Hub';
      sTags.add('charging');
    } else {
      subcat = 'Smart Tech Gear';
      sTags.add('smarthome');
    }
    if (/gift|bundle|wireless|anc|stand|power bank|keyboard/i.test(combined)) {
      sTags.add('holiday');
    }
  } else if (store.group === 'christmas_tech') {
    if (/power supply|power adapter|replacement cable|extension cord/i.test(combined)) {
      cat = 'tech';
      subcat = 'Smart Power & Adapters';
      sTags.add('tech');
      sTags.add('charging');
    } else {
      sTags.add('christmas');
      sTags.add('holiday');
      sTags.add('lights');
      sTags.add('tech');
      if (/controller|smart|app|pro|dots|squares|line|curtain|matrix/i.test(combined)) {
        cat = 'tech';
        subcat = 'Smart LED Holiday Lights';
        sTags.add('smarthome');
      } else {
        cat = 'home';
        subcat = 'LED Christmas String Lights';
      }
    }
  } else if (store.group === 'ornaments') {
    cat = 'vault';
    subcat = 'Glass Christmas Ornament';
    sTags.add('christmas');
    sTags.add('holiday');
    sTags.add('ornaments');
  } else if (store.group === 'christmas') {
    sTags.add('christmas');
    sTags.add('holiday');
    if (/ornament|nutcracker|figurine|snowman|santa|reindeer|angel|finial/i.test(combined)) {
      cat = 'vault';
      subcat = 'Holiday Collectible & Ornament';
      sTags.add('ornaments');
    } else if (/light|led|pre-lit|twinkle|icicle/i.test(combined) && !/tree|wreath|garland/i.test(combined)) {
      cat = 'home';
      subcat = 'Holiday LED Decor';
      sTags.add('lights');
    } else if (/tree|flock|fir|pine|spruce|cypress/i.test(combined)) {
      cat = 'home';
      subcat = 'Artificial Christmas Tree';
      sTags.add('trees');
    } else if (/wreath|garland/i.test(combined)) {
      cat = 'home';
      subcat = 'Christmas Wreath & Garland';
      sTags.add('trees');
    } else {
      cat = 'home';
      subcat = 'Christmas Home Decor';
      sTags.add('trees');
    }
  } else if (store.group === 'winter_home') {
    cat = 'home';
    subcat = 'Holiday Scented Candle';
    sTags.add('winter');
    sTags.add('christmas');
    sTags.add('holiday');
    sTags.add('cozy');
  } else if (store.group === 'winter_apparel') {
    sTags.add('winter');
    sTags.add('holiday');
    sTags.add('heated');
    if (/glove|mitten|sock|hand warmer|foot/i.test(combined)) {
      cat = 'arena';
      subcat = 'Heated Winter Gear';
    } else {
      cat = 'threads';
      subcat = 'Heated Winter Jacket & Vest';
    }
  } else if (store.group === 'winter_outdoor') {
    sTags.add('winter');
    sTags.add('holiday');
    if (/pack|backpack|duffel|hip|sling|bag|pouch|collar/i.test(combined)) {
      cat = 'arena';
      subcat = 'All-Weather Outdoor Pack';
    } else {
      cat = 'threads';
      subcat = 'Winter Fleece & Outerwear';
      sTags.add('heated');
    }
  } else if (store.group === 'winter_hats') {
    cat = 'threads';
    subcat = 'Winter Hat & Cold-Weather Knit';
    sTags.add('winter');
    sTags.add('holiday');
    sTags.add('cozy');
  } else if (store.group === 'winter_cozy') {
    sTags.add('winter');
    sTags.add('holiday');
    sTags.add('cozy');
    if (/sleeping bag|camp|wrap sack|stroller/i.test(combined)) {
      cat = 'arena';
      subcat = 'Thermal Winter Camp Gear';
    } else if (/throw|blanket|pillow|cushion|bedding/i.test(combined)) {
      cat = 'home';
      subcat = 'Cozy Winter Throw Blanket';
    } else if (/poncho|cardigan|pullover|sweater|robe|pant|jogger|sock|slipper|wrap/i.test(combined)) {
      cat = 'threads';
      subcat = 'Cozy Winter Knitwear';
    } else {
      cat = 'home';
      subcat = 'Cozy Winter Throw Blanket';
    }
  } else if (store.group === 'winter_care') {
    sTags.add('winter');
    sTags.add('holiday');
    sTags.add('cozy');
    if (/scrunchie|eye mask|robe|silk.*pillowcase|slipper|pajama|spa|soap|butter|balm|lotion/i.test(combined) && !/curtain|sheet|duvet/i.test(combined)) {
      cat = 'beauty';
      subcat = 'Personal Care & Spa';
      sTags.add('beauty');
      sTags.add('personal_care');
    } else {
      cat = 'home';
      subcat = 'Cozy Winter Bedding & Throws';
    }
  } else if (store.group.startsWith('beauty_')) {
    cat = 'beauty';
    sTags.add('beauty');
    if (store.group === 'beauty_makeup') {
      subcat = 'Makeup & Color';
      sTags.add('makeup');
    } else if (store.group === 'beauty_personal') {
      subcat = 'Body & Personal Care';
      sTags.add('personal_care');
    } else if (store.group === 'beauty_grooming') {
      subcat = 'Men\'s Grooming & Beard Care';
      sTags.add('mens_grooming');
    } else {
      subcat = 'Skin Care & Derm';
      sTags.add('skincare');
      sTags.add('derm');
    }
    if (/lipstick|lip\s*gloss|lip\s*balm|blush|mascara|shadow|palette|liner|concealer|foundation|bronzer|highlight|tint|cheeks|lash/i.test(combined)) {
      sTags.add('makeup');
    }
    if (/serum|cleanser|moistur|retinol|ceramide|spf|sunscreen|acid|barrier|acne|cream|toner|mask|pore|exfoliat|sos|mist|skincare/i.test(combined)) {
      sTags.add('skincare');
      sTags.add('derm');
    }
    if (/shampoo|conditioner|hair|scalp|curl|comb|dryer|styling/i.test(combined)) {
      sTags.add('haircare');
    }
    if (/perfume|cologne|eau de|fragrance|scent|body spray/i.test(combined)) {
      sTags.add('fragrance');
    }
    if (/deodorant|body wash|soap|lotion|wash|hygiene|toothpaste|mouthwash|floss|shave/i.test(combined)) {
      sTags.add('personal_care');
    }
    if (/beard|mustache|utility bar|groom|men/i.test(combined)) {
      sTags.add('mens_grooming');
    }
    if (/brush|sponge|applicator|tweez|tool|bag|pouch|mirror/i.test(combined)) {
      sTags.add('tools');
    }
    if (/set|kit|bundle|duo|trio|collection|gift|holiday|mini|vault/i.test(combined)) {
      sTags.add('gift_sets');
      sTags.add('holiday');
    }
  } else if (store.group === 'auto_care') {
    cat = 'garage';
    subcat = 'Car Care & Detailing';
    sTags.add('garage');
    sTags.add('car_care');
    if (/kit|bundle|bucket|set|gift|winter|snow|ice/i.test(combined)) {
      sTags.add('holiday');
      if (/winter|snow|ice|salt/i.test(combined)) sTags.add('cold_weather');
    }
  } else if (store.group === 'auto_power') {
    cat = 'garage';
    subcat = 'Portable Power & Cold-Weather Gear';
    sTags.add('garage');
    sTags.add('power_stations');
    sTags.add('cold_weather');
    sTags.add('outdoor');
    sTags.add('holiday');
  } else if (store.group === 'gaming_gear' || store.group === 'gaming_console') {
    cat = 'tech';
    subcat = store.group === 'gaming_console' ? 'Console Controllers & Gear' : 'PC Gaming Peripherals & Audio';
    sTags.add('tech');
    sTags.add('gaming');
    sTags.add('holiday');
    if (store.group === 'gaming_console' || /playstation|ps5|ps4|xbox|nintendo|switch|controller|thumbstick|console/i.test(combined)) {
      sTags.add('console');
    }
    if (/keyboard|mouse|mousepad|switch|keycap|pad/i.test(combined)) {
      sTags.add('keyboards');
      sTags.add('pc_gaming');
    }
    if (/headset|mic|quadcast|earbud|cloud|audio|headphone/i.test(combined)) {
      sTags.add('audio');
    }
    if (/pc|gaming|esports|rgb|dpi|fps|wireless/i.test(combined)) {
      sTags.add('pc_gaming');
    }
  } else if (store.group.startsWith('books_')) {
    cat = 'books';
    sTags.add('books');
    sTags.add('print');
    sTags.add('holiday');
    if (store.group === 'books_fiction') {
      subcat = 'Literary Fiction & Classics';
      sTags.add('fiction');
    } else if (store.group === 'books_nonfiction') {
      subcat = 'History, Culture & Nonfiction';
      sTags.add('nonfiction');
      sTags.add('history');
    } else if (store.group === 'books_comics') {
      subcat = 'Graphic Novels & Comics';
      sTags.add('comics');
      sTags.add('fiction');
    } else if (store.group === 'books_cooking') {
      subcat = 'Cookbooks & Culinary';
      sTags.add('cooking');
    } else if (store.group === 'books_art') {
      subcat = 'Art, Architecture & Design Books';
      sTags.add('art');
    } else {
      subcat = 'Hardcover & Paperback Books';
    }
    if (/novel|fiction|stories|story|romance|mystery|thriller|sci-fi|fantasy|poems|poetry/i.test(combined)) sTags.add('fiction');
    if (/cook|kitchen|baking|recipe|food|chef|cocktail|wine|coffee|tea/i.test(combined)) sTags.add('cooking');
    if (/art|design|architecture|photo|illustration|typography|fashion/i.test(combined)) sTags.add('art');
    if (/kids|children|picture book|fairy|board book|young/i.test(combined)) sTags.add('kids');
    if (/business|finance|wealth|strategy|leader|work|startup|money/i.test(combined)) sTags.add('business');
    if (/history|politics|philosophy|essay|memoir|biography|science/i.test(combined)) sTags.add('nonfiction');
    if (/mystery|noir|crime|detective|suspense/i.test(combined)) sTags.add('mystery');
  } else if (store.group === 'streetwear') {
    cat = 'threads';
    subcat = /hoodie|sweatshirt|jacket|zip/i.test(combined)
      ? 'Streetwear Hoodies & Outerwear'
      : /jogger|short|pant|sweatpant/i.test(combined)
        ? 'Athletic Joggers & Bottoms'
        : 'Streetwear & Fitness Apparel';
    sTags.add('threads');
    sTags.add('streetwear');
    sTags.add('fitness');
    sTags.add('holiday');
  }

  return { cat, subcat, season_tags: [...sTags] };
}

function extractVariantMeta(raw, fallbackImg) {
  const variants = Array.isArray(raw.variants) ? raw.variants : [];
  const options = Array.isArray(raw.options) ? raw.options : [];
  let colorPos = -1, sizePos = -1;
  for (const opt of options) {
    const oname = String(opt?.name || '').toLowerCase();
    if (/color|colour|finish|style/.test(oname) && colorPos === -1) colorPos = opt.position || 1;
    if (/size/.test(oname) && sizePos === -1) sizePos = opt.position || 2;
  }

  const colorsMap = new Map();
  const sizesSet = new Set();
  for (const v of variants) {
    if (colorPos > 0) {
      const cv = v['option' + colorPos];
      if (cv && cv !== 'Default Title' && !colorsMap.has(cv) && colorsMap.size < 12) {
        colorsMap.set(cv, {
          color: String(cv),
          color_code: '#6b655e',
          image: v.featured_image?.src || fallbackImg || ''
        });
      }
    }
    if (sizePos > 0) {
      const sv = v['option' + sizePos];
      if (sv && sv !== 'Default Title' && sizesSet.size < 10) {
        sizesSet.add(String(sv));
      }
    }
  }
  return {
    colors: [...colorsMap.values()],
    sizes: [...sizesSet]
  };
}

async function fetchStoreCatalog(store) {
  const resp = await fetch(store.url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; BazaarCommerce/1.0)',
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(7000)
  });
  if (!resp.ok) throw new Error(`${store.supplier} HTTP ${resp.status}`);
  const data = await resp.json();
  const rawList = Array.isArray(data.products) ? data.products : [];
  const normalized = [];

  for (const raw of rawList) {
    if (!raw || !raw.title) continue;
    if (NON_RETAIL_RE.test(`${raw.title || ''} ${raw.product_type || ''}`)) continue;

    const images = (Array.isArray(raw.images) ? raw.images : [])
      .map(i => (typeof i === 'string' ? i : i?.src))
      .filter(src => typeof src === 'string' && src.startsWith('https://'))
      .slice(0, 8);
    if (!images.length) continue;

    const variants = Array.isArray(raw.variants) ? raw.variants : [];
    const availableVariants = variants.filter(v => v && v.available !== false && parseFloat(v.price || '0') > 0);
    const pricedVariant = availableVariants[0] || variants.find(v => parseFloat(v?.price || '0') > 0);
    if (!pricedVariant) continue;
    const isInStock = availableVariants.length > 0;
    const stockEst = isInStock ? Math.min(50, availableVariants.length * 10) : 0;

    const fx = Number(store.currencyMultiplier || 1);
    const COMPETITIVE_USD_CAPS = {
      st_frankgreen_8148514046011: 42.95,
      st_gestalten_15540517044543: 109.99,
    };
    const itemIdKey = `st_${store.id}_${raw.id}`;
    let numericPrice = Number((parseFloat(pricedVariant.price) * fx).toFixed(2));
    if (COMPETITIVE_USD_CAPS[itemIdKey] && numericPrice > COMPETITIVE_USD_CAPS[itemIdKey]) {
      numericPrice = COMPETITIVE_USD_CAPS[itemIdKey];
    }
    if (!numericPrice || numericPrice <= 1) continue;

    const rawCompareAt = (parseFloat(pricedVariant.compare_at_price || '0') || 0) * fx;
    const compareAt = COMPETITIVE_USD_CAPS[itemIdKey] && rawCompareAt <= numericPrice
      ? Number((parseFloat(pricedVariant.price) * fx).toFixed(2))
      : Number(rawCompareAt.toFixed(2));
    const oldPrice = compareAt > numericPrice ? `$${compareAt.toFixed(2)}` : null;
    const discountPct = compareAt > numericPrice ? Math.round(((compareAt - numericPrice) / compareAt) * 100) : 0;
    const directWholesaleFloor = Number((Math.ceil(((numericPrice * 0.58) + 5.5 + 0.30) / 0.771) - 0.01).toFixed(2));
    const badge = oldPrice ? 'deal' : (images.length > 1 ? 'new' : null);

    const { cat, subcat, season_tags } = classifyProduct(raw, store);
    const enrichedTags = new Set(season_tags);
    if (numericPrice <= 25) enrichedTags.add('under25');
    if (numericPrice <= 50) enrichedTags.add('under50');
    if (discountPct >= 25) enrichedTags.add('doorbusters');
    if (cat === 'home') enrichedTags.add('home_kitchen');
    if (cat === 'beauty') enrichedTags.add('beauty');
    if (cat === 'threads') enrichedTags.add('fashion');
    if (cat === 'arena') enrichedTags.add('sports');
    if (cat === 'vault') enrichedTags.add('toys_vault');
    if (cat === 'books') {
      enrichedTags.add('books');
      if (numericPrice <= 20) enrichedTags.add('under20');
    }
    if (discountPct > 0 || oldPrice) enrichedTags.add('deals');

    const cleanTitle = sanitizePublicText(raw.title, 'Bazaar');
    if (!cleanTitle || cleanTitle.length < 3) continue;
    const rawDesc = sanitizePublicText(stripHtml(raw.body_html || ''), 'Bazaar').slice(0, 420);
    const description = rawDesc || `${cleanTitle} — curated ${subcat.toLowerCase()} by Bazaar.`;
    const sku = String(pricedVariant.sku || `ST-${store.id.slice(0, 3).toUpperCase()}-${raw.id}`);
    const vMeta = extractVariantMeta(raw, images[0]);
    const storeOrigin = new URL(store.url).origin;
    const directSourceUrl = raw.handle ? `${storeOrigin}/products/${encodeURIComponent(raw.handle)}` : storeOrigin;

    normalized.push({
      id: `st_${store.id}_${raw.id}`,
      raw_id: raw.id,
      sku,
      name: cleanTitle,
      title: cleanTitle,
      brand: cat === 'books' ? 'Bazaar Books' : 'Bazaar',
      storefront_brand: cat === 'books' ? 'Bazaar Books' : 'Bazaar',
      cat,
      subcat,
      category: subcat,
      season_tags: [...enrichedTags],
      img: images[0],
      image: images[0],
      images,
      colors: vMeta.colors,
      sizes: vMeta.sizes,
      price: `$${numericPrice.toFixed(2)}`,
      numeric_price: numericPrice,
      old_price: oldPrice,
      discount_pct: discountPct,
      wholesale_floor_price: directWholesaleFloor,
      wholesale_cost: Number((numericPrice * 0.58).toFixed(2)),
      shipping_est: 5.5,
      badge,
      quantity: stockEst,
      stock: stockEst,
      in_stock: isInStock,
      availability: isInStock ? 'in_stock' : 'out_of_stock',
      variant_count: variants.length || 1,
      supplier: store.supplier,
      platform: 'Bazaar',
      source_url: directSourceUrl,
      description,
      verified_real: true
    });
  }
  return normalized;
}

function interleaveStoreBuckets(buckets) {
  const out = [];
  let idx = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (idx < bucket.length) {
        out.push(bucket[idx]);
        added = true;
      }
    }
    idx++;
  }
  return out;
}

async function getSeasonalTechCatalog() {
  if (_seasonalCache.items.length && Date.now() - _seasonalCache.ts < CATALOG_CACHE_TTL_MS) {
    return _seasonalCache;
  }

  const settled = await Promise.allSettled(SEASONAL_TECH_STORES.map(fetchStoreCatalog));
  const buckets = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && Array.isArray(res.value) && res.value.length) {
      buckets.push(res.value);
    }
  }

  if (!buckets.length) {
    throw new Error('Seasonal & Tech catalog feeds are temporarily unreachable.');
  }

  const interleaved = interleaveStoreBuckets(buckets);
  const categoryCounts = {};
  const seasonCounts = {};
  for (const item of interleaved) {
    categoryCounts[item.cat] = (categoryCounts[item.cat] || 0) + 1;
    if (item.old_price) categoryCounts.deals = (categoryCounts.deals || 0) + 1;
    for (const st of item.season_tags || []) {
      seasonCounts[st] = (seasonCounts[st] || 0) + 1;
    }
  }

  _seasonalCache = {
    ts: Date.now(),
    items: interleaved,
    categoryCounts,
    seasonCounts
  };
  return _seasonalCache;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const page = Math.max(parseInt(req.query?.page || '1', 10) || 1, 1);
      const maxLimit = req.query?.feed === '1' ? 4000 : 48;
      const limit = Math.min(Math.max(parseInt(req.query?.limit || '16', 10) || 16, 1), maxLimit);
      const hasOffset = req.query?.offset !== undefined && req.query?.offset !== '';
      const cat = (req.query?.cat || '').trim().toLowerCase();
      const sub = (req.query?.sub || 'all').trim().toLowerCase();
      const q = (req.query?.q || '').trim().toLowerCase();
      const sortParam = (req.query?.sort || 'id:asc').trim().toLowerCase();
      const mode = (req.query?.mode || '').trim().toLowerCase();

      if (mode === 'ebooks') {
        const cacheKey = `${page}::${q}::${limit}`;
        const cached = _ebooksCache.get(cacheKey);
        if (cached && Date.now() - cached.ts < CATALOG_CACHE_TTL_MS) {
          return res.status(200).json(cached.payload);
        }
        const fallbackClassics = [
          { id: 'dig_ol_pride_prejudice', name: 'Pride and Prejudice', author: 'Jane Austen', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24347578M-M.jpg', genres: ['Classic Fiction', 'Romance'], read_url: 'https://archive.org/details/prideprejudice00aust?view=theater', epub_url: 'https://archive.org/download/prideprejudice00aust/prideprejudice00aust.epub' },
          { id: 'dig_ol_frankenstein', name: 'Frankenstein; Or, The Modern Prometheus', author: 'Mary Shelley', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24344089M-M.jpg', genres: ['Gothic Fiction', 'Sci-Fi'], read_url: 'https://archive.org/details/frankensteinormo00shelrich?view=theater', epub_url: 'https://archive.org/download/frankensteinormo00shelrich/frankensteinormo00shelrich.epub' },
          { id: 'dig_ol_christmas_carol', name: 'A Christmas Carol', author: 'Charles Dickens', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24345198M-M.jpg', genres: ['Holiday Classic', 'Fiction'], read_url: 'https://archive.org/details/achristmascarol00dickgoog?view=theater', epub_url: 'https://archive.org/download/achristmascarol00dickgoog/achristmascarol00dickgoog.epub' },
          { id: 'dig_ol_moby_dick', name: 'Moby-Dick; or, The Whale', author: 'Herman Melville', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24347438M-M.jpg', genres: ['Adventure', 'Classic Literature'], read_url: 'https://archive.org/details/mobydickorwhale00melv?view=theater', epub_url: 'https://archive.org/download/mobydickorwhale00melv/mobydickorwhale00melv.epub' },
          { id: 'dig_ol_great_gatsby', name: 'The Great Gatsby', author: 'F. Scott Fitzgerald', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL32127677M-M.jpg', genres: ['Modern Classic', 'Fiction'], read_url: 'https://archive.org/details/thegreatgatsby_202101?view=theater', epub_url: 'https://archive.org/download/thegreatgatsby_202101/thegreatgatsby_202101.epub' },
          { id: 'dig_ol_dracula', name: 'Dracula', author: 'Bram Stoker', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24343341M-M.jpg', genres: ['Gothic Horror', 'Classic'], read_url: 'https://archive.org/details/dracula00stok?view=theater', epub_url: 'https://archive.org/download/dracula00stok/dracula00stok.epub' },
          { id: 'dig_ol_sherlock_holmes', name: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24347664M-M.jpg', genres: ['Mystery', 'Detective Fiction'], read_url: 'https://archive.org/details/adventuresofshe00doyl?view=theater', epub_url: 'https://archive.org/download/adventuresofshe00doyl/adventuresofshe00doyl.epub' },
          { id: 'dig_ol_meditations', name: 'Meditations', author: 'Marcus Aurelius', price: 'Free', numeric_price: 0, format: 'digital', is_free_digital: true, img: 'https://covers.openlibrary.org/b/olid/OL24346245M-M.jpg', genres: ['Philosophy', 'Stoicism'], read_url: 'https://archive.org/details/meditationsofmar00marc?view=theater', epub_url: 'https://archive.org/download/meditationsofmar00marc/meditationsofmar00marc.epub' }
        ];
        try {
          const searchQ = q || 'classic literature fiction';
          const fetchLim = Math.min(limit * 2, 32);
          const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQ)}&has_fulltext=true&ebook_access=public&limit=${fetchLim}&page=${page}&fields=key,title,author_name,cover_i,ia,subject,first_publish_year`;
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 9000);
          const olRes = await fetch(olUrl, {
            signal: ctrl.signal,
            headers: {
              Accept: 'application/json',
              'User-Agent': 'BazaarBooks/1.0 (+https://bazaar-standalone.vercel.app)'
            }
          });
          clearTimeout(tid);
          if (!olRes.ok) throw new Error(`HTTP ${olRes.status}`);
          const data = await olRes.json();
          const rawDocs = Array.isArray(data.docs) ? data.docs : [];
          const sortedDocs = [
            ...rawDocs.filter(d => d.cover_i && Array.isArray(d.ia) && d.ia.length),
            ...rawDocs.filter(d => !(d.cover_i && Array.isArray(d.ia) && d.ia.length))
          ];
          const items = sortedDocs.slice(0, limit).map(d => {
            const iaId = Array.isArray(d.ia) && d.ia[0] ? String(d.ia[0]) : '';
            const author = (Array.isArray(d.author_name) && d.author_name[0]) ? String(d.author_name[0]) : 'Classic Author';
            return {
              id: `dig_ol_${String(d.key || '').replace(/[^a-zA-Z0-9]/g, '_') || Math.random().toString(36).slice(2, 8)}`,
              name: String(d.title || 'Classic Edition').slice(0, 140),
              author,
              price: 'Free',
              numeric_price: 0,
              format: 'digital',
              is_free_digital: true,
              img: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
              genres: Array.isArray(d.subject) ? d.subject.slice(0, 3) : ['Classic Literature'],
              read_url: iaId ? `https://archive.org/details/${encodeURIComponent(iaId)}?view=theater` : `https://openlibrary.org${d.key || ''}`,
              epub_url: iaId ? `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(iaId)}.epub` : ''
            };
          });
          if (!items.length) {
            return res.status(200).json({ ok: true, mode: 'ebooks', total: fallbackClassics.length, products: fallbackClassics.slice(0, limit), fallback: true });
          }
          const payload = { ok: true, mode: 'ebooks', total: data.numFound || items.length, products: items };
          _ebooksCache.set(cacheKey, { ts: Date.now(), payload });
          return res.status(200).json(payload);
        } catch (err) {
          return res.status(200).json({ ok: true, mode: 'ebooks', total: fallbackClassics.length, products: fallbackClassics.slice(0, limit), fallback: true, note: String(err?.message || err) });
        }
      }

      const catalog = await getSeasonalTechCatalog();
      let pool = catalog.items;

      const holidayCrossSubs = new Set(['under25', 'under50', 'doorbusters', 'home_kitchen', 'beauty', 'fashion', 'sports', 'toys_vault']);
      if (cat === 'holiday' && holidayCrossSubs.has(sub)) {
        pool = pool.filter(p => Array.isArray(p.season_tags) && p.season_tags.includes(sub));
      } else if (cat === 'holiday') {
        const seasonalOnly = pool.filter(p => (p.season_tags || []).some(t => t === 'christmas' || t === 'winter'));
        const techGifts = pool.filter(p => !(p.season_tags || []).some(t => t === 'christmas' || t === 'winter') && (p.season_tags || []).includes('holiday'));
        pool = [...seasonalOnly, ...techGifts];
      } else if (cat === 'deals') {
        pool = pool.filter(p => Boolean(p.old_price) || p.badge === 'deal');
      } else if (cat === 'beauty') {
        pool = pool.filter(p => p.cat === 'beauty');
        if (sub && sub !== 'all') {
          if (sub === 'under25') {
            pool = pool.filter(p => (p.numeric_price || 0) <= 25);
          } else if (sub === 'deals') {
            pool = pool.filter(p => (p.discount_pct || 0) > 0 || Boolean(p.old_price));
          } else {
            pool = pool.filter(p => Array.isArray(p.season_tags) && p.season_tags.includes(sub));
          }
        }
      } else if (cat) {
        pool = pool.filter(p => p.cat === cat);
      }

      if (sub && sub !== 'all' && cat !== 'beauty' && !(cat === 'holiday' && holidayCrossSubs.has(sub))) {
        pool = pool.filter(p => Array.isArray(p.season_tags) && p.season_tags.includes(sub));
      }

      if (q) {
        pool = filterAndRankProducts(pool, q, sortParam);
      }

      if (sortParam === 'discount:desc') {
        pool = [...pool].sort((a, b) => (b.discount_pct || 0) - (a.discount_pct || 0));
      } else if (sortParam === 'price:asc') {
        pool = [...pool].sort((a, b) => (a.numeric_price || 0) - (b.numeric_price || 0));
      } else if (sortParam === 'price:desc') {
        pool = [...pool].sort((a, b) => (b.numeric_price || 0) - (a.numeric_price || 0));
      } else if (sortParam === 'name:asc') {
        pool = [...pool].sort((a, b) => a.name.localeCompare(b.name));
      } else if (sortParam === 'name:desc') {
        pool = [...pool].sort((a, b) => b.name.localeCompare(a.name));
      } else if (sortParam === 'id:desc') {
        pool = [...pool].reverse();
      }

      const total = pool.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = hasOffset ? Math.max(0, parseInt(req.query.offset, 10) || 0) : (safePage - 1) * limit;
      const products = pool.slice(start, start + limit);

      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
      return res.status(200).json({
        ok: true,
        source: 'Bazaar Seasonal & Tech Live Catalog',
        page: safePage,
        limit,
        total,
        total_pages: totalPages,
        total_catalog: catalog.items.length,
        category_counts: catalog.categoryCounts,
        season_counts: catalog.seasonCounts,
        count: products.length,
        products
      });
    }

    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message || 'Seasonal & Tech adapter error' });
  }
};
