/**
 * VibeLoop YouTube-to-Sphera-Bazaar Product Intent & "Buy Ours" Matching Engine
 *
 * Inspects any YouTube video's title, caption, creator, and hashtags to detect
 * products/items being reviewed, demonstrated, unboxed, or advertised, then
 * ranks OUR closest similar products from Sphera Bazaar (827+ SKUs),
 * Certified Organic Market, Bazaar Eat, and Music & Books with persuasive
 * "Similar to this video — Buy Ours on Sphera Bazaar" copy.
 */

export interface ProductIntentCluster {
  id: string;
  categoryLabel: string;
  buyOursHeadline: string;
  shortRailHeader: string;
  videoTriggerRe: RegExp;
  adMatchRe: RegExp;
  excludeAdRe?: RegExp;
  pillarPreference: 'bazaar' | 'bazaar_eat' | 'music_books';
}

export interface DetectedYouTubeProductIntent {
  matched: boolean;
  isStrongProductVideo: boolean;
  clusterId: string | null;
  categoryLabel: string;
  buyOursHeadline: string;
  shortRailHeader: string;
  adMatchRe: RegExp | null;
  excludeAdRe?: RegExp | null;
  pillarPreference: 'bazaar' | 'bazaar_eat' | 'music_books';
}

const STRONG_SHOPPING_SIGNAL_RE =
  /\b(review|unbox|unboxing|haul|deals?|best\s+\w+\s+of|buyers?\s+guide|first\s+impressions|hands[- ]on|sponsored|ad\b|emptied|routine|gear|setup|tools?|hacks?|vs\.?|comparison|tested|recommend|top\s+\d+|black\s+friday|prime\s+day|essentials?)\b/i;

export const YOUTUBE_PRODUCT_CLUSTERS: ProductIntentCluster[] = [
  {
    id: 'solar_power',
    categoryLabel: 'Solar & Portable Power',
    buyOursHeadline: 'Seeing portable power in this video? Buy Ours on Sphera Bazaar',
    shortRailHeader: '⚡ Similar Power Gear · Buy Ours',
    videoTriggerRe:
      /\b(jackery|ecoflow|bluetti|bougerv|solar\s*panel|solar\s*generator|power\s*station|portable\s*power|off[- ]grid|battery\s*backup|camping\s*power)\b/i,
    adMatchRe: /\b(jackery|ecoflow|bluetti|solar|power\s*station|homepower|river\s*3|delta\s*3|elite\s*200|explorer|sharge|100w\s*charging|portable\s*power)\b/i,
    excludeAdRe: /\b(coffee\s*cup|mug|sticker|t-?shirt|hoodie|wreath|garland|christmas|steam\s*iron|soleplate)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'car_care',
    categoryLabel: 'Car Care & Detailing',
    buyOursHeadline: 'Seeing auto detailing gear here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '🚗 Similar Car Care · Buy Ours',
    videoTriggerRe:
      /\b(chemical\s*guys|adam'?s\s*polish|detailing|car\s*wash|ceramic\s*coat|engine\s*bay|foam\s*cannon|wax|polish|interior\s*clean|porsche|hypercar|supercar|car\s*care|auto\s*detail)\b/i,
    adMatchRe: /\b(chemical\s*guys|adam'?s\s*polish|car\s*care|car\s*wash|car\s*shampoo|detailing|detail\s*kit|scratch\s*free\s*wash|graphene\s*ceramic|ceramic\s*coat|foam\s*cannon|garage\s*&\s*auto|motor\s*vehicle|tire\s*shine|wax|polish|snowball|end\s*of\s*year\s*kit)\b/i,
    excludeAdRe: /\b(t-?shirt|hoodie|sweatshirt|jacket|steam\s*iron|soleplate|garment|pendant|jewelry|ceramic\s*tray|coffee\s*cup|mug|sticker|hat|beanie|cookies|buffet|sneakers|food\s*wraps|castile)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'beauty_skincare',
    categoryLabel: 'Skincare, Beauty & Grooming',
    buyOursHeadline: 'Love the skincare & beauty featured here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '✨ Similar Beauty · Buy Ours',
    videoTriggerRe:
      /\b(skin\s*care|skincare|serum|cream|moisturizer|eye\s*patch|tranexamic|retinol|cleanser|sunscreen|spf|makeup|lip\s*gloss|blush|mascara|sephora|beauty|emptied|hair\s*gloss|beard|grooming|deodorant|lotion|shea\s*butter)\b/i,
    adMatchRe:
      /\b(tower\s*28|colourpop|cocokind|versed|shea\s*yeleen|beardbrand|native|skincare|skin\s*care|serum|moisturizer|recovery\s*cream|lip\s*gloss|blush|beauty\s*&\s*glow|beard|hair\s*gloss|balm|shea\s*butter|lotion|cleanser|cleanse)\b/i,
    excludeAdRe: /\b(cookies\s*&\s*cream|ice\s*cream|kit\s*kat|car\s*wash|steam\s*iron|power\s*station|solar|keyboard|headset)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'gaming_audio',
    categoryLabel: 'Gaming, Keyboards & Audio',
    buyOursHeadline: 'Seeing gaming & audio gear here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '🎧 Similar Gaming & Audio · Buy Ours',
    videoTriggerRe:
      /\b(headset|headphones?|earbuds?|airpods|sony\s+wh|bose|keyboard|gaming\s*mouse|monitor|1000hz|pc\s*build|desk\s*setup|mechanical\s*key|controller|microphone|esports|gaming\s*gear|audio\s*review|speaker)\b/i,
    adMatchRe:
      /\b(skullcandy|slyr|keychron|glorious|gmmk|hyperx|8bitdo|kontrolfreek|headset|headphone|keyboard|keypad|gaming|wireless\s*audio|mouse|mic)\b/i,
    excludeAdRe: /\b(t-?shirt|hoodie|coffee\s*cup|sticker|wreath|garland|steam\s*iron|cookies|jollof|car\s*wash)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'tech_charging',
    categoryLabel: 'Phones, Laptops & Charging Tech',
    buyOursHeadline: 'Seeing tech & charging accessories here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '🔌 Similar Tech Gear · Buy Ours',
    videoTriggerRe:
      /\b(iphone|oneplus|samsung|galaxy|pixel|macbook|ipad|laptop|foldable|smartphone|phone\s*case|magsafe|charger|power\s*bank|usb-?c|wi-?fi|anker|gadget|unbox|meta\s*quest|smartwatch|tech\s*review|apple|android|dock|hub)\b/i,
    adMatchRe:
      /\b(sharge|satechi|mous|quad\s*lock|moft|native\s*union|orbitkey|100w|charger|charging\s*station|phone\s*case|magsafe|laptop\s*sleeve|usb-?c|hub|keychron|power\s*station)\b/i,
    excludeAdRe: /\b(t-?shirt|hoodie|coffee\s*cup|sticker|wreath|garland|steam\s*iron|pillowcase|cookies|jollof)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'apparel_outdoor',
    categoryLabel: 'Jackets, Bags & Streetwear',
    buyOursHeadline: 'Like the jacket, bag or style shown here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '🧥 Similar Style & Gear · Buy Ours',
    videoTriggerRe:
      /\b(jacket|coat|hoodie|pullover|backpack|duffle|duffel|everyday\s*carry|edc|travel\s*bag|raincoat|winter\s*gear|hiking|outdoor|camping|hat|streetwear|fashion\s*haul|outfit|wardrobe|sweater|cardigan|jersey)\b/i,
    adMatchRe:
      /\b(ororo|heated|rains|cotopaxi|tentree|sunday\s*afternoons|adidas|pullover|jacket|coat|duffle|bag|backpack|hoodie|cardigan|sweater|hat|jersey|threads|apparel)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'home_cozy',
    categoryLabel: 'Home, Bedding, Candles & Drinkware',
    buyOursHeadline: 'Love the home & cozy lifestyle items here? Buy Ours on Sphera Bazaar',
    shortRailHeader: '🕯️ Similar Home Picks · Buy Ours',
    videoTriggerRe:
      /\b(blanket|sheets|pillowcase|bedding|candle|scent|tumbler|water\s*bottle|stanley|yeti|mug|pour[- ]over|home\s*decor|apartment\s*tour|room\s*makeover|christmas\s*tree|holiday\s*lights|ornament|cozy\s*home|dinner\s*party)\b/i,
    adMatchRe:
      /\b(brooklinen|barefoot\s*dreams|rumpl|homesick|parks\s*project|frank\s*green|kinto|twinkly|king\s*of\s*christmas|old\s*world|blanket|candle|bottle|pillow|sheet|ornament|tree|ceramic)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'culinary_pantry',
    categoryLabel: 'Spices, Kitchen & Fresh Dining',
    buyOursHeadline: "Craving what's cooking here? Buy Ours on Bazaar Eat & Organic Market",
    shortRailHeader: '🍽️ Similar Food & Spices · Buy Ours',
    videoTriggerRe:
      /\b(jollof|cook|cooking|recipe|kitchen\s*tools?|chef|steak|burger|wok|buffet|cheese|spice|turmeric|chai|tea|matcha|honey|coffee|ramen|snacks?|nigerian\s*food|african\s*food|jamaican|ethiopian|restaurant|food\s*review|taste\s*test|pantry|chocolate|chili|pepper)\b/i,
    adMatchRe:
      /\b(bazaar\s*eat|diaspora|wedderspoon|manuka|yolele|masienda|bokksu|loisa|african\s*delight|mychopchop|organic|jollof|chai|tea|honey|spice|pepper|chocolate|kitchen|dinner|eat|cuisine|pantry|traditional\s*medicinals)\b/i,
    pillarPreference: 'bazaar_eat',
  },
  {
    id: 'wellness_supplements',
    categoryLabel: 'Organic Wellness & Supplements',
    buyOursHeadline: 'Interested in the wellness items featured? Buy Ours on Organic Market',
    shortRailHeader: '🌿 Similar Wellness · Buy Ours',
    videoTriggerRe:
      /\b(vitamin|supplement|immune|wellness|herbal|ashwagandha|probiotic|moringa|elderberry|manuka|electrolyte|workout|fitness|gym\s*bag|nutrition|gut\s*health|sleep\s*aid)\b/i,
    adMatchRe:
      /\b(vitalroot|gaia\s*herbs|beekeeper|banyan|traditional\s*medicinals|kuli\s*kuli|wedderspoon|organic|vitamin|supplement|herbal|honey|tea|moringa|wellness)\b/i,
    pillarPreference: 'bazaar',
  },
  {
    id: 'books_audio',
    categoryLabel: 'Books, Audiobooks & Music',
    buyOursHeadline: 'Enjoying the books, music or podcast topic here? Explore Ours on VibeLoop',
    shortRailHeader: '📚 Similar Books & Audio · Ours',
    videoTriggerRe:
      /\b(book\s*review|books?\s+to\s+read|novel|audiobook|podcast|author|tiny\s*desk|concert|album\s*review|vinyl|music\s*session|afrobeats|documentary|history|biography)\b/i,
    adMatchRe:
      /\b(chronicle\s*books|nyrb|verso|fantagraphics|gestalten|book|audiobook|podcast|music|afrobeats|album|classic|session|skullcandy)\b/i,
    pillarPreference: 'music_books',
  },
];

export function detectYouTubeProductIntent(contextText?: string | null): DetectedYouTubeProductIntent {
  const txt = String(contextText || '').trim();
  if (!txt) {
    return {
      matched: false,
      isStrongProductVideo: false,
      clusterId: null,
      categoryLabel: 'Sphera Bazaar',
      buyOursHeadline: 'Shop Similar Picks on VibeLoop & Sphera Bazaar',
      shortRailHeader: 'Bazaar · Eat · Music & Books',
      adMatchRe: null,
      pillarPreference: 'bazaar',
    };
  }

  const hasStrongSignal = STRONG_SHOPPING_SIGNAL_RE.test(txt);

  let bestCluster: ProductIntentCluster | null = null;
  let bestHitCount = 0;

  for (const cluster of YOUTUBE_PRODUCT_CLUSTERS) {
    const globalRe = new RegExp(cluster.videoTriggerRe.source, 'gi');
    const matches = txt.match(globalRe);
    const hits = matches ? matches.length : 0;
    if (hits > bestHitCount) {
      bestHitCount = hits;
      bestCluster = cluster;
    }
  }

  if (bestCluster && bestHitCount > 0) {
    return {
      matched: true,
      isStrongProductVideo: hasStrongSignal || bestHitCount >= 2 || txt.includes('#ytproductmatch'),
      clusterId: bestCluster.id,
      categoryLabel: bestCluster.categoryLabel,
      buyOursHeadline: bestCluster.buyOursHeadline,
      shortRailHeader: bestCluster.shortRailHeader,
      adMatchRe: bestCluster.adMatchRe,
      excludeAdRe: bestCluster.excludeAdRe || null,
      pillarPreference: bestCluster.pillarPreference,
    };
  }

  if (hasStrongSignal) {
    return {
      matched: true,
      isStrongProductVideo: true,
      clusterId: 'general_shopping',
      categoryLabel: 'Featured Product',
      buyOursHeadline: 'Seeing items you like in this video? Buy Ours on Sphera Bazaar',
      shortRailHeader: '🛍️ Similar Picks · Buy Ours',
      adMatchRe: /\b(sharge|keychron|skullcandy|ororo|brooklinen|diaspora|chemical\s*guys|tower\s*28|jackery|cotopaxi|organic)\b/i,
      pillarPreference: 'bazaar',
    };
  }

  return {
    matched: false,
    isStrongProductVideo: false,
    clusterId: null,
    categoryLabel: 'Sphera Bazaar',
    buyOursHeadline: 'Shop Similar Picks on VibeLoop & Sphera Bazaar',
    shortRailHeader: 'Bazaar · Eat · Music & Books',
    adMatchRe: null,
    pillarPreference: 'bazaar',
  };
}

/**
 * Scores a VibeLoop / Sphera Bazaar commercial (0..100) for similarity against
 * the product or niche being showcased inside the currently playing YouTube video.
 */
export function scoreAdForYouTubeProductIntent(
  adItem: any,
  intent: DetectedYouTubeProductIntent,
  rawVideoText = ''
): number {
  if (!adItem?.linkedProduct?.title) return 0;
  const lp = adItem.linkedProduct;
  const titleAndCat = `${lp.title || ''} ${lp.category || ''}`;
  if (intent.excludeAdRe && intent.excludeAdRe.test(titleAndCat)) {
    return 0;
  }
  const adHay = `${lp.title || ''} ${lp.brand || ''} ${lp.category || ''} ${adItem.caption || ''} ${adItem.subCategory || ''}`;

  let score = 0;

  if (intent.matched && intent.adMatchRe) {
    const globalAdRe = new RegExp(intent.adMatchRe.source, 'gi');
    const hits = adHay.match(globalAdRe);
    if (hits && hits.length > 0) {
      score += 55 + Math.min(25, hits.length * 8);
      const adPillar = String(adItem.pillar || lp.adPillar || 'bazaar');
      if (adPillar === intent.pillarPreference) {
        score += 12;
      }
    }
  }

  // Direct keyword overlap between YouTube video title & our Bazaar product title/brand
  const vWords = String(rawVideoText || '')
    .toLowerCase()
    .replace(/#[a-z0-9_]+/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !/^(this|that|with|from|your|have|best|video|full|official|2026|2025|2024|movie|watch|review|youtube)$/.test(w));

  if (vWords.length > 0) {
    const adLower = adHay.toLowerCase();
    const uniqueWords = Array.from(new Set(vWords)).slice(0, 14);
    let overlap = 0;
    for (const w of uniqueWords) {
      if (adLower.includes(w)) overlap += 1;
    }
    score += Math.min(28, overlap * 9);
  }

  return Math.min(100, score);
}
